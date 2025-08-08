# service/api/endpoints/ui_settings.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
import os

# Assuming FirestoreService and utils are available in the service package
from ...firestore.firestore import FirestoreService
from ...utils import utils
from ...storage import storage_service # For logo upload to GCS

router = APIRouter()
firestore_service = FirestoreService()

# Define Pydantic models for request/response bodies
class UserSetting(BaseModel):
    id: Optional[str] = None # For saved settings
    brandName: str
    logo: str # Can be base64 data URL or GCS signed URL
    primaryColor: str

class GetSettingsResponse(BaseModel):
    current_settings: Optional[UserSetting]
    saved_settings: List[UserSetting]

@router.get("/get-settings", response_model=GetSettingsResponse)
async def get_settings_api(user_id: str):
    """Fetches current and saved user settings."""
    settings_data = firestore_service.get_user_settings(user_id)

    current_settings = None
    saved_settings = []

    if settings_data:
        if 'current_settings' in settings_data and settings_data['current_settings']:
            current_settings_raw = settings_data['current_settings']
            if 'logo' in current_settings_raw and current_settings_raw['logo'].startswith('gs://'):
                current_settings_raw['logo'] = utils.get_signed_uri_from_gcs_uri(current_settings_raw['logo'])
            current_settings = UserSetting(**current_settings_raw)

        if 'saved_settings' in settings_data and settings_data['saved_settings']:
            for saved_setting_raw in settings_data['saved_settings']:
                if 'logo' in saved_setting_raw and saved_setting_raw['logo'].startswith('gs://'):
                    saved_setting_raw['logo'] = utils.get_signed_uri_from_gcs_uri(saved_setting_raw['logo'])
                saved_settings.append(UserSetting(**saved_setting_raw))

    return GetSettingsResponse(current_settings=current_settings, saved_settings=saved_settings)


@router.post("/save-current-settings")
async def save_current_settings_api(user_id: str, settings: UserSetting):
    """Saves the current user settings."""
    # If logo is a data URL, upload to GCS and get GCS URI
    if settings.logo.startswith('data:'):
        try:
            # Assuming a function to upload base64 to GCS exists in storage_service
            # You'll need to implement storage_service.upload_base64_to_gcs
            # This function should return the GCS URI (e.g., 'gs://bucket/path/to/blob.png')
            logo_blob_name = f"user_logos/{user_id}/{uuid.uuid4()}.png"
            gcs_uri = storage_service.upload_base64_to_gcs(
                base64_data=settings.logo,
                bucket_name=utils.GCS_BUCKET, # Use the GCS_BUCKET from utils
                blob_name=logo_blob_name
            )
            settings.logo = gcs_uri
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to upload logo: {e}")

    firestore_service.save_current_settings(user_id, settings.dict())
    return {"message": "Current settings saved successfully."}

@router.post("/add-saved-setting")
async def add_saved_setting_api(user_id: str, new_setting: UserSetting):
    """Adds a new setting to the user's saved list."""
    # If logo is a data URL, upload to GCS and get GCS URI
    if new_setting.logo.startswith('data:'):
        try:
            logo_blob_name = f"user_logos/{user_id}/{uuid.uuid4()}.png"
            gcs_uri = storage_service.upload_base64_to_gcs(
                base64_data=new_setting.logo,
                bucket_name=utils.GCS_BUCKET,
                blob_name=logo_blob_name
            )
            new_setting.logo = gcs_uri
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to upload logo: {e}")

    firestore_service.add_saved_setting(user_id, new_setting.dict())
    return {"message": "New setting added successfully."}

@router.delete("/delete-saved-setting")
async def delete_saved_setting_api(user_id: str, setting_id: str):
    """Deletes a specific saved setting."""
    firestore_service.delete_saved_setting(user_id, setting_id)
    return {"message": "Saved setting deleted successfully."}
