import hmac

from typing import Annotated

from fastapi import Depends, Request, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.storage.postgres import get_session
from app.models.general import BrowserSession
from app.services.session import SessionService
from app.utils.security import hash_token
from app.core.config import Settings


settings = Settings()

def require_trusted_origin(request: Request):
    if request.headers.get("origin") != settings.frontend_origin:
        raise HTTPException(status_code = 403,detail = "Untrusted request origin")


async def get_browser_session(request: Request, db: Annotated[AsyncSession, Depends(get_session)]) -> BrowserSession:

    token = request.cookies.get(settings.session_cookie_name)

    if not token:
        raise HTTPException(status_code = 401, detail = "Not authenticated")

    session = await SessionService(db).get_session(token)

    if session is None:
        raise HTTPException(status_code = 401, detail = "Invalid or expired session")

    return session


def require_csrf(request: Request, session: Annotated[BrowserSession, Depends(get_browser_session)]):
    require_trusted_origin(request)

    csrf_token = request.headers.get("X-CSRF-Token")

    if not csrf_token or not hmac.compare_digest(
        hash_token(csrf_token),
        session.csrf_hash,
    ):
        raise HTTPException(status_code = 403, detail = "Invalid CSRF token")

async def resolve_browser_user_id(request: Request, db: AsyncSession):
    session = await get_browser_session(request, db)

    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        require_csrf(request, session)

    return session.user_id