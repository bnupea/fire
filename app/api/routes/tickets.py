"""Обработка и распределение обращений (ТЗ п.3–4). Совместимость с ticketflow-hub."""
from datetime import datetime, timedelta
from sqlalchemy import desc

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.sla_config import URGENT_THRESHOLD_MINUTES, get_sla_hours
from app.core.ticket_types import TICKET_TYPES
from app.database import get_db
from app.models import Manager, Ticket
from app.schemas.ticket import TicketCreate, TicketProcessResponse, TicketResponse, TicketAnalysis
from app.services.geo_service import geocode_address
from app.services.ticket_processing import process_one_ticket

router = APIRouter()


@router.get("/types", response_model=list[str])
def list_ticket_types():
    """ТЗ п.3.1: Список категорий типов обращений."""
    return list(TICKET_TYPES)


def _format_address(t) -> str | None:
    """Собрать строку адреса из полей (Страна, Область, Населенный пункт, Улица, Дом)."""
    parts = [p for p in (t.country, t.region, t.city, t.street, t.building) if p]
    return ", ".join(parts) if parts else None


def _compute_sla(ticket: Ticket) -> tuple[str | None, int | None, bool]:
    """SLA Safety Net: deadline, minutes to breach, is_urgent."""
    if not ticket.ticket_type or not ticket.created_at:
        return None, None, False
    hours = get_sla_hours(ticket.ticket_type)
    deadline = ticket.created_at + timedelta(hours=hours)
    now = datetime.utcnow()
    if deadline <= now:
        return deadline.isoformat(), 0, True
    delta = deadline - now
    mins = int(delta.total_seconds() / 60)
    is_urgent = mins <= URGENT_THRESHOLD_MINUTES
    return deadline.isoformat(), mins, is_urgent


def _ticket_to_response(t: Ticket) -> TicketResponse:
    """Собрать TicketResponse с SLA, aliases для ticketflow-hub."""
    m = getattr(t, "manager", None)
    office = m.unit.name if m and hasattr(m, "unit") and m.unit else None
    deadline_iso, mins, is_urgent = _compute_sla(t)
    return TicketResponse(
        id=t.id,
        client_guid=t.id,
        description=t.description,
        segment=t.segment,
        country=t.country,
        region=t.region,
        city=t.city,
        street=t.street,
        building=t.building,
        house=t.building,
        address_display=_format_address(t),
        lat=t.lat,
        lon=t.lon,
        ticket_type=t.ticket_type,
        type=t.ticket_type,
        sentiment=t.sentiment,
        tonality=t.sentiment,
        priority=t.priority,
        language=t.language,
        summary=t.summary,
        recommendation=t.recommendation,
        draft_response=getattr(t, "draft_response", None) or None,
        sla_deadline=deadline_iso,
        time_to_breach_minutes=mins,
        is_urgent=is_urgent,
        assigned_manager_id=t.assigned_manager_id,
        assigned_manager_name=m.full_name if m else None,
        assigned_office=office,
        status="distributed" if t.assigned_manager_id else "pending",
    )


@router.post("/process", response_model=TicketProcessResponse)
def process_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    """
    Обработка одного обращения: AI-анализ + распределение на менеджера.
    Совместимость с ticketflow-hub: client_guid, house.
    """
    tid = ticket_data.get_id()
    building = ticket_data.get_building()
    ticket = db.query(Ticket).filter(Ticket.id == tid).first()
    if not ticket:
        ticket = Ticket(
            id=tid,
            description=ticket_data.description,
            segment=ticket_data.segment or "Mass",
            country=ticket_data.country,
            region=ticket_data.region,
            city=ticket_data.city,
            street=ticket_data.street,
            building=building,
        )
        if ticket_data.country or ticket_data.city or ticket_data.street:
            lat, lon = geocode_address(
                ticket_data.country,
                ticket_data.region,
                ticket_data.city,
                ticket_data.street,
                building,
            )
            ticket.lat, ticket.lon = lat, lon
        db.add(ticket)
        db.flush()

    try:
        result = process_one_ticket(db, ticket)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI/распределение: {e}")

    db.refresh(result.ticket)
    manager = result.manager
    office_name = manager.unit.name if manager and manager.unit else None

    if result.assigned:
        return TicketProcessResponse(
            status="processed",
            ticket_id=result.ticket.id,
            assigned_manager_id=manager.id,
            assigned_manager_name=manager.full_name,
            analysis=result.analysis,
            message=f"Назначен менеджер: {manager.full_name}",
            assigned_office=office_name,
            ticket=_ticket_to_response(result.ticket),
        )
    else:
        return TicketProcessResponse(
            status="pending",
            ticket_id=result.ticket.id,
            analysis=result.analysis,
            message="Обращение проанализировано, но менеджер не назначен",
            warning=result.warning,
            ticket=_ticket_to_response(result.ticket),
        )

@router.get("/", response_model=list[TicketResponse])
def list_tickets(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    tickets = (
        db.query(Ticket)
        .options(joinedload(Ticket.manager).joinedload(Manager.unit))
        .order_by(desc(Ticket.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [_ticket_to_response(t) for t in tickets]


@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket(ticket_id: str, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).options(joinedload(Ticket.manager).joinedload(Manager.unit)).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return _ticket_to_response(ticket)
