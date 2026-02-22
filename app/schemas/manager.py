from typing import List, Optional
from pydantic import BaseModel


class ManagerResponse(BaseModel):
    id: int
    full_name: str
    position: str
    skills: List[str]
    current_load: int
    unit_id: int
    business_unit: Optional[str] = None  # название офиса для ticketflow-hub

    class Config:
        from_attributes = True
