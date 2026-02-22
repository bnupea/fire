"""AI Morning Briefing — утренняя сводка для менеджера."""
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Ticket
from app.services.briefing_service import generate_morning_briefing

router = APIRouter()


@router.get("/")
def get_morning_briefing(db: Session = Depends(get_db)):
    """
    Сводка за «ночную» смену (последние 12 часов).
    Использует ИИ для генерации дружелюбного текста.
    """
    since = datetime.utcnow() - timedelta(hours=12)
    q = db.query(Ticket).filter(Ticket.created_at >= since)
    tickets_count = q.count()

    rows = db.query(Ticket.city, func.count(Ticket.id)).filter(
        Ticket.created_at >= since,
        Ticket.city.isnot(None),
    ).group_by(Ticket.city).all()
    by_city = {str(city or "—"): c for city, c in rows}

    rows = db.query(Ticket.ticket_type, func.count(Ticket.id)).filter(
        Ticket.created_at >= since,
        Ticket.ticket_type.isnot(None),
    ).group_by(Ticket.ticket_type).all()
    by_type = {str(t or "—"): c for t, c in rows}

    urgent_count = q.filter(Ticket.priority >= 7).count()
    vip_pending = q.filter(Ticket.segment.in_(["VIP", "Priority"]), Ticket.assigned_manager_id.isnot(None)).count()

    text = generate_morning_briefing(
        tickets_count=tickets_count,
        urgent_count=urgent_count,
        by_city=by_city,
        by_type=by_type,
        vip_pending=vip_pending,
    )
    return {
        "briefing": text,
        "stats": {
            "tickets_processed": tickets_count,
            "urgent_count": urgent_count,
            "by_city": by_city,
            "by_type": by_type,
            "vip_pending": vip_pending,
        },
    }
