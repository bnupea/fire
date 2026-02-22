from fastapi import APIRouter

from app.api.routes import tickets, managers, units, import_csv, health, briefing, sentiment, dashboard

api_router = APIRouter()
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(tickets.router, prefix="/tickets", tags=["tickets"])
api_router.include_router(managers.router, prefix="/managers", tags=["managers"])
api_router.include_router(units.router, prefix="/business-units", tags=["business-units"])
api_router.include_router(import_csv.router, prefix="/import", tags=["import"])
api_router.include_router(briefing.router, prefix="/briefing", tags=["briefing"])
api_router.include_router(sentiment.router, prefix="/sentiment", tags=["sentiment"])
