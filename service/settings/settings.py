from typing import List
from fastapi import APIRouter, Depends, HTTPException, status

from ..auth.security import User, get_current_user
from .repository import SettingsRepository
from .schemas import SettingsCreate, SettingsInDB

# Create a new router for settings
router = APIRouter(
    prefix="/api/v1/settings",
    tags=["settings"],
)

# Dependency to get the repository instance
def get_settings_repository() -> SettingsRepository:
    return SettingsRepository()

@router.post("/", response_model=SettingsInDB, status_code=status.HTTP_201_CREATED)
async def create_setting(
    setting: SettingsCreate,
    current_user: User = Depends(get_current_user),
    repo: SettingsRepository = Depends(get_settings_repository),
):
    """
    Create a new setting for the authenticated user.
    This will also deactivate any other existing setting.
    """
    new_setting = await repo.create(user_id=current_user.id, setting=setting)
    return new_setting

@router.get("/", response_model=List[SettingsInDB])
async def get_all_settings(
    current_user: User = Depends(get_current_user),
    repo: SettingsRepository = Depends(get_settings_repository),
):
    """
    Get all saved settings for the authenticated user.
    """
    return await repo.get_all(user_id=current_user.id)

@router.get("/current", response_model=SettingsInDB)
async def get_current_active_setting(
    current_user: User = Depends(get_current_user),
    repo: SettingsRepository = Depends(get_settings_repository),
):
    """
    Get the current active setting for the authenticated user.
    """
    active_setting = await repo.get_active(user_id=current_user.id)
    if not active_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active setting found for the current user.",
        )
    return active_setting

@router.put("/{setting_id}", response_model=SettingsInDB)
async def update_setting(
    setting_id: str,
    setting: SettingsCreate,
    current_user: User = Depends(get_current_user),
    repo: SettingsRepository = Depends(get_settings_repository),
):
    """
    Update a specific setting by its ID.
    """
    updated_setting = await repo.update(
        user_id=current_user.id, setting_id=setting_id, setting=setting
    )
    if not updated_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Setting with id {setting_id} not found.",
        )
    return updated_setting

@router.delete("/{setting_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_setting(
    setting_id: str,
    current_user: User = Depends(get_current_user),
    repo: SettingsRepository = Depends(get_settings_repository),
):
    """
    Delete a specific setting by its ID.
    """
    # The repository's delete method could be enhanced to return False
    # if the document doesn't exist, for now we assume success.
    await repo.delete(user_id=current_user.id, setting_id=setting_id)
    return

@router.put("/{setting_id}/activate", response_model=SettingsInDB)
async def activate_setting(
    setting_id: str,
    current_user: User = Depends(get_current_user),
    repo: SettingsRepository = Depends(get_settings_repository),
):
    """
    Set a specific setting as active.
    This will deactivate any other active setting.
    """
    activated_setting = await repo.set_active(
        user_id=current_user.id, setting_id=setting_id
    )
    if not activated_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Setting with id {setting_id} not found.",
        )
    return activated_setting
