import os
from pathlib import Path
from uuid import uuid4
from flask import Flask, jsonify, request, send_from_directory
from flask_jwt_extended import get_jwt, verify_jwt_in_request
from flask_cors import CORS
from app.config import Config
from app.extensions import db, jwt, migrate


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    app.config["SERVER_INSTANCE_ID"] = str(uuid4())
    if test_config:
        app.config.update(test_config)

    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})

    from app.routes.auth import auth_bp
    from app.routes.core import core_bp
    from app.routes.operations import operations_bp
    from app.routes.organizacao import organizacao_bp
    app.register_blueprint(auth_bp)
    app.register_blueprint(core_bp)
    app.register_blueprint(operations_bp)
    app.register_blueprint(organizacao_bp)

    @app.before_request
    def validate_server_instance():
        if not request.path.startswith("/api/") or not request.headers.get("Authorization"):
            return None
        verify_jwt_in_request(optional=True)
        claims = get_jwt()
        if claims and claims.get("server_instance") != app.config["SERVER_INSTANCE_ID"]:
            return jsonify({"error": "Sessão encerrada. Entre novamente."}), 401
        return None

    frontend_dir = Path(__file__).resolve().parents[3]

    @app.post("/api/public/solicitacoes")
    def public_create_request():
        from app.models import SolicitacaoAtendimento
        data = request.get_json(silent=True) or {}
        nome = str(data.get("nome", "")).strip()
        telefone = str(data.get("telefone", "")).strip()
        modelo = str(data.get("modelo", "")).strip()
        servico = str(data.get("servico", "")).strip()
        if not nome or not telefone or not modelo or not servico:
            return jsonify({"error": "Preencha nome, telefone, modelo e serviço."}), 400
        solicitation = SolicitacaoAtendimento(
            nome=nome,
            telefone=telefone,
            placa=str(data.get("placa", "")).strip().upper().replace(" ", "") or None,
            modelo=modelo,
            servico=servico,
        )
        db.session.add(solicitation)
        db.session.commit()
        return jsonify({"id": solicitation.id, "status": solicitation.status}), 201

    @app.get("/api/public/veiculo/<string:placa>")
    def public_vehicle_lookup(placa):
        from app.extensions import db
        from app.models import Veiculo
        normalized = placa.strip().upper().replace(" ", "")
        vehicle = Veiculo.query.filter(db.func.upper(db.func.replace(Veiculo.placa, " ", "")) == normalized, Veiculo.arquivado == False).first()
        if not vehicle:
            return jsonify({"error": "Veículo não encontrado"}), 404
        stages = {
            "entrada": "Entrada de veículos",
            "aguardando_diagnostico": "Aguardando diagnóstico",
            "em_manutencao": "Em manutenção",
            "aguardando_revisao": "Aguardando revisão",
            "finalizado": "Serviços finalizados",
        }
        return jsonify({
            "placa": vehicle.placa,
            "modelo": vehicle.modelo,
            "marca": vehicle.marca,
            "etapa": stages.get(vehicle.etapa_atual, vehicle.etapa_atual),
            "etapa_id": vehicle.etapa_atual,
            "localizacao": vehicle.localizacao.nome if vehicle.localizacao else "A confirmar",
            "previsao_entrega": vehicle.previsao_entrega.isoformat() if vehicle.previsao_entrega else None,
            "responsavel": vehicle.responsavel.nome if vehicle.responsavel else None,
        })

    @app.get("/")
    def index():
        return send_from_directory(frontend_dir, "index.html")

    @app.get("/<path:filename>")
    def frontend_files(filename):
        if filename.startswith("api/"):
            return jsonify({"error": "Recurso não encontrado"}), 404
        target = frontend_dir / filename
        if target.is_file():
            return send_from_directory(frontend_dir, filename)
        return send_from_directory(frontend_dir, "index.html")

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"error": "Recurso não encontrado"}), 404

    @app.errorhandler(422)
    def jwt_error(error):
        return jsonify({"error": "Token inválido ou expirado"}), 422

    with app.app_context():
        db.create_all()
        initialize_data()

    return app


def initialize_data():
    from app.models import Usuario, Localizacao, Funcionario, Cliente, Veiculo

    default_users = [
        ("Carlos Andrade", "admin", "Administrador"),
        ("Ana Martins", "gerente", "Gerente"),
        ("Rafael Souza", "mecanico", "Mecânico"),
    ]
    for name, username, profile in default_users:
        email = f"{username}@mdb.local"
        user = Usuario.query.filter(db.func.lower(Usuario.email) == email).first()
        if not user:
            user = Usuario(nome=name, email=email, perfil=profile, ativo=True)
            db.session.add(user)
        if not user.check_password("mdb2026"):
            user.set_password("mdb2026")

    if not Localizacao.query.first():
        names = [
            ("Recepção", "Entrada e atendimento inicial"),
            ("Pátio", "Área externa de espera"),
            ("Box 01", "Baia de manutenção 01"),
            ("Box 02", "Baia de manutenção 02"),
            ("Box 03", "Baia de manutenção 03"),
            ("Área de diagnóstico", "Avaliação técnica"),
            ("Área de revisão", "Revisão final"),
            ("Veículos finalizados", "Veículos liberados"),
        ]
        db.session.add_all([Localizacao(nome=name, descricao=description) for name, description in names])

    if not Funcionario.query.first():
        db.session.add_all([
            Funcionario(nome="Carlos Andrade", cargo="Administrador", especialidade="Gestão", ativo=True),
            Funcionario(nome="Marcos Lima", cargo="Mecânico", especialidade="Motor e embreagem", ativo=True),
            Funcionario(nome="Rafael Souza", cargo="Mecânico", especialidade="Diagnóstico e suspensão", ativo=True),
            Funcionario(nome="Bruno Costa", cargo="Mecânico", especialidade="Elétrica e freios", ativo=True),
            Funcionario(nome="Ana Martins", cargo="Gerente", especialidade="Atendimento", ativo=True),
        ])

    if not Cliente.query.first():
        db.session.add_all([
            Cliente(nome="Carlos Mendes", telefone="(31) 98711-2001"),
            Cliente(nome="Fernanda Lima", telefone="(31) 99822-1144"),
            Cliente(nome="Paulo Rocha", telefone="(31) 99104-7788"),
        ])

    db.session.flush()

    if not Veiculo.query.first():
        from datetime import date, timedelta
        clientes = {cliente.nome: cliente for cliente in Cliente.query.all()}
        localizacoes = {localizacao.nome: localizacao for localizacao in Localizacao.query.all()}
        funcionarios = {funcionario.nome: funcionario for funcionario in Funcionario.query.all()}
        hoje = date.today()
        db.session.add_all([
            Veiculo(placa="OWX1A23", marca="Chevrolet", modelo="Onix", ano=2021, cliente=clientes["Carlos Mendes"], data_entrada=hoje-timedelta(days=4), previsao_entrega=hoje-timedelta(days=1), etapa_atual="aguardando_diagnostico", localizacao=localizacoes["Área de diagnóstico"], responsavel=funcionarios["Rafael Souza"], descricao_problema="Diagnóstico de ruído", observacoes="Ruído ao passar em lombadas."),
            Veiculo(placa="GXH4B89", marca="Hyundai", modelo="HB20", ano=2020, cliente=clientes["Fernanda Lima"], data_entrada=hoje-timedelta(days=6), previsao_entrega=hoje+timedelta(days=1), etapa_atual="em_manutencao", localizacao=localizacoes["Box 02"], responsavel=funcionarios["Marcos Lima"], descricao_problema="Troca de óleo e filtros", observacoes="Solicitada troca completa."),
            Veiculo(placa="HJF3C21", marca="Toyota", modelo="Corolla", ano=2019, cliente=clientes["Paulo Rocha"], data_entrada=hoje-timedelta(days=2), previsao_entrega=hoje+timedelta(days=2), etapa_atual="aguardando_revisao", localizacao=localizacoes["Área de revisão"], responsavel=funcionarios["Bruno Costa"], descricao_problema="Alinhamento e revisão de freios"),
        ])

    admin_email = os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")
    admin_name = os.getenv("ADMIN_NAME", "Administrador Magrão")
    if admin_email and admin_password:
        admin = Usuario.query.filter_by(email=admin_email.lower()).first()
        if not admin:
            admin = Usuario(nome=admin_name, email=admin_email.lower(), perfil="Administrador", ativo=True)
            admin.set_password(admin_password)
            db.session.add(admin)

    db.session.commit()
