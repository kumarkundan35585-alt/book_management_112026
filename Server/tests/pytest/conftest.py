from pathlib import Path
import sys
import pytest

SERVER_DIR = str(Path(__file__).resolve().parents[2])
if SERVER_DIR not in sys.path:
    sys.path.insert(0, SERVER_DIR)

import app as app_module
from app import app as flask_app, db, init_db


@pytest.fixture
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_books.db"
    monkeypatch.setattr(app_module, "DB_PATH", str(db_file))
    flask_app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_file}"
    flask_app.config["TESTING"] = True

    init_db()

    with flask_app.test_client() as test_client:
        yield test_client

    with flask_app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def auth_headers(client):
    res = client.post("/login", json={"username": "admin", "password": "admin123"})
    assert res.status_code == 200
    token = res.get_json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def db_connection(client):
    with flask_app.app_context():
        yield db.session


@pytest.fixture
def create_sample_book(client, auth_headers):
    payload = {
        "publisher": "O'Reilly",
        "name": "Sample Book",
        "date": "2025-01-01",
        "cost": 29.99,
        "edition": "1st edition",
        "genre": "Technology",
    }
    res = client.post("/create", json=payload, headers=auth_headers)
    assert res.status_code == 201
    return res.get_json()