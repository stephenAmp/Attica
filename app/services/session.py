from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID
from app.core.config import Settings
from app.models.general import BrowserSession
from datetime import datetime, timezone, timedelta
from app.utils.security import hash_token
import secrets
from sqlalchemy import select
from app.models.general import User
from app.services.current_user import get_current_user_profile
from starlette.concurrency import run_in_threadpool
from app.utils.security import verify_password
from app.schema.session import BrowserLogin, CurrentUserRead
from fastapi import HTTPException, Response

settings = Settings()

class SessionService:
    def __init__(self, db: AsyncSession):
        self.db = db


    async def createSession(self, user_id: UUID):
        token = secrets.token_urlsafe(32)
        csrf = secrets.token_urlsafe(32)
        expires_at = datetime.now(timezone.utc) + timedelta(hours = settings.session_duration_hours)

        session = BrowserSession(
            user_id = user_id,
            csrf_hash = hash_token(csrf),
            expires_at = expires_at,
            token_hash = hash_token(token) 
        )

        self.db.add(session)

        return token, csrf


    async def get_session(self, token: str) -> BrowserSession | None:
        statement = select(BrowserSession).where(
            BrowserSession.token_hash == hash_token(token), 
            BrowserSession.revoked_at.is_(None),
            BrowserSession.expires_at > datetime.now(timezone.utc)
        )

        return await self.db.scalar(statement)





    async def authenticate_workspace_user(self, data: BrowserLogin) -> CurrentUserRead:
        user = await self.db.scalar(select(User).where(User.email == data.email.lower()))
    
        if user is None or not user.is_active:
            raise HTTPException(status_code = 401, detail = "Invalid email or password")
    
        valid_password = await run_in_threadpool(verify_password, data.password,user.hashed_password)
        if not valid_password:
            raise HTTPException(status_code = 401, detail = "Invalid email or password")
    
        return await get_current_user_profile(self.db, user.id)

    async def browserLogin(self, data: BrowserLogin, response: Response):
        profile = await self.authenticate_workspace_user(data)
        token, csrf_token = await self.createSession(profile.id)
    
        await self.db.commit()
    
        max_age = settings.session_duration_hours * 3600
    
        response.set_cookie(
            key = settings.session_cookie_name,
            value = token,
            httponly = True,
            secure = settings.cookie_secure,
            samesite = "lax",
            max_age = max_age,
            path = "/",
        )
    
        response.set_cookie(
            key = settings.csrf_cookie_name,
            value = csrf_token,
            httponly = False,
            secure = settings.cookie_secure,
            samesite = "lax",
            max_age = max_age,
            path = "/",
        )
    
        response.headers["Cache-Control"] = "no-store"
    
        return profile


    async def browserLogout(self, response: Response, session: BrowserSession):
        session.revoked_at = datetime.now(timezone.utc)
        await self.db.commit()
        
        response.delete_cookie(
            settings.session_cookie_name,
            path = "/",
            secure = settings.cookie_secure,
            httponly = True,
            samesite = "lax",
        )
    
        response.delete_cookie(
            settings.csrf_cookie_name,
            path = "/",
            secure = settings.cookie_secure,
            samesite = "lax",
        )