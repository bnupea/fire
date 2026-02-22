"""Обработка одного обращения: AI-анализ + распределение. Используется при /process и при пакетной обработке после импорта CSV."""
from typing import Optional
from sqlalchemy.orm import Session

from app.models import Manager, Ticket
from app.schemas.ticket import TicketAnalysis
from app.services.ai_service import analyze_ticket_with_llm
from app.services.balancing_service import distribute_ticket


class ProcessResult:
    """Результат обработки тикета."""
    def __init__(
        self,
        ticket: Ticket,
        analysis: TicketAnalysis,
        manager: Optional[Manager] = None,
        warning: Optional[str] = None,
    ):
        self.ticket = ticket
        self.analysis = analysis
        self.manager = manager
        self.warning = warning

    @property
    def assigned(self) -> bool:
        return self.manager is not None


def process_one_ticket(db: Session, ticket: Ticket) -> ProcessResult:
    """
    Выполнить AI-анализ и распределение по существующей записи Ticket.
    Обновляет ticket в БД. Если нет подходящего менеджера — возвращает warning вместо ошибки.
    """
    analysis = analyze_ticket_with_llm(ticket.description)
    ticket.ticket_type = analysis.ticket_type
    ticket.sentiment = analysis.sentiment
    ticket.priority = analysis.priority
    ticket.language = analysis.language
    ticket.summary = analysis.summary
    ticket.recommendation = analysis.recommendation
    ticket.ai_reasoning = analysis.ai_reasoning
    ticket.draft_response = analysis.draft_response
    db.flush()

    manager = distribute_ticket(db, ticket, analysis)

    if manager is None:
        return ProcessResult(
            ticket=ticket,
            analysis=analysis,
            manager=None,
            warning="Нет подходящего менеджера для этого обращения. Проверьте наличие менеджеров с нужными навыками.",
        )

    return ProcessResult(ticket=ticket, analysis=analysis, manager=manager)
