from fastapi.testclient import TestClient

from app.main import create_app


def test_health_returns_up() -> None:
    client = TestClient(create_app())
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "UP"}


def test_unknown_api_route_returns_404() -> None:
    client = TestClient(create_app())
    assert client.get("/api/does-not-exist").status_code == 404
