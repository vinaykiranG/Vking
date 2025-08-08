from fastapi import APIRouter, Depends, HTTPException, status
from typing import List

from ..auth.security import get_current_user, User
from .schemas import SettingsCreate, SettingsInDB, SettingsBase
from .repository import SettingsRepository

router = APIRouter(
    prefix="/api/v1/settings",
    tags=["settings"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=SettingsInDB, status_code=status.HTTP_201_CREATED)
async def create_setting(
    setting: SettingsCreate,
    current_user: User = Depends(get_current_user)
):
    """
    Create a new setting. When a new setting is created, it becomes the
    active one, and any previously active setting is deactivated.
    """
    new_setting = await SettingsRepository.create(current_user.user_id, setting)
    return new_setting

@router.get("/", response_model=List[SettingsInDB])
async def get_all_settings(
    current_user: User = Depends(get_current_user)
):
    """
    Get all settings for the current user.
    """
    return await SettingsRepository.get_all(current_user.user_id)

@router.get("/current", response_model=SettingsInDB)
async def get_current_setting(
    current_user: User = Depends(get_current_user)
):
    """
    Get the currently active setting for the user.
    """
    active_setting = await SettingsRepository.get_active(current_user.user_id)
    if not active_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active setting found.",
        )
    return active_setting

@router.put("/{setting_id}", response_model=SettingsInDB)
async def update_setting(
    setting_id: str,
    setting: SettingsBase,
    current_user: User = Depends(get_current_user)
):
    """
    Update a specific setting's logo name and color.
    """
    updated_setting = await SettingsRepository.update(
        current_user.user_id, setting_id, setting
    )
    if not updated_setting:
         raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Setting with id {setting_id} not found",
        )
    return updated_setting


@router.delete("/{setting_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_setting(
    setting_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Delete a specific setting.
    """
    await SettingsRepository.delete(current_user.user_id, setting_id)
    return

@router.put("/{setting_id}/activate", response_model=SettingsInDB)
async def activate_setting(
    setting_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Set a specific setting as the active one.
    """
    try:
        activated_setting = await SettingsRepository.set_active(
            current_user.user_id, setting_id
        )
        return activated_setting
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Setting with id {setting_id} not found.",
        )
