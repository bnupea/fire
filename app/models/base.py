"""Модели БД по ТЗ: связь Лид -> Аналитика ИИ -> Назначенный менеджер (п.4)."""
import enum
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import relationship

from app.database import Base


# ТЗ п.3.1: Тип обращения
class TicketTypeEnum(str, enum.Enum):
    COMPLAINT = "Жалоба"
    DATA_CHANGE = "Смена данных"
    CONSULTATION = "Консультация"
    CLAIM = "Претензия"
    ERROR = "Неработоспособность приложения"
    FRAUD = "Мошеннические действия"
    SPAM = "Спам"


# ТЗ п.3.1: Тональность
class SentimentEnum(str, enum.Enum):
    POSITIVE = "Позитивный"
    NEUTRAL = "Нейтральный"
    NEGATIVE = "Негативный"


# ТЗ п.2: Сегмент (Mass, VIP, Priority)
class SegmentEnum(str, enum.Enum):
    MASS = "Mass"
    VIP = "VIP"
    PRIORITY = "Priority"


# ТЗ п.2: Должность (Спец, Ведущий спец, Глав спец)
class PositionEnum(str, enum.Enum):
    SPEC = "Спец"
    LEAD_SPEC = "Ведущий спец"
    CHIEF_SPEC = "Глав спец"


class SystemState(Base):
    """Round Robin: глобальный счётчик для поочередного назначения (ТЗ п.3.2)."""
    __tablename__ = "system_state"
    id = Column(Integer, primary_key=True, autoincrement=True)
    global_round_robin_counter = Column(Integer, default=0)


class BusinessUnit(Base):
    """ТЗ п.2: Business Units (Офисы): Офис, Адрес + координаты для гео-фильтра."""
    __tablename__ = "business_units"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255))
    address = Column(String(512))
    lat = Column(Float, nullable=True)
    lon = Column(Float, nullable=True)
    managers = relationship("Manager", back_populates="unit")


class Manager(Base):
    """ТЗ п.2: Менеджеры — ФИО, Должность, Навыки (VIP, ENG, KZ), офис, нагрузка."""
    __tablename__ = "managers"
    id = Column(Integer, primary_key=True, autoincrement=True)
    full_name = Column(String(255))
    position = Column(String(64))  # PositionEnum values
    skills = Column(JSON)  # ["VIP", "ENG", "KZ"]
    current_load = Column(Integer, default=0)
    unit_id = Column(Integer, ForeignKey("business_units.id"), nullable=False)
    unit = relationship("BusinessUnit", back_populates="managers")


class Ticket(Base):
    """ТЗ п.2: Обращения + поля ИИ-аналитики (п.3.1) и назначенный менеджер."""
    __tablename__ = "tickets"
    id = Column(String(64), primary_key=True)  # GUID
    description = Column(Text)
    segment = Column(String(32))  # Mass, VIP, Priority
    # Гео из CSV (страна, область, населенный пункт, улица, дом)
    country = Column(String(64), nullable=True)
    region = Column(String(128), nullable=True)
    city = Column(String(128), nullable=True)
    street = Column(String(256), nullable=True)
    building = Column(String(32), nullable=True)
    # Гео-нормализация (ТЗ п.3.1)
    lat = Column(Float, nullable=True)
    lon = Column(Float, nullable=True)
    # AI Analysis (ТЗ п.3.1)
    ticket_type = Column(String(64), nullable=True)
    sentiment = Column(String(32), nullable=True)
    priority = Column(Integer, nullable=True)
    language = Column(String(8), nullable=True)
    summary = Column(Text, nullable=True)
    recommendation = Column(Text, nullable=True)
    # Audit Trail: почему ИИ выбрал категорию (для отладки)
    ai_reasoning = Column(Text, nullable=True)
    # Zero-Click: превью ответа для "Copy Draft"
    draft_response = Column(Text, nullable=True)
    assigned_manager_id = Column(Integer, ForeignKey("managers.id"), nullable=True)
    manager = relationship("Manager", backref="tickets")
    created_at = Column(DateTime, default=datetime.utcnow)
