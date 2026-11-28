from uuid import UUID
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.general import User, Tenant, Role, UserTenants
from app.models.general import InstanceSettings
from app.schema.session import CurrentUserRead, WorkspaceRead


async def get_current_user_profile(db: AsyncSession, user_id: UUID) -> CurrentUserRead:
    statement = (select(User, Tenant, Role).join(UserTenants, UserTenants.user_id == User.id)
        .join(
            Tenant,
            Tenant.id == UserTenants.tenant_id,
        )
        .join(
            Role,
            Role.id == UserTenants.role_id,
        )
        .join(
            InstanceSettings,
            InstanceSettings.workspace_id == Tenant.id,
        )
        .where(
            User.id == user_id,
            User.is_active.is_(True),
            InstanceSettings.id == 1,
            InstanceSettings.initialized_at.is_not(None),
        )
    )

    result = (await db.execute(statement)).one_or_none()

    if result is None:
        raise HTTPException(
            status_code=403,
            detail="No active workspace membership",
        )

    user, tenant, role = result

    return CurrentUserRead(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        workspace=WorkspaceRead(
            id=tenant.id,
            name=tenant.name,
            role=role.name,
        ),
    )