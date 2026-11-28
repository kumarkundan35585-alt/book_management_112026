import pytest


@pytest.mark.health
def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "healthy"}


@pytest.mark.functional
def test_get_books_empty(client, db_connection):
    response = client.get("/")
    assert response.status_code == 200
    assert response.get_json() == []


@pytest.mark.create_api
def test_create_valid_book(client, auth_headers):
    payload = {
        "publisher": "O'Reilly",
        "name": "Flask101",
        "date": "2025-01-01",
        "cost": 49.99,
        "edition": "2nd edition",
        "genre": "Technology",
    }
    response = client.post("/create", json=payload, headers=auth_headers)
    data = response.get_json()
    assert response.status_code == 201
    assert data["name"] == "Flask101"
    assert data["cost"] == 49.99
    assert data["genre"] == "Technology"


@pytest.mark.create_api
def test_create_missing_field(client, auth_headers):
    payload = {
        "name": "Flask101",
        "date": "2025-01-01",
        "cost": 49.99,
    }
    response = client.post("/create", json=payload, headers=auth_headers)
    assert response.status_code == 400


@pytest.mark.create_api
def test_create_invalid_cost(client, auth_headers):
    payload = {
        "publisher": "Packt",
        "name": "Flask",
        "date": "2025-01-01",
        "cost": "abc",
    }
    response = client.post("/create", json=payload, headers=auth_headers)
    assert response.status_code == 400


@pytest.mark.create_api
def test_create_invalid_date(client, auth_headers):
    payload = {
        "publisher": "Packt",
        "name": "Flask",
        "date": "32-13-2025",
        "cost": 39.99,
    }
    response = client.post("/create", json=payload, headers=auth_headers)
    assert response.status_code == 400


@pytest.mark.create_api
def test_create_empty_body(client, auth_headers):
    response = client.post("/create", data="", content_type="application/json", headers=auth_headers)
    assert response.status_code == 400


@pytest.mark.update_api
def test_update_valid_book(client, auth_headers, create_sample_book):
    book_id = create_sample_book["id"]
    payload = {
        "publisher": "O'Reilly",
        "name": "Updated Flask101",
        "date": "2025-02-01",
        "cost": 59.99,
        "edition": "3rd edition",
        "genre": "Science",
    }
    response = client.put(f"/update/{book_id}", json=payload, headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json()["name"] == "Updated Flask101"
    assert response.get_json()["genre"] == "Science"


@pytest.mark.update_api
def test_update_nonexistent_book(client, auth_headers):
    payload = {
        "publisher": "X",
        "name": "Y",
        "date": "2025-01-01",
        "cost": 10,
    }
    response = client.put("/update/99999", json=payload, headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.delete_api
def test_delete_existing_book(client, auth_headers, create_sample_book):
    book_id = create_sample_book["id"]
    response = client.delete(f"/delete/{book_id}", headers=auth_headers)
    assert response.status_code == 200


@pytest.mark.delete_api
def test_delete_nonexistent_book(client, auth_headers):
    response = client.delete("/delete/99999", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.db_failure
def test_db_connection_failure(client, monkeypatch):
    def boom(*args, **kwargs):
        raise RuntimeError("DB down")

    monkeypatch.setattr("app.db.session.execute", boom)
    response = client.get("/health")
    assert response.status_code == 503


@pytest.mark.global_error
def test_404_not_found(client):
    response = client.get("/nonexistent-route")
    assert response.status_code == 404


@pytest.mark.global_error
def test_method_not_allowed(client):
    response = client.post("/health")
    assert response.status_code == 405