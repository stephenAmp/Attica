from typing import Annotated
from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession
from app.storage.postgres import get_session
from app.schema.session import BrowserLogin, CurrentUserRead
from app.api.session_dependencies import require_trusted_origin
from app.api.auth import limiter
from app.models.general import BrowserSession
from app.api.session_dependencies import get_browser_session, require_csrf
from app.services.session import SessionService
from app.services.current_user import get_current_user_profile


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/session/login", response_model=CurrentUserRead, dependencies=[Depends(require_trusted_origin), Depends(limiter)])
async def browser_login(data: BrowserLogin, response: Response, db: Annotated[AsyncSession, Depends(get_session)]):
    return await SessionService(db).browserLogin(data, response)

@router.get("/me", response_model=CurrentUserRead)
async def auth_me(response: Response, session: Annotated[BrowserSession, Depends(get_browser_session)], db: Annotated[AsyncSession, Depends(get_session)]):
    response.headers["Cache-Control"] = "no-store"

    return await get_current_user_profile(db, session.user_id)


@router.post("/logout", status_code = 204, dependencies=[Depends(require_csrf)])
async def logout(response: Response, session: Annotated[BrowserSession, Depends(get_browser_session)], db: Annotated[AsyncSession, Depends(get_session)]):
    await SessionService(db).browserLogout(response, session)