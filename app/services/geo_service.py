"""ТЗ п.3.1: Гео-нормализация. ТЗ п.3.2: выбор офиса по близости; 50/50 при неизвестном адресе."""
from typing import Optional, Tuple

from sqlalchemy.orm import Session

from app.models import BusinessUnit, Manager, Ticket

# Приближённые координаты городов (офисы из business_units) для выбора ближайшего офиса
CITY_COORDS = {
    "актау": (43.65, 51.15),
    "актобе": (50.28, 57.17),
    "алматы": (43.22, 76.85),
    "астана": (51.16, 71.47),
    "нур-султан": (51.16, 71.47),
    "атырау": (47.12, 51.92),
    "караганда": (49.80, 73.10),
    "кокшетау": (53.28, 69.40),
    "костанай": (53.21, 63.62),
    "кызылорда": (44.85, 65.50),
    "павлодар": (52.28, 76.95),
    "петропавловск": (54.87, 69.14),
    "тараз": (42.90, 71.37),
    "уральск": (51.23, 51.37),
    "усть-каменогорск": (49.95, 82.61),
    "шимкент": (42.34, 69.59),
}


def _coords_for_city(name: Optional[str]) -> Tuple[Optional[float], Optional[float]]:
    if not name:
        return None, None
    key = (name or "").strip().lower()
    for city, (lat, lon) in CITY_COORDS.items():
        if city in key or key in city:
            return lat, lon
    return None, None


def coords_for_office_name(name: Optional[str]) -> Tuple[Optional[float], Optional[float]]:
    """Координаты по названию офиса/города (для импорта CSV офисов без колонок lat/lon)."""
    return _coords_for_city(name)


def geocode_address(
    country: Optional[str],
    region: Optional[str],
    city: Optional[str],
    street: Optional[str],
    building: Optional[str],
) -> Tuple[Optional[float], Optional[float]]:
    """
    Преобразование текстового адреса в координаты (широта/долгота).
    Заглушка: для продакшена подключить Nominatim/Яндекс/Google Geocoding API.
    """
    # TODO: интеграция с внешним геокодером
    parts = [p for p in (country, region, city, street, building) if p]
    if not parts:
        return None, None
    # Пример: можно использовать geopy или requests к API
    return None, None


def get_target_office_id(db: Session, ticket: Ticket) -> int:
    """
    ТЗ п.3.2: Географический фильтр — ближайший существующий офис (с менеджерами).
    Координаты офисов: из БД или по названию города из справочника.
    Координаты тикета: из БД или по полям city/region из справочника.
    Неизвестный адрес — 50/50 между Астаной и Алматы (только среди офисов с менеджерами).
    """
    # Только офисы, в которых есть хотя бы один менеджер (реально существующие)
    unit_ids_with_managers = [r[0] for r in db.query(Manager.unit_id).distinct().all()]
    units = (
        db.query(BusinessUnit)
        .filter(BusinessUnit.id.in_(unit_ids_with_managers))
        .all()
    ) if unit_ids_with_managers else []
    if not units:
        first = db.query(BusinessUnit).first()
        return first.id if first else 1

    # Координаты каждого офиса: из БД или по названию города
    def unit_coords(u: BusinessUnit) -> Tuple[Optional[float], Optional[float]]:
        if u.lat is not None and u.lon is not None:
            return u.lat, u.lon
        return _coords_for_city(u.name)

    # Координаты тикета: из БД или по city/region
    t_lat, t_lon = ticket.lat, ticket.lon
    if t_lat is None or t_lon is None:
        t_lat, t_lon = _coords_for_city(ticket.city)
        if t_lat is None and ticket.region:
            t_lat, t_lon = _coords_for_city(ticket.region)

    # Офисы с известными координатами (из БД или справочника)
    units_with_coords = []
    for u in units:
        ulat, ulon = unit_coords(u)
        if ulat is not None and ulon is not None:
            units_with_coords.append((u, ulat, ulon))

    if not units_with_coords:
        # Нет координат ни у одного офиса — 50/50 Астана/Алматы среди офисов с менеджерами
        astana = next((u for u in units if "астан" in (u.name or "").lower() or "нур-султан" in (u.name or "").lower()), None)
        almaty = next((u for u in units if "алмат" in (u.name or "").lower()), None)
        if astana and almaty:
            return almaty.id if (hash(ticket.id) % 2 == 0) else astana.id
        return units[0].id

    # Неизвестный адрес клиента — 50/50 Астана / Алматы (среди офисов с координатами)
    if t_lat is None or t_lon is None:
        astana = next((u for u, _, _ in units_with_coords if "астан" in (u.name or "").lower() or "нур-султан" in (u.name or "").lower()), None)
        almaty = next((u for u, _, _ in units_with_coords if "алмат" in (u.name or "").lower()), None)
        if astana and almaty:
            return almaty.id if (hash(ticket.id) % 2 == 0) else astana.id
        return units_with_coords[0][0].id

    # Ближайший офис по расстоянию (квадрат евклидова — достаточно для сравнения)
    def dist(args) -> float:
        u, ulat, ulon = args
        return (ulat - t_lat) ** 2 + (ulon - t_lon) ** 2

    nearest = min(units_with_coords, key=dist)
    return nearest[0].id
