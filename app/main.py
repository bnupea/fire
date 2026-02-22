"""
Freedom Intelligent Routing Engine (FIRE)
ТЗ: автоматическая обработка и распределение обращений клиентов.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.api.routes import api_router
import app.models  # noqa: F401 — регистрация моделей для create_all


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Создание таблиц при первом запуске (tickets, managers, business_units, system_state)
    import app.models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    yield
    # shutdown if needed


app = FastAPI(
    title="FIRE API",
    description="Freedom Intelligent Routing Engine — распределение обращений по менеджерам",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router, prefix="/api")


@app.get("/")
async def root():
    return {
        "message": "FIRE API",
        "docs": "/docs",
        "api": "/api",
    }
