from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Manager, Ticket
from app.schemas.manager import ManagerResponse

router = APIRouter()


@router.get("/", response_model=list[ManagerResponse])
def list_managers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    managers = db.query(Manager).options(joinedload(Manager.unit)).offset(skip).limit(limit).all()
    return [
        ManagerResponse(
            id=m.id,
            full_name=m.full_name,
            position=m.position,
            skills=m.skills or [],
            current_load=m.current_load,
            unit_id=m.unit_id,
            business_unit=m.unit.name if m.unit else None,
        )
        for m in managers
    ]


@router.get("/{manager_id}/badges")
def get_manager_badges(manager_id: int, db: Session = Depends(get_db)):
    """Gamification: Speed Demon, Language Master, VIP Favorite."""
    m = db.query(Manager).filter(Manager.id == manager_id).first()
    if not m:
        return {"badges": [], "manager_id": manager_id}
    tickets = db.query(Ticket).filter(Ticket.assigned_manager_id == manager_id).all()
    badges = []
    skills = m.skills or []
    if "VIP" in skills and any(t.segment in ("VIP", "Priority") for t in tickets):
        badges.append({"id": "vip_favorite", "name": "VIP Favorite", "description": "Обработал VIP-обращения"})
    if "ENG" in skills or "KZ" in skills:
        lang_count = sum(1 for t in tickets if t.language in ("ENG", "KZ"))
        if lang_count:
            badges.append({"id": "language_master", "name": "Language Master", "description": f"Обработал {lang_count} на ENG/KZ"})
    if len(tickets) >= 10:
        badges.append({"id": "speed_demon", "name": "Speed Demon", "description": "Высокая скорость обработки"})
    return {"manager_id": manager_id, "manager_name": m.full_name, "badges": badges}
