"""ТЗ п.2: Импорт CSV — Tickets, Managers, Business Units.
Структура tickets: GUID, Описание, Сегмент, Страна, Область, Населённый пункт, Улица, Дом.
После загрузки CSV обращений сразу запускается AI-анализ и распределение по всем новым записям."""
from fastapi import APIRouter, Depends, UploadFile, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Ticket
from app.services.csv_import import import_tickets_csv, import_managers_csv, import_units_csv
from app.services.ticket_processing import process_one_ticket

router = APIRouter()


@router.post("/business-units")
def upload_units_csv(file: UploadFile, db: Session = Depends(get_db)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="CSV file required")
    content = file.file.read()
    count = import_units_csv(db, content)
    return {"imported": count, "table": "business_units", "fields": ["Офис", "Адрес"]}


@router.post("/managers")
def upload_managers_csv(file: UploadFile, db: Session = Depends(get_db)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="CSV file required")
    content = file.file.read()
    count = import_managers_csv(db, content)
    return {"imported": count, "table": "managers"}


@router.post("/tickets")
def upload_tickets_csv(
    file: UploadFile,
    process_now: bool = True,
    db: Session = Depends(get_db),
):
    """
    Импорт обращений из CSV.
    process_now=true (по умолчанию): сразу запускает AI-анализ и распределение.
    process_now=false: только импорт, обработка вручную через /tickets/process.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="CSV file required")
    content = file.file.read()
    count = import_tickets_csv(db, content)

    processed = 0
    warnings_list = []
    errors = []

    if process_now:
        pending = db.query(Ticket).filter(Ticket.assigned_manager_id.is_(None)).all()
        for t in pending:
            try:
                result = process_one_ticket(db, t)
                processed += 1
                if result.warning:
                    warnings_list.append({"ticket_id": t.id, "warning": result.warning})
            except Exception as e:
                errors.append({"ticket_id": t.id, "error": str(e)})

    return {
        "imported": count,
        "processed": processed if process_now else None,
        "warnings": warnings_list[:20] if process_now else None,
        "errors": errors[:20] if process_now else None,
        "table": "tickets",
        "fields": ["GUID клиента", "Описание", "Сегмент клиента", "Страна", "Область", "Населённый пункт", "Улица", "Дом"],
    }
