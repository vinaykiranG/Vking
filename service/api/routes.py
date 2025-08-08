# service/api/routes.py
from fastapi import APIRouter
from .endpoints import ui_settings

api_router = APIRouter()
api_router.include_router(ui_settings.router, prefix="/ui-settings", tags=["UI Settings"])

# You can add other routers here if you have more API groups
# from .endpoints import video_processing_endpoints
# api_router.include_router(video_processing_endpoints.router, prefix="/video", tags=["Video Processing"])
