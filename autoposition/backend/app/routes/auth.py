from datetime import datetime
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.extensions import db
from app.models import Usuario

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def admin_required(fn):
    from functools import wraps
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user = Usuario.query.get(int(get_jwt_identity()))
        if not user or not user.ativo:
            return jsonify({"error": "Usuário inexistente ou inativo"}), 403
        if user.perfil != "Administrador":
            return jsonify({"error": "Acesso restrito ao administrador"}), 403
        return fn(*args, **kwargs)
    return wrapper


def protected(fn):
    from functools import wraps
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user = Usuario.query.get(int(get_jwt_identity()))
        if not user or not user.ativo:
            return jsonify({"error": "Usuário inexistente ou inativo"}), 403
        return fn(*args, **kwargs)
    return wrapper


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", data.get("username", ""))).strip().lower()
    password = str(data.get("senha", data.get("password", "")))
    if not email or not password:
        return jsonify({"error": "Email e senha são obrigatórios"}), 400
    user = Usuario.query.filter(db.func.lower(Usuario.email) == email).first()
    if not user and "@" not in email:
        user = Usuario.query.filter(db.func.lower(Usuario.nome).like(f"%{email}%")).first()
    if not user and "@" not in email:
        user = Usuario.query.filter(db.func.lower(Usuario.email) == f"{email}@mdb.local").first()
    if not user or not user.ativo or not user.check_password(password):
        return jsonify({"error": "Credenciais inválidas"}), 401
    user.ultimo_acesso = datetime.utcnow()
    db.session.commit()
    token = create_access_token(identity=str(user.id), additional_claims={
        "perfil": user.perfil,
        "server_instance": current_app.config["SERVER_INSTANCE_ID"],
    })
    return jsonify({
        "access_token": token,
        "usuario": user.to_dict(),
        "server_instance": current_app.config["SERVER_INSTANCE_ID"],
    }), 200


@auth_bp.get("/server-session")
def server_session():
    return jsonify({"server_instance": current_app.config["SERVER_INSTANCE_ID"]}), 200


@auth_bp.post("/logout")
@jwt_required()
def logout():
    return jsonify({"message": "Logout realizado. Remova o token no cliente."}), 200


@auth_bp.get("/me")
@jwt_required()
def me():
    user = db.session.get(Usuario, int(get_jwt_identity()))
    if not user:
        return jsonify({"error": "Usuário não encontrado"}), 404
    return jsonify(user.to_dict())


@auth_bp.post("/register")
@admin_required
def register():
    data = request.get_json(silent=True) or {}
    nome = str(data.get("nome", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    senha = str(data.get("senha", ""))
    perfil = str(data.get("perfil", "Mecânico"))
    if not nome or not email or len(senha) < 8:
        return jsonify({"error": "Nome, email e senha com pelo menos 8 caracteres são obrigatórios"}), 400
    if perfil not in {"Administrador", "Gerente", "Mecânico"}:
        return jsonify({"error": "Perfil inválido"}), 400
    if Usuario.query.filter_by(email=email).first():
        return jsonify({"error": "Email já cadastrado"}), 409
    user = Usuario(nome=nome, email=email, perfil=perfil, ativo=bool(data.get("ativo", True)))
    user.set_password(senha)
    db.session.add(user)
    db.session.commit()
    return jsonify(user.to_dict()), 201
