"""
Smart SLA "Safety Net" — дедлайны по типу обращения (часы).
Мошеннические действия: 2ч, Консультация: 24ч и т.д.
"""
from typing import Dict

# ЧасSLA по типу обращения
SLA_HOURS: Dict[str, int] = {
    "Мошеннические действия": 2,
    "Жалоба": 4,
    "Претензия": 4,
    "Неработоспособность приложения": 6,
    "Смена данных": 12,
    "Консультация": 24,
    "Спам": 48,
}

# Порог «срочно» — минут до breach для пульсации/Flame
URGENT_THRESHOLD_MINUTES = 30


def get_sla_hours(ticket_type: str) -> int:
    return SLA_HOURS.get(ticket_type, 24)
