"""ТЗ п.3.1: AI-анализ текста (NLP) — тип, тональность, приоритет, язык, summary, рекомендация."""
import json

from openai import OpenAI

from app.core.config import settings
from app.core.ticket_types import normalize_ticket_type
from app.schemas.ticket import TicketAnalysis


def analyze_ticket_with_llm(description: str) -> TicketAnalysis:
    client = OpenAI(
        base_url="https://hub.qazcode.ai/v1",
        api_key="sk-BDVloWBwHCr5oltlXwyhtA"
    )
    prompt = f"""
    Проанализируй обращение в поддержку для системы FIRE.
    Верни строго валидный JSON с ключами:
    1. "ticket_type": одна из: Жалоба, Смена данных, Консультация, Претензия, Неработоспособность приложения, Мошеннические действия, Спам
    2. "sentiment": одна из: Позитивный, Нейтральный, Негативный
    3. "priority": число от 1 до 10
    4. "language": одна из: KZ, ENG, RU (если неясно — RU)
    5. "summary": 1-2 предложения сути обращения
    6. "recommendation": рекомендация менеджеру по действиям
    7. "ai_reasoning": краткое обоснование (1 предложение), почему выбрана именно эта категория
    8. "draft_response": готовый вежливый ответ клиенту (2-3 предложения) для кнопки «Скопировать черновик»

    Текст обращения: "{description[:4000]}"
    """
    response = client.chat.completions.create(
        model="oss-120b",
        messages=[
            {"role": "system", "content": "Ты анализатор обращений. Отвечай только валидным JSON."},
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
    )
    raw = response.choices[0].message.content
    data = json.loads(raw)
    ticket_type = normalize_ticket_type(data.get("ticket_type"))
    return TicketAnalysis(
        ticket_type=ticket_type,
        sentiment=data.get("sentiment", "Нейтральный"),
        priority=max(1, min(10, int(data.get("priority", 5)))),
        language=data.get("language", "RU"),
        summary=data.get("summary", ""),
        recommendation=data.get("recommendation"),
        ai_reasoning=data.get("ai_reasoning"),
        draft_response=data.get("draft_response"),
    )
