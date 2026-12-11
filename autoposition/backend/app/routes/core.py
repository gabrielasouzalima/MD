from datetime import date, datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import or_, func
from app.extensions import db
from app.models import Cliente, Funcionario, HistoricoVeiculo, Localizacao, Usuario, Veiculo
from app.routes.auth import protected

core_bp = Blueprint("core", __name__, url_prefix="/api")

STAGES = {"entrada", "aguardando_diagnostico", "em_manutencao", "aguardando_revisao", "finalizado"}
REQUEST_STATUSES = {"pendente", "em_atendimento", "concluido", "cancelado"}


def parse_date(value, field):
    if not value:
        return None
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        raise ValueError(f"{field} deve estar no formato YYYY-MM-DD")


def vehicle_dict(v):
    return {
        "id": v.id,
        "placa": v.placa,
        "marca": v.marca,
        "modelo": v.modelo,
        "ano": v.ano,
        "cliente": {"id": v.cliente.id, "nome": v.cliente.nome, "telefone": v.cliente.telefone} if v.cliente else None,
        "cliente_id": v.cliente_id,
        "data_entrada": v.data_entrada.isoformat() if v.data_entrada else None,
        "previsao_entrega": v.previsao_entrega.isoformat() if v.previsao_entrega else None,
        "etapa_atual": v.etapa_atual,
        "localizacao": v.localizacao.nome if v.localizacao else None,
        "localizacao_id": v.localizacao_id,
        "responsavel": v.responsavel.nome if v.responsavel else None,
        "responsavel_id": v.responsavel_id,
        "descricao_problema": v.descricao_problema,
        "observacoes": v.observacoes,
        "arquivado": v.arquivado,
        "atrasado": bool(v.previsao_entrega and v.previsao_entrega < date.today() and v.etapa_atual != "finalizado"),
    }


@core_bp.get("/public/veiculo/<string:placa>")
def public_vehicle(placa):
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


def add_history(v, user_id, tipo, descricao, etapa_anterior=None, etapa_nova=None, loc_anterior=None, loc_nova=None):
    db.session.add(HistoricoVeiculo(
        veiculo=v, usuario_id=user_id, tipo_evento=tipo, descricao=descricao,
        etapa_anterior=etapa_anterior, etapa_nova=etapa_nova,
        localizacao_anterior=loc_anterior, localizacao_nova=loc_nova,
    ))


@core_bp.get("/solicitacoes")
@protected
def list_requests():
    from app.models import SolicitacaoAtendimento
    status = request.args.get("status")
    query = SolicitacaoAtendimento.query
    if status:
        query = query.filter_by(status=status)
    items = query.order_by(SolicitacaoAtendimento.data_solicitacao.desc()).all()
    return jsonify([{
        "id": item.id,
        "nome": item.nome,
        "telefone": item.telefone,
        "placa": item.placa,
        "modelo": item.modelo,
        "servico": item.servico,
        "status": item.status,
        "observacoes": item.observacoes,
        "data_solicitacao": item.data_solicitacao.isoformat(),
    } for item in items])


@core_bp.patch("/solicitacoes/<int:request_id>")
@protected
def update_request(request_id):
    from app.models import SolicitacaoAtendimento
    item = db.session.get(SolicitacaoAtendimento, request_id)
    if not item:
        return jsonify({"error": "Solicitação não encontrada"}), 404
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status:
        if status not in REQUEST_STATUSES:
            return jsonify({"error": "Status inválido"}), 400
        item.status = status
    if "observacoes" in data:
        item.observacoes = str(data["observacoes"]).strip()
    db.session.commit()
    return jsonify({"id": item.id, "status": item.status, "observacoes": item.observacoes})


@core_bp.get("/clientes")
@protected
def list_clients():
    page = request.args.get("page", 1, type=int)
    per_page = min(request.args.get("per_page", 20, type=int), 100)
    query = Cliente.query
    search = request.args.get("search", "").strip()
    if search:
        query = query.filter(or_(Cliente.nome.ilike(f"%{search}%"), Cliente.telefone.ilike(f"%{search}%")))
    result = query.order_by(Cliente.nome).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"items": [{"id": c.id, "nome": c.nome, "telefone": c.telefone, "email": c.email, "observacoes": c.observacoes} for c in result.items], "page": page, "pages": result.pages, "total": result.total})


@core_bp.post("/clientes")
@protected
def create_client():
    data = request.get_json(silent=True) or {}
    nome = str(data.get("nome", "")).strip()
    if not nome:
        return jsonify({"error": "Nome do cliente é obrigatório"}), 400
    cliente = Cliente(nome=nome, telefone=str(data.get("telefone", "")).strip(), email=str(data.get("email", "")).strip(), observacoes=data.get("observacoes"))
    db.session.add(cliente)
    db.session.commit()
    return jsonify({"id": cliente.id, "nome": cliente.nome, "telefone": cliente.telefone, "email": cliente.email}), 201


@core_bp.get("/veiculos")
@protected
def list_vehicles():
    page = request.args.get("page", 1, type=int)
    per_page = min(request.args.get("per_page", 50, type=int), 100)
    query = Veiculo.query.filter_by(arquivado=False)

    if placa := request.args.get("placa"):
        query = query.filter(Veiculo.placa.ilike(f"%{placa.strip()}%"))
    if modelo := request.args.get("modelo"):
        query = query.filter(Veiculo.modelo.ilike(f"%{modelo.strip()}%"))
    if cliente_id := request.args.get("cliente_id", type=int):
        query = query.filter(Veiculo.cliente_id == cliente_id)
    if responsavel_id := request.args.get("responsavel_id", type=int):
        query = query.filter(Veiculo.responsavel_id == responsavel_id)
    if etapa := request.args.get("etapa"):
        query = query.filter(Veiculo.etapa_atual == etapa)
    if request.args.get("atrasados") in {"true", "1", "sim"}:
        query = query.filter(Veiculo.previsao_entrega < date.today(), Veiculo.etapa_atual != "finalizado")

    result = query.order_by(Veiculo.data_entrada.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"items": [vehicle_dict(v) for v in result.items], "page": page, "pages": result.pages, "total": result.total})


@core_bp.post("/veiculos")
@protected
def create_vehicle():
    data = request.get_json(silent=True) or {}
    required = ("placa", "marca", "modelo", "cliente_id", "data_entrada")
    missing = [field for field in required if not data.get(field)]
    if missing:
        return jsonify({"error": "Campos obrigatórios: " + ", ".join(missing)}), 400
    placa = str(data["placa"]).strip().upper().replace(" ", "")
    if Veiculo.query.filter(db.func.upper(Veiculo.placa) == placa).first():
        return jsonify({"error": "Placa já cadastrada"}), 409
    if not db.session.get(Cliente, int(data["cliente_id"])):
        return jsonify({"error": "Cliente não encontrado"}), 404
    try:
        entrada = parse_date(data["data_entrada"], "data_entrada")
        entrega = parse_date(data.get("previsao_entrega"), "previsao_entrega")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    if not entrada:
        return jsonify({"error": "Data de entrada é obrigatória"}), 400
    etapa = data.get("etapa_atual", "entrada")
    if etapa not in STAGES:
        return jsonify({"error": "Etapa inválida"}), 400

    vehicle = Veiculo(
        placa=placa, marca=str(data["marca"]).strip(), modelo=str(data["modelo"]).strip(),
        ano=int(data["ano"]) if data.get("ano") else None,
        cliente_id=int(data["cliente_id"]), data_entrada=entrada, previsao_entrega=entrega,
        etapa_atual=etapa, localizacao_id=data.get("localizacao_id"), responsavel_id=data.get("responsavel_id"),
        descricao_problema=data.get("descricao_problema"), observacoes=data.get("observacoes"),
    )
    db.session.add(vehicle)
    db.session.flush()
    add_history(vehicle, int(get_jwt_identity()), "entrada", "Veículo recebido na oficina", etapa_nova=etapa)
    db.session.commit()
    return jsonify(vehicle_dict(vehicle)), 201


@core_bp.get("/veiculos/<int:vehicle_id>")
@protected
def get_vehicle(vehicle_id):
    vehicle = db.session.get(Veiculo, vehicle_id)
    if not vehicle or vehicle.arquivado:
        return jsonify({"error": "Veículo não encontrado"}), 404
    result = vehicle_dict(vehicle)
    result["historico"] = [{"id": h.id, "tipo_evento": h.tipo_evento, "descricao": h.descricao, "etapa_anterior": h.etapa_anterior, "etapa_nova": h.etapa_nova, "localizacao_anterior": h.localizacao_anterior, "localizacao_nova": h.localizacao_nova, "data_evento": h.data_evento.isoformat()} for h in sorted(vehicle.historico, key=lambda item: item.data_evento, reverse=True)]
    return jsonify(result)


@core_bp.put("/veiculos/<int:vehicle_id>")
@protected
def update_vehicle(vehicle_id):
    vehicle = db.session.get(Veiculo, vehicle_id)
    if not vehicle or vehicle.arquivado:
        return jsonify({"error": "Veículo não encontrado"}), 404
    data = request.get_json(silent=True) or {}
    for field in ("marca", "modelo", "descricao_problema", "observacoes"):
        if field in data:
            setattr(vehicle, field, str(data[field]).strip())
    if "placa" in data:
        vehicle.placa = str(data["placa"]).strip().upper().replace(" ", "")
    if "data_entrada" in data:
        vehicle.data_entrada = parse_date(data["data_entrada"], "data_entrada")
    if "etapa_atual" in data:
        if data["etapa_atual"] not in STAGES:
            return jsonify({"error": "Etapa inválida"}), 400
        vehicle.etapa_atual = data["etapa_atual"]
    if "ano" in data:
        vehicle.ano = int(data["ano"]) if data["ano"] else None
    if "cliente_id" in data:
        vehicle.cliente_id = int(data["cliente_id"])
    if "responsavel_id" in data:
        vehicle.responsavel_id = int(data["responsavel_id"]) if data["responsavel_id"] else None
    if "localizacao_id" in data:
        loc_old = vehicle.localizacao.nome if vehicle.localizacao else None
        vehicle.localizacao_id = int(data["localizacao_id"]) if data["localizacao_id"] else None
        loc_new = db.session.get(Localizacao, vehicle.localizacao_id).nome if vehicle.localizacao_id else None
        if loc_old != loc_new:
            add_history(vehicle, int(get_jwt_identity()), "localizacao", f"{loc_old or 'Sem localização'} → {loc_new or 'Sem localização'}", loc_anterior=loc_old, loc_nova=loc_new)
    if "previsao_entrega" in data:
        vehicle.previsao_entrega = parse_date(data["previsao_entrega"], "previsao_entrega")
    vehicle.data_atualizacao = datetime.utcnow()
    db.session.commit()
    return jsonify(vehicle_dict(vehicle))


@core_bp.delete("/veiculos/<int:vehicle_id>")
@protected
def archive_vehicle(vehicle_id):
    vehicle = db.session.get(Veiculo, vehicle_id)
    if not vehicle:
        return jsonify({"error": "Veículo não encontrado"}), 404
    if vehicle.historico or vehicle.servicos:
        vehicle.arquivado = True
        add_history(vehicle, int(get_jwt_identity()), "arquivamento", "Veículo arquivado sem exclusão física")
        message = "Veículo arquivado"
    else:
        db.session.delete(vehicle)
        message = "Veículo excluído"
    db.session.commit()
    return jsonify({"message": message})


@core_bp.get("/kanban")
@protected
def kanban():
    vehicles = Veiculo.query.filter_by(arquivado=False).all()
    grouped = {stage: [] for stage in ["entrada", "aguardando_diagnostico", "em_manutencao", "aguardando_revisao", "finalizado"]}
    for vehicle in vehicles:
        grouped.setdefault(vehicle.etapa_atual, []).append(vehicle_dict(vehicle))
    return jsonify(grouped)


@core_bp.patch("/kanban/veiculo/<int:vehicle_id>/etapa")
@protected
def change_stage(vehicle_id):
    data = request.get_json(silent=True) or {}
    stage = data.get("etapa")
    if stage not in STAGES:
        return jsonify({"error": "Etapa inválida", "etapas_permitidas": sorted(STAGES)}), 400
    vehicle = db.session.get(Veiculo, vehicle_id)
    if not vehicle or vehicle.arquivado:
        return jsonify({"error": "Veículo não encontrado"}), 404
    if vehicle.etapa_atual == stage:
        return jsonify(vehicle_dict(vehicle))
    old = vehicle.etapa_atual
    vehicle.etapa_atual = stage
    vehicle.data_atualizacao = datetime.utcnow()
    if stage == "finalizado":
        loc = Localizacao.query.filter_by(nome="Veículos finalizados").first()
        if loc:
            loc_old = vehicle.localizacao.nome if vehicle.localizacao else None
            vehicle.localizacao_id = loc.id
            add_history(vehicle, int(get_jwt_identity()), "localizacao", f"{loc_old or 'Sem localização'} → Veículos finalizados", loc_anterior=loc_old, loc_nova="Veículos finalizados")
    add_history(vehicle, int(get_jwt_identity()), "mudanca_etapa", f"{old} → {stage}", etapa_anterior=old, etapa_nova=stage)
    db.session.commit()
    return jsonify(vehicle_dict(vehicle))


@core_bp.get("/dashboard")
@protected
def dashboard():
    active = Veiculo.query.filter_by(arquivado=False)
    total = active.count()
    stages = {stage: active.filter(Veiculo.etapa_atual == stage).count() for stage in STAGES}
    atrasados = active.filter(Veiculo.previsao_entrega < date.today(), Veiculo.etapa_atual != "finalizado").count()
    finalized = stages["finalizado"]
    from app.models import Servico, Checklist5S
    in_progress = Servico.query.filter(Servico.status.in_(["pendente", "em_andamento"])).count()
    done_services = Servico.query.filter_by(status="concluido").count()
    checklist = Checklist5S.query.count()
    checklist_done = Checklist5S.query.filter_by(concluido=True).count()
    by_category = {}
    for category in ["Seiri", "Seiton", "Seiso", "Seiketsu", "Shitsuke"]:
        category_total = Checklist5S.query.filter_by(categoria=category).count()
        category_done = Checklist5S.query.filter_by(categoria=category, concluido=True).count()
        by_category[category] = {"total": category_total, "concluido": category_done, "percentual": round(category_done / category_total * 100, 1) if category_total else 0}
    return jsonify({
        "total_veiculos": total,
        "veiculos_por_etapa": stages,
        "veiculos_atrasados": atrasados,
        "veiculos_finalizados": finalized,
        "servicos_em_andamento": in_progress,
        "servicos_concluidos": done_services,
        "checklist_5s": {"total": checklist, "concluido": checklist_done, "percentual": round(checklist_done / checklist * 100, 1) if checklist else 0, "por_categoria": by_category},
    })


@core_bp.get("/localizacoes")
@protected
def list_locations():
    items = Localizacao.query.filter_by(ativo=True).order_by(Localizacao.nome).all()
    return jsonify([{"id": item.id, "nome": item.nome, "descricao": item.descricao, "ativo": item.ativo} for item in items])


@core_bp.post("/localizacoes")
@protected
def create_location():
    data = request.get_json(silent=True) or {}
    nome = str(data.get("nome", "")).strip()
    if not nome:
        return jsonify({"error": "Nome da localização é obrigatório"}), 400
    if Localizacao.query.filter(db.func.lower(Localizacao.nome) == nome.lower()).first():
        return jsonify({"error": "Localização já cadastrada"}), 409
    loc = Localizacao(nome=nome, descricao=data.get("descricao"), ativo=bool(data.get("ativo", True)))
    db.session.add(loc)
    db.session.commit()
    return jsonify({"id": loc.id, "nome": loc.nome, "descricao": loc.descricao, "ativo": loc.ativo}), 201


@core_bp.patch("/veiculos/<int:vehicle_id>/localizacao")
@protected
def change_location(vehicle_id):
    vehicle = db.session.get(Veiculo, vehicle_id)
    if not vehicle or vehicle.arquivado:
        return jsonify({"error": "Veículo não encontrado"}), 404
    data = request.get_json(silent=True) or {}
    loc = db.session.get(Localizacao, int(data.get("localizacao_id", 0)))
    if not loc or not loc.ativo:
        return jsonify({"error": "Localização inválida"}), 400
    old = vehicle.localizacao.nome if vehicle.localizacao else None
    if old != loc.nome:
        vehicle.localizacao_id = loc.id
        vehicle.data_atualizacao = datetime.utcnow()
        add_history(vehicle, int(get_jwt_identity()), "localizacao", f"{old or 'Sem localização'} → {loc.nome}", loc_anterior=old, loc_nova=loc.nome)
        db.session.commit()
    return jsonify(vehicle_dict(vehicle))
