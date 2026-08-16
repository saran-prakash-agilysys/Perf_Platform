from fastapi import APIRouter

from app.api.v1.routes.wlm_routes import router as wlm_router

router = APIRouter(prefix="/api/v1")
router.include_router(wlm_router)
