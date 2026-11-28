from pydantic import BaseModel, EmailStr, Field
from typing import Literal
from uuid import UUID

class BrowserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length = 8, max_length = 1024)


class WorkspaceRead(BaseModel):
    id: UUID
    name: str
    role: Literal["admin", "viewer", "developer"]


class CurrentUserRead(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr
    workspace: WorkspaceRead


