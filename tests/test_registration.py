from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.storage.postgres import get_session

PASSWORD = "a-long-test-password"
PAYLOAD = {
    "full_name": " Stephen Test ",
    "email": " Stephen@Example.com ",
    "password": PASSWORD,
}


@pytest.fixture
def registration_client():
    session = AsyncMock()

    async def override_session():
        yield session

    previous = app.dependency_overrides.copy()
    app.dependency_overrides[get_session] = override_session
    # The database dependency is replaced; no engine startup is needed here.
    client = TestClient(app)
    try:
        yield client, session
    finally:
        client.close()
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous)


def test_community_rejects_public_registration(registration_client):
    client, session = registration_client
    response = client.post("/auth/register", json=PAYLOAD)
    assert response.status_code == 403
    assert response.json()["detail"] == "This operation is unavailable in community edition"
    session.execute.assert_not_awaited()
    session.commit.assert_not_awaited()
