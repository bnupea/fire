"""Создать все таблицы в БД. Запуск: python scripts/create_tables.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import engine, Base
import app.models  # noqa: F401 — регистрация моделей

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    print("Таблицы созданы: tickets, managers, business_units, system_state")
