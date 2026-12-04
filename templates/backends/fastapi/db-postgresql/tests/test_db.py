import pytest

from app import db


def test_database_url_is_required(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        db.database_url()


def test_database_url_uses_psycopg_driver(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgres://user:test-secret@localhost:5432/test")
    assert db.database_url() == "postgresql+psycopg://user:test-secret@localhost:5432/test"


def test_engine_is_created_without_connecting(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:test-secret@localhost:5432/test")
    db.get_engine.cache_clear()
    engine = db.get_engine()
    assert engine.dialect.name == "postgresql"
    db.get_engine.cache_clear()
