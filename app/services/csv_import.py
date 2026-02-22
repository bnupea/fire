"""ТЗ п.2: Импорт 3 таблиц CSV — Tickets, Managers, Business Units.
Соответствие файлам: business_units.csv, managers.csv, tickets.csv."""
import csv
import io
import re
from typing import BinaryIO, Optional

from sqlalchemy.orm import Session

from app.models import BusinessUnit, Manager, Ticket
from app.services.geo_service import coords_for_office_name, geocode_address


def _normalize_row(row: dict) -> dict:
    """Унификация ключей: пробелы, BOM; для надёжного доступа по разным вариантам имён."""
    return {k.strip().strip("\ufeff"): (v or "").strip() for k, v in row.items()}


def _get(row: dict, *keys: str, default: str = "") -> str:
    """Взять значение по первому найденному ключу (после _normalize_row ключи без пробелов)."""
    for k in keys:
        if k in row:
            return row[k] or default
    return default


def import_units_csv(db: Session, content: bytes | str | BinaryIO) -> int:
    """
    CSV: Офис, Адрес (файл business_units.csv).
    Опционально: колонки lat, lon для гео.
    """
    if isinstance(content, bytes):
        content = content.decode("utf-8-sig")
    if isinstance(content, str):
        content = io.StringIO(content)
    reader = csv.DictReader(content)
    count = 0
    for row in reader:
        row = _normalize_row(row)
        name = _get(row, "Офис", "name", "office")
        address = _get(row, "Адрес", "address")
        if not name:
            continue
        lat = lon = None
        for k, v in row.items():
            if k.lower() == "lat" and v:
                try:
                    lat = float(str(v).replace(",", "."))
                except ValueError:
                    pass
                break
        for k, v in row.items():
            if k.lower() == "lon" and v:
                try:
                    lon = float(str(v).replace(",", "."))
                except ValueError:
                    pass
                break
        # Если в CSV нет lat/lon — подставляем по названию офиса из справочника городов
        if lat is None and lon is None:
            lat, lon = coords_for_office_name(name)
        u = BusinessUnit(name=name, address=address or None, lat=lat, lon=lon)
        db.add(u)
        count += 1
    db.commit()
    return count


def import_managers_csv(db: Session, content: bytes | str | BinaryIO) -> int:
    """
    CSV: ФИО, Должность, Офис, Навыки, Количество обращений в работе (файл managers.csv).
    Должность может быть с пробелом в заголовке («Должность »).
    """
    if isinstance(content, bytes):
        content = content.decode("utf-8-sig")
    if isinstance(content, str):
        content = io.StringIO(content)
    reader = csv.DictReader(content)
    units = {u.name: u.id for u in db.query(BusinessUnit).all()}
    count = 0
    for row in reader:
        row = _normalize_row(row)
        full_name = _get(row, "ФИО", "full_name", "name")
        position = _get(row, "Должность", "position") or "Специалист"
        skills_raw = _get(row, "Навыки", "skills")
        skills = [s.strip() for s in re.split(r"[\s,]+", skills_raw) if s.strip()] if skills_raw else []
        unit_name = _get(row, "Офис", "Бизнес-единица", "unit", "office")
        unit_id = units.get(unit_name) if unit_name else None
        if not full_name or unit_id is None:
            continue
        load_val = _get(row, "Количество обращений в работе", "Кол-во обращений в работе", "current_load")
        load = 0
        if load_val:
            try:
                load = int(load_val)
            except ValueError:
                pass
        m = Manager(
            full_name=full_name,
            position=position,
            skills=skills,
            unit_id=unit_id,
            current_load=load,
        )
        db.add(m)
        count += 1
    db.commit()
    return count


def import_tickets_csv(
    db: Session,
    content: bytes | str | BinaryIO,
    *,
    skip_analysis: bool = False,
) -> int:
    """
    CSV: GUID клиента, Пол клиента, Дата рождения, Описание, Вложения, Сегмент клиента,
    Страна, Область, Населённый пункт, Улица, Дом (файл tickets.csv).
    Импорт только создаёт записи; обработка (AI + распределение) — через API /tickets/process.
    """
    if isinstance(content, bytes):
        content = content.decode("utf-8-sig")
    if isinstance(content, str):
        content = io.StringIO(content)
    reader = csv.DictReader(content)
    count = 0
    for row in reader:
        row = _normalize_row(row)
        guid = _get(row, "GUID клиента", "GUID", "id", "guid")
        description = _get(row, "Описание", "Описание ", "description")
        segment = _get(row, "Сегмент клиента", "Сегмент", "segment") or "Mass"
        country = _get(row, "Страна", "country")
        region = _get(row, "Область", "region")
        city = _get(row, "Населённый пункт", "Населенный пункт", "city")
        street = _get(row, "Улица", "street")
        building = _get(row, "Дом", "building")
        if not guid or not description:
            continue
        lat, lon = geocode_address(country or None, region or None, city or None, street or None, building or None)
        if lat is None and lon is None:
            lat, lon = coords_for_office_name(city or region)
        existing = db.query(Ticket).filter(Ticket.id == guid).first()
        if existing:
            existing.description = description
            existing.segment = segment
            existing.country = country or None
            existing.region = region or None
            existing.city = city or None
            existing.street = street or None
            existing.building = building or None
            existing.lat = lat
            existing.lon = lon
        else:
            t = Ticket(
                id=guid,
                description=description,
                segment=segment,
                country=country or None,
                region=region or None,
                city=city or None,
                street=street or None,
                building=building or None,
                lat=lat,
                lon=lon,
            )
            db.add(t)
        count += 1
    db.commit()
    return count
