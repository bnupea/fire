from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BusinessUnit
from app.schemas.business_unit import BusinessUnitResponse

router = APIRouter()


@router.get("/", response_model=list[BusinessUnitResponse])
def list_units(db: Session = Depends(get_db)):
    units = db.query(BusinessUnit).all()
    return [BusinessUnitResponse.model_validate(u) for u in units]
