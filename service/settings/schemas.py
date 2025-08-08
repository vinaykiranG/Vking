from pydantic import BaseModel
from datetime import datetime

class SettingsBase(BaseModel):
    logo_name: str
    color: str

class SettingsCreate(SettingsBase):
    pass

class SettingsInDB(SettingsBase):
    id: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
