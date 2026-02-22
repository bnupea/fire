"""Dashboard stats для ticketflow-hub."""
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Ticket, Manager, BusinessUnit

router = APIRouter()


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Счётчики: обращения, менеджеры, офисы, распределено."""
    tickets_count = db.query(Ticket).count()
    managers_count = db.query(Manager).count()
    units_count = db.query(BusinessUnit).count()
    distributed_count = db.query(Ticket).filter(Ticket.assigned_manager_id.isnot(None)).count()
    return {
        "tickets": tickets_count,
        "managers": managers_count,
        "units": units_count,
        "distributed": distributed_count,
    }
