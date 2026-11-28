import uuid as uuid_lib
from sqlalchemy.orm import  mapped_column, Mapped
from sqlalchemy import Uuid, ForeignKey, DateTime, String, Integer, Text, Boolean, Computed, CheckConstraint, UniqueConstraint, Index
from sqlalchemy.dialects.postgresql import JSONB
from datetime import datetime, timezone
from app.storage.postgres import Base


class Tenant(Base):
    __tablename__ = "tenant"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid_lib.uuid4)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(100), nullable=True)
    location: Mapped[str | None ] = mapped_column(String(100), nullable=True)


class User(Base):
    __tablename__ = "user"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid_lib.uuid4)
    full_name: Mapped[str] = mapped_column(String(100), nullable = False)
    email: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default = True)
    hashed_password: Mapped[str] = mapped_column(String(100), nullable=False)


class UserTenants(Base):
    __tablename__="user_tenant"

    user_id : Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("user.id"), primary_key=True, nullable=False)
    tenant_id : Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("tenant.id"), primary_key=True, nullable=False)
    role_id: Mapped[uuid_lib.UUID] = mapped_column(
    ForeignKey("role.id"), nullable=False
)


class Role(Base):
    __tablename__ = "role"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, nullable=False, default=uuid_lib.uuid4)
    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)

class Permission(Base):
    __tablename__ = "permission"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True),primary_key=True, nullable=False, default=uuid_lib.uuid4)
    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)


# Permission each role in a tenant has
class RolePermission(Base):
    __tablename__="role_permission"

    role_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("role.id"), primary_key=True, nullable=False)
    permission_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("permission.id"), primary_key=True, nullable=False)


class IngestionAPIKey(Base):
    __tablename__ = "ingestion_api_key"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid = True), primary_key = True, default = uuid_lib.uuid4)
    tenant_id:Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("tenant.id"), nullable=False, index = True)
    name: Mapped[str] = mapped_column(String(100), nullable = False)
    secret_hash: Mapped[str] = mapped_column(String(64), nullable = False)
    created_by:Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("user.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default = lambda: datetime.now(timezone.utc))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable = True)
    


class Interaction(Base):
    __tablename__ = "interaction"

    id:Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid_lib.uuid4)
    idempotency_key: Mapped[str] = mapped_column(String(255), nullable=False)
    payload_hash: Mapped[str] = mapped_column(String(64), nullable=False)

    tenant_id:Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("tenant.id"), nullable=False)
    created_by: Mapped[uuid_lib.UUID | None] = mapped_column(ForeignKey("user.id"))
    ingestion_key_id: Mapped[uuid_lib.UUID | None] = mapped_column(ForeignKey("ingestion_api_key.id"))
    source_type: Mapped[str] = mapped_column(String(7), Computed("CASE WHEN ingestion_key_id IS NULL THEN 'user' ELSE 'api_key' END", persisted=True))
    source_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(), Computed("COALESCE(ingestion_key_id, created_by)", persisted=True))
    occurred_at: Mapped[datetime] = mapped_column(
    DateTime(timezone=True), nullable=False)
    ingested_at: Mapped[datetime] = mapped_column(
    DateTime(timezone=True), nullable=False, default = lambda: datetime.now(timezone.utc))
    status: Mapped[str] = mapped_column(String(30), nullable=False)
    model: Mapped[str] = mapped_column(String(255), nullable=False)
    latency_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    input_token: Mapped[int] = mapped_column(Integer, nullable=False)
    output_token: Mapped[int] = mapped_column(Integer, nullable=False)
    input: Mapped[str | None] = mapped_column(Text, nullable=True)
    output: Mapped[str| None] = mapped_column(Text, nullable=True)
    scores: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    schema_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    feature: Mapped[str | None] = mapped_column(String(255), nullable=True)
    environment: Mapped[str | None] = mapped_column(String(100), nullable=True)
    prompt_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    release: Mapped[str | None] = mapped_column(String(50), nullable=True)
    trace_id: Mapped[str | None] = mapped_column(String(255), nullable=True)


    __table_args__ = (
        CheckConstraint("num_nonnulls(created_by, ingestion_key_id) = 1", name="ck_interaction_source"),
        UniqueConstraint(
            "tenant_id", 
            "idempotency_key",
            name="uq_tenant_idempotency_key"
        ),
        Index(
            "ix_interaction_tenant_trace_occurred_id",
            "tenant_id",
            "trace_id",
            "occurred_at",
            "id"
        )
    )


class Outcome(Base):
    __tablename__ = "outcome"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid = True), primary_key = True, default = uuid_lib.uuid4)
    event_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid = True), nullable = False)
    tenant_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid = True), ForeignKey("tenant.id"))
    trace_id: Mapped[str] = mapped_column(String(255), nullable = False)
    name: Mapped[str] = mapped_column(String(255))
    ingested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default = lambda: datetime.now(timezone.utc))
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "event_id",
            name="uq_tenant_outcome_event",
        ),
        Index(
            "ix_outcome_tenant_trace_occurred",
            "tenant_id",
            "trace_id",
            "occurred_at",
        ),
    )
    

class OutboxEvent(Base):
    __tablename__ = "outbox_event"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True,  default = uuid_lib.uuid4)
    interaction_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("interaction.id"), nullable=False)
    tenant_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("tenant.id"), nullable=False)
    event_type: Mapped[str] = mapped_column(String(100))
    payload: Mapped[dict] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default = lambda: datetime.now(timezone.utc))
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ProcessedEvent(Base):
    __tablename__ = "processed_events"

    event_id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    interaction_id: Mapped[uuid_lib.UUID] = mapped_column(ForeignKey("interaction.id"), nullable=False)
    tenant_id: Mapped[uuid_lib.UUID] = mapped_column(ForeignKey("tenant.id"), nullable=False)
    total_tokens: Mapped[int] = mapped_column(Integer, nullable=False)
    latency_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    is_error: Mapped[bool] = mapped_column(Boolean, nullable=False)
    output_empty: Mapped[bool | None] = mapped_column(Boolean, nullable=True)


    feature: Mapped[str | None] = mapped_column(String(255), nullable=True)
    environment: Mapped[str | None] = mapped_column(String(100), nullable=True)
    prompt_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    release: Mapped[str | None] = mapped_column(String(50), nullable=True)
    trace_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    processed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class InstanceSettings(Base):
    __tablename__ = "instance_settings"
    __table_args__ = (CheckConstraint("id = 1", name="ck_instance_settings_singleton"),)

    id: Mapped[int] = mapped_column(Integer, primary_key = True, autoincrement = False, default = 1)
    workspace_id: Mapped[uuid_lib.UUID | None] = mapped_column(Uuid(as_uuid = True), ForeignKey("tenant.id", ondelete = "RESTRICT"), nullable = True)
    initialized_at: Mapped[datetime | None] = mapped_column(DateTime(timezone = True), nullable = True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone = True), nullable = False, default=lambda: datetime.now(timezone.utc))


class BrowserSession(Base):
    __tablename__ = "browser_session"

    id: Mapped[uuid_lib.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid_lib.uuid4)
    user_id: Mapped[uuid_lib.UUID] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), nullable=False, index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    csrf_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)