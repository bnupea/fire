"""Очистка всех данных из БД для чистого теста."""
from app.database import SessionLocal
from app.models import Ticket, Manager, BusinessUnit, SystemState


def clear_all():
    db = SessionLocal()
    try:
        # Порядок важен из-за foreign keys
        deleted_tickets = db.query(Ticket).delete()
        deleted_managers = db.query(Manager).delete()
        deleted_units = db.query(BusinessUnit).delete()
        deleted_state = db.query(SystemState).delete()
        db.commit()
        print(f"Удалено:")
        print(f"  - Обращений (tickets): {deleted_tickets}")
        print(f"  - Менеджеров (managers): {deleted_managers}")
        print(f"  - Офисов (business_units): {deleted_units}")
        print(f"  - SystemState: {deleted_state}")
        print("БД очищена.")
    finally:
        db.close()


if __name__ == "__main__":
    clear_all()
