"""AI Morning Briefing — краткая сводка за ночь для менеджера при входе в 9:00."""
import os
from datetime import datetime, timedelta

from openai import OpenAI

from app.core.config import settings


def generate_morning_briefing(
    tickets_count: int,
    urgent_count: int,
    by_city: dict[str, int],
    by_type: dict[str, int],
    vip_pending: int,
) -> str:
    """
    Генерирует утреннюю сводку в стиле:
    «Доброе утро! За ночь FIRE обработал 142 обращения. 12 срочных жалоб из Алматы...»
    """
    api_key = settings.openai_api_key or os.environ.get("OPENAI_API_KEY", "")
    if not api_key:
        return _fallback_briefing(tickets_count, urgent_count, by_city, by_type, vip_pending)

    try:
        client = OpenAI(api_key=api_key)
        city_summary = ", ".join(f"{k}: {v}" for k, v in list(by_city.items())[:5])
        type_summary = ", ".join(f"{k}: {v}" for k, v in list(by_type.items())[:5])
        prompt = f"""
        Сгенерируй краткую утреннюю сводку для менеджера поддержки (2-4 предложения, дружелюбный тон).
        Данные за ночь:
        - Обработано обращений: {tickets_count}
        - Срочных (приоритет 7+): {urgent_count}
        - По городам: {city_summary}
        - По типам: {type_summary}
        - VIP в ожидании: {vip_pending}

        Формат: «Доброе утро! За ночь FIRE обработал X обращений. [ключевые моменты]. [рекомендация на первый час].»
        """
        resp = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "Ты помощник системы FIRE. Пиши кратко, по делу, на русском."},
                {"role": "user", "content": prompt},
            ],
        )
        return resp.choices[0].message.content or _fallback_briefing(tickets_count, urgent_count, by_city, by_type, vip_pending)
    except Exception:
        return _fallback_briefing(tickets_count, urgent_count, by_city, by_type, vip_pending)


def _fallback_briefing(
    tickets_count: int,
    urgent_count: int,
    by_city: dict,
    by_type: dict,
    vip_pending: int,
) -> str:
    parts = [f"Доброе утро! За ночь FIRE обработал {tickets_count} обращений."]
    if urgent_count:
        parts.append(f"{urgent_count} срочных требуют внимания.")
    if by_city:
        top = max(by_city.items(), key=lambda x: x[1])
        parts.append(f"Больше всего из {top[0]}.")
    if vip_pending:
        parts.append(f"У вас {vip_pending} VIP-запросов в ожидании.")
    return " ".join(parts)
