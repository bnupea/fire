from typing import Optional
from pydantic import BaseModel, model_validator


class TicketAnalysis(BaseModel):
    """Результат AI-анализа (ТЗ п.3.1). Audit trail + Zero-Click Copy Draft."""
    ticket_type: str
    sentiment: str
    priority: int
    language: str
    summary: str
    recommendation: Optional[str] = None
    ai_reasoning: Optional[str] = None  # Audit: почему выбрана категория
    draft_response: Optional[str] = None  # Zero-Click: готовый ответ для копирования


class TicketCreate(BaseModel):
    """Входные данные обращения (CSV/API). Совместимость с ticketflow-hub: client_guid, house."""
    id: Optional[str] = None
    client_guid: Optional[str] = None  # ticketflow-hub
    description: str
    segment: str = "Mass"  # Mass, VIP, Priority
    gender: Optional[str] = None  # ticketflow-hub
    birth_date: Optional[str] = None  # ticketflow-hub
    country: Optional[str] = None
    region: Optional[str] = None
    city: Optional[str] = None
    street: Optional[str] = None
    building: Optional[str] = None
    house: Optional[str] = None  # alias для ticketflow-hub

    @model_validator(mode="after")
    def ensure_id(self):
        if not (self.id or self.client_guid):
            raise ValueError("Требуется id или client_guid")
        return self

    def get_id(self) -> str:
        return (self.id or self.client_guid or "").strip()

    def get_building(self) -> Optional[str]:
        return self.building or self.house


class TicketProcessResponse(BaseModel):
    """Ответ после обработки и распределения. Совместимость с ticketflow-hub."""
    status: str
    ticket_id: str
    assigned_manager_id: Optional[int] = None
    assigned_manager_name: Optional[str] = None
    assigned_office: Optional[str] = None
    analysis: Optional[TicketAnalysis] = None
    message: Optional[str] = None
    warning: Optional[str] = None  # предупреждение (напр. нет подходящего менеджера)
    ticket: Optional["TicketResponse"] = None  # полный ticket для frontend


class TicketResponse(BaseModel):
    """Обращение для отображения (Лид -> Аналитика ИИ -> Менеджер). Совместимость с ticketflow-hub."""
    id: str
    client_guid: Optional[str] = None  # alias для frontend
    description: str
    segment: str
    # Адрес (из CSV)
    country: Optional[str] = None
    region: Optional[str] = None
    city: Optional[str] = None
    street: Optional[str] = None
    building: Optional[str] = None
    house: Optional[str] = None  # alias
    address_display: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None
    # AI-аналитика
    ticket_type: Optional[str] = None
    type: Optional[str] = None  # alias для frontend
    sentiment: Optional[str] = None
    tonality: Optional[str] = None  # alias для frontend
    priority: Optional[int] = None
    language: Optional[str] = None
    summary: Optional[str] = None
    recommendation: Optional[str] = None
    draft_response: Optional[str] = None  # Zero-Click Copy Draft
    # SLA Safety Net
    sla_deadline: Optional[str] = None  # ISO datetime
    time_to_breach_minutes: Optional[int] = None
    is_urgent: Optional[bool] = None  # True если < 30 мин до breach
    # Assignment
    assigned_manager_id: Optional[int] = None
    assigned_manager_name: Optional[str] = None
    assigned_office: Optional[str] = None  # для ticketflow-hub
    status: Optional[str] = "distributed"  # pending | processing | distributed

    class Config:
        from_attributes = True
