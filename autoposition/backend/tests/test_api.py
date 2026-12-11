import pytest
from app import create_app
from app.extensions import db
from app.models import Usuario, Cliente, Localizacao, Funcionario


@pytest.fixture()
def app(tmp_path):
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": f"sqlite:///{tmp_path / 'test.db'}",
        "CORS_ORIGINS": ["http://localhost:4173"],
    })
    yield app


@pytest.fixture()
def client(app):
    with app.app_context():
        admin = Usuario(nome="Admin Teste", email="admin@test.local", perfil="Administrador", ativo=True)
        admin.set_password("senha-segura")
        db.session.add(admin)
        cliente = Cliente(nome="Cliente Teste", telefone="31999999999")
        db.session.add(cliente)
        funcionario = Funcionario(nome="Mecânico Teste", cargo="Mecânico", ativo=True)
        db.session.add(funcionario)
        db.session.commit()
    return app.test_client()


def auth_headers(client):
    response = client.post("/api/auth/login", json={"email": "admin@test.local", "senha": "senha-segura"})
    assert response.status_code == 200
    return {"Authorization": "Bearer " + response.json["access_token"]}


def test_login_and_me(client):
    headers = auth_headers(client)
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json["perfil"] == "Administrador"


def test_vehicle_crud_and_kanban(client, app):
    headers = auth_headers(client)
    with app.app_context():
        cliente_id = Cliente.query.first().id
        funcionario_id = Funcionario.query.first().id
        localizacao_id = Localizacao.query.filter_by(nome="Recepção").first().id

    response = client.post("/api/veiculos", headers=headers, json={
        "placa": "ABC1D23", "marca": "Chevrolet", "modelo": "Onix", "ano": 2023,
        "cliente_id": cliente_id, "data_entrada": "2026-12-10", "previsao_entrega": "2026-12-12",
        "etapa_atual": "entrada", "localizacao_id": localizacao_id, "responsavel_id": funcionario_id,
    })
    assert response.status_code == 201
    vehicle_id = response.json["id"]

    response = client.patch(f"/api/kanban/veiculo/{vehicle_id}/etapa", headers=headers, json={"etapa": "em_manutencao"})
    assert response.status_code == 200
    assert response.json["etapa_atual"] == "em_manutencao"

    response = client.get("/api/kanban", headers=headers)
    assert response.status_code == 200
    assert any(vehicle["id"] == vehicle_id for vehicle in response.json["em_manutencao"])


def test_public_vehicle_tracking_without_login(client, app):
    headers = auth_headers(client)
    with app.app_context():
        cliente_id = Cliente.query.first().id
    response = client.post("/api/veiculos", headers=headers, json={
        "placa": "PUB1A23", "marca": "Fiat", "modelo": "Argo", "ano": 2024,
        "cliente_id": cliente_id, "data_entrada": "2026-12-10", "previsao_entrega": "2026-12-14",
        "etapa_atual": "em_manutencao",
    })
    assert response.status_code == 201
    public = client.get("/api/public/veiculo/PUB1A23")
    assert public.status_code == 200
    assert public.json["etapa"] == "Em manutenção"
    assert "telefone" not in public.json


def test_service_request_public_and_admin(client):
    public = client.post("/api/public/solicitacoes", json={
        "nome": "Cliente Novo", "telefone": "31999999999", "placa": "TEST1A23",
        "modelo": "Onix", "servico": "Troca de óleo",
    })
    assert public.status_code == 201

    headers = auth_headers(client)
    requests = client.get("/api/solicitacoes", headers=headers)
    assert requests.status_code == 200
    assert any(item["modelo"] == "Onix" for item in requests.json)

    request_id = public.json["id"]
    updated = client.patch(f"/api/solicitacoes/{request_id}", headers=headers, json={
        "status": "em_atendimento", "observacoes": "Solicitação recebida pela oficina",
    })
    assert updated.status_code == 200
    assert updated.json["status"] == "em_atendimento"


def test_duplicate_plate(client, app):
    headers = auth_headers(client)
    with app.app_context():
        cliente_id = Cliente.query.first().id
    payload = {"placa": "ZZZ9Z99", "marca": "Fiat", "modelo": "Argo", "cliente_id": cliente_id, "data_entrada": "2026-12-10"}
    assert client.post("/api/veiculos", headers=headers, json=payload).status_code == 201
    assert client.post("/api/veiculos", headers=headers, json=payload).status_code == 409
