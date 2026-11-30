from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user, get_tenant_membership, TenantSpecificRateLimiter, RateLimiter
from app.models.general import User, UserTenants, Interaction
from app.schema.tenant import TenantCreate, TenantRead, WorkspaceOverview
from app.services.tenant import TenantService
from app.api.edition import require_cloud_edition
from app.storage.postgres import get_session

router = APIRouter(prefix="/tenants", tags=["tenants"])
limiter = TenantSpecificRateLimiter(100, 60)
generic_rate_limiter = RateLimiter(100, 60)

@router.post("", response_model=TenantRead, dependencies=[Depends(require_cloud_edition), Depends(generic_rate_limiter)], status_code=status.HTTP_201_CREATED)
async def create_tenant(
    data: TenantCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> TenantRead:
    try:
        response =  await TenantService(session).createTenant(data, creator_id=current_user.id)
        await session.commit()
        return response

    except Exception:
        await session.rollback()
        raise


@router.get("/{tenant_id}", dependencies=[Depends(limiter)], response_model=TenantRead)
async def get_tenant(
    membership: Annotated[UserTenants, Depends(get_tenant_membership)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> TenantRead:
    return await TenantService(session).getTenant(membership.tenant_id)


@router.get("/{tenant_id}/overview", response_model=WorkspaceOverview)
async def workspace_overview(
    membership: Annotated[UserTenants, Depends(get_tenant_membership)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> WorkspaceOverview:
    statement = select(
        func.count().label("interactions"),
        func.count(func.distinct(Interaction.trace_id)).label("traces"),
        func.count().filter(Interaction.status == "error").label("failed_calls"),
        (func.coalesce(func.sum(Interaction.input_token), 0)
         + func.coalesce(func.sum(Interaction.output_token), 0)).label("tokens"),
    ).where(Interaction.tenant_id == membership.tenant_id)
    row = (await session.execute(statement)).mappings().one()
    return WorkspaceOverview.model_validate(row)
