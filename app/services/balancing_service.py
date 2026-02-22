"""ТЗ п.3.2: Логика распределения — каскад фильтров + Round Robin между двумя наименее загруженными."""
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import (
    BusinessUnit,
    Manager,
    PositionEnum,
    SegmentEnum,
    SystemState,
    Ticket,
)
from app.schemas.ticket import TicketAnalysis
from app.services.geo_service import get_target_office_id


class NoEligibleManagerError(Exception):
    """Нет подходящего менеджера для обращения."""
    pass


def distribute_ticket(
    db: Session,
    ticket: Ticket,
    analysis: TicketAnalysis,
) -> Manager | None:
    # 1. Офис по гео (или 50/50 при неизвестном адресе)
    office_id = get_target_office_id(db, ticket)
    candidates = (
        db.query(Manager)
        .filter(Manager.unit_id == office_id)
        .order_by(Manager.current_load.asc(), func.random())
        .all()
    )

    # 2. Фильтр компетенций (Hard Skills)
    if ticket.segment in (SegmentEnum.VIP.value, "VIP", SegmentEnum.PRIORITY.value, "Priority"):
        candidates = [m for m in candidates if m.skills and "VIP" in (m.skills if isinstance(m.skills, list) else [])]
    # ТЗ п.3.2: «Смена данных» — только Главный специалист (в CSV: «Главный специалист»)
    if analysis.ticket_type == "Смена данных":
        candidates = [
            m for m in candidates
            if m.position in (PositionEnum.CHIEF_SPEC.value, "Главный специалист")
        ]
    if analysis.language in ("KZ", "ENG"):
        candidates = [m for m in candidates if m.skills and analysis.language in (m.skills if isinstance(m.skills, list) else [])]

    if not candidates:
        db.commit()
        return None

    # 3. Два наименее загруженных (уже отсортированы по current_load)
    min_load = candidates[0].current_load
    top_two = [m for m in candidates if m.current_load == min_load][:2]
    if len(top_two) < 2:
        top_two = candidates[:2]

    # 4. Round Robin между двумя
    state = db.query(SystemState).first()
    if not state:
        state = SystemState(global_round_robin_counter=0)
        db.add(state)
        db.flush()
    idx = state.global_round_robin_counter % len(top_two)
    assigned = top_two[idx]
    state.global_round_robin_counter += 1

    assigned.current_load += 1
    ticket.assigned_manager_id = assigned.id
    db.commit()
    return assigned
