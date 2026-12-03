import asyncio
from getpass import getpass

from fastapi import HTTPException
from pydantic import ValidationError

from app.schema.session import BrowserLogin
from app.services.session import SessionService

from app.services.bootstrap import (
    BootstrapService,
    BootstrapError,
)
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from app.core.config import Settings

from app.utils.security import hash_password


async def setup():

    settings = Settings()
    if not settings.is_community:
        print("Setup is only available in Community edition.")
        return 1

    print("\nWelcome to Attica Community Setup\n")

    print("1. Log in to an existing workspace")
    print("2. Sign up and initialize a new workspace")
    choice = input("Choose 1 or 2: ").strip()
    if choice not in {"1", "2"}:
        print("Choose 1 for login or 2 for signup.")
        return 1

    engine = create_async_engine(str(settings.database_url), hide_parameters=True)
    try:
        async with AsyncSession(engine) as session:
            if choice == "1":
                credentials = BrowserLogin(email=input("Email: ").strip(), password=getpass("Password: "))
                profile = await SessionService(session).authenticate_workspace_user(credentials)
                workspace_id = profile.workspace.id
                print("Login successful.")
            else:
                workspace_id = await sign_up(session)
                if workspace_id is None:
                    return 1
                print("Signup successful. Your workspace is ready.")
    except ValidationError:
        print("Invalid email or password.")
        return 1
    except (BootstrapError, HTTPException) as exc:
        print(exc.detail if isinstance(exc, HTTPException) else str(exc))
        return 1
    finally:
        await engine.dispose()

    print(f"Workspace overview: {settings.frontend_origin.rstrip('/')}/tenants/{workspace_id}")
    print("Open this link in your browser. Sign in if prompted.")
    return 0


async def sign_up(session: AsyncSession):
    workspace_name = input("Workspace name: ").strip()
    workspace_email = input("Workspace email: ").strip()
    phone = input("Workspace phone: ").strip()
    location = input("Workspace location: ").strip()

    full_name = input("Administrator name: ").strip()
    email = input("Administrator email: ").strip().lower()

    password = getpass("Password: ")
    confirm_password = getpass("Confirm password: ")

    if not all([
        workspace_name,
        workspace_email,
        phone,
        location,
        full_name,
        email,
    ]):
        print("All fields are required.")
        return None

    if password != confirm_password:
        print("Passwords do not match.")
        return None

    if len(password) < 8:
        print("Password must contain at least 8 characters.")
        return None

    try:
        credentials = BrowserLogin(email=email, password=password)
    except ValidationError:
        print("Enter a valid administrator email and a password of 8 to 1024 characters.")
        return None

    hashed_password = await asyncio.to_thread(
        hash_password,
        password,
    )

    return await BootstrapService(session).initialize(
        full_name=full_name,
        email=str(credentials.email),
        hashed_password=hashed_password,
        workspace_name=workspace_name,
        workspace_email=workspace_email,
        phone=phone,
        location=location,
    )


def main():
    try:
        raise SystemExit(asyncio.run(setup()))
    except KeyboardInterrupt:
        print("\nSetup cancelled.")
        raise SystemExit(130)


if __name__ == "__main__":
    main()