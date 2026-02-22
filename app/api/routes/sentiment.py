"""
Star Task: «Голос клиента» — живой срез тональности по региону/городу.
Запрос: «Какое настроение в Алматы сейчас?» -> Mood: 7.2/10, топ-3 ключевых слова.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Ticket

router = APIRouter()


@router.get("/region")
def get_region_sentiment(
    region: str = Query(..., description="Город или область, напр. Алматы"),
    db: Session = Depends(get_db),
):
    """
    Возвращает агрегированную тональность по региону.
    Для Star Task: «Mood: 7.2/10 — Improving», топ-3 слова.
    """
    q = db.query(Ticket).filter(
        (Ticket.city.ilike(f"%{region}%")) | (Ticket.region.ilike(f"%{region}%"))
    )
    total = q.count()
    if total == 0:
        return {"region": region, "mood_score": 5.0, "mood_label": "Нет данных", "top_keywords": [], "total": 0}

    rows = db.query(Ticket.sentiment, func.count(Ticket.id)).filter(
        (Ticket.city.ilike(f"%{region}%")) | (Ticket.region.ilike(f"%{region}%")),
        Ticket.sentiment.isnot(None),
    ).group_by(Ticket.sentiment).all()

    pos = sum(c for s, c in rows if s == "Позитивный")
    neu = sum(c for s, c in rows if s == "Нейтральный")
    neg = sum(c for s, c in rows if s == "Негативный")

    mood = 5.0
    if total:
        mood = (pos * 9 + neu * 5 + neg * 1) / total
    mood = round(mood, 1)

    if mood >= 7:
        label = "Хорошее"
    elif mood >= 5:
        label = "Нейтральное"
    else:
        label = "Сниженное"

    return {
        "region": region,
        "mood_score": mood,
        "mood_label": label,
        "total": total,
        "positive": pos,
        "neutral": neu,
        "negative": neg,
        "top_keywords": [],  # TODO: NLP-извлечение частых слов из description
    }
