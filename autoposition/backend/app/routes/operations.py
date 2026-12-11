from datetime import datetime, date
from flask import Blueprint, request, jsonify, Response
from flask_jwt_extended import get_jwt_identity
from app.extensions import db
from app.models import Funcionario, Servico, Veiculo, HistoricoVeiculo
from app.routes.auth import protected

operations_bp = Blueprint("operations", __name__, url_prefix="/api")


def parse_datetime(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


def service_dict(service):
    return {
        "id": service.id,
        "veiculo_id": service.veiculo_id,
        "descricao": service.descricao,
        "diagnostico": service.diagnostico,
        "pecas_utilizadas": service.pecas_utilizadas,
        "materiais_utilizados": service.materiais_utilizados,
        "responsavel_id": service.responsavel_id,
        "responsavel": service.responsavel.nome if service.responsavel else None,
        "status": service.status,
        "data_inicio": service.data_inicio.isoformat() if service.data_inicio else None,
        "data_conclusao": service.data_conclusao.isoformat() if service.data_conclusao else None,
        "observacoes": service.observacoes,
    }


def employee_dict(item):
    return {"id": item.id, "nome": item.nome, "telefone": item.telefone, "cargo": item.cargo, "especialidade": item.especialidade, "ativo": item.ativo}


@operations_bp.get("/funcionarios")
@protected
def list_employees():
    items = Funcionario.query.order_by(Funcionario.nome).all()
    return jsonify([employee_dict(item) for item in items])


@operations_bp.post("/funcionarios")
@protected
def create_employee():
    data = request.get_json(silent=True) or {}
    nome = str(data.get("nome", "")).strip()
    cargo = str(data.get("cargo", "")).strip()
    if not nome or not cargo:
        return jsonify({"error": "Nome e cargo são obrigatórios"}), 400
    item = Funcionario(nome=nome, cargo=cargo, telefone=data.get("telefone"), especialidade=data.get("especialidade"), ativo=bool(data.get("ativo", True)))
    db.session.add(item)
    db.session.commit()
    return jsonify(employee_dict(item)), 201


@operations_bp.put("/funcionarios/<int:employee_id>")
@protected
def update_employee(employee_id):
    item = db.session.get(Funcionario, employee_id)
    if not item:
        return jsonify({"error": "Funcionário não encontrado"}), 404
    data = request.get_json(silent=True) or {}
    for field in ("nome", "telefone", "cargo", "especialidade"):
        if field in data:
            setattr(item, field, data[field])
    if "ativo" in data:
        item.ativo = bool(data["ativo"])
    db.session.commit()
    return jsonify(employee_dict(item))


@operations_bp.get("/servicos")
@protected
def list_services():
    page = request.args.get("page", 1, type=int)
    per_page = min(request.args.get("per_page", 50, type=int), 100)
    query = Servico.query
    if veiculo_id := request.args.get("veiculo_id", type=int):
        query = query.filter_by(veiculo_id=veiculo_id)
    if responsavel_id := request.args.get("responsavel_id", type=int):
        query = query.filter_by(responsavel_id=responsavel_id)
    if status := request.args.get("status"):
        query = query.filter_by(status=status)
    result = query.order_by(Servico.id.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"items": [service_dict(item) for item in result.items], "page": page, "pages": result.pages, "total": result.total})


@operations_bp.post("/servicos")
@protected
def create_service():
    data = request.get_json(silent=True) or {}
    veiculo_id = data.get("veiculo_id")
    descricao = str(data.get("descricao", "")).strip()
    if not veiculo_id or not descricao:
        return jsonify({"error": "veiculo_id e descricao são obrigatórios"}), 400
    vehicle = db.session.get(Veiculo, int(veiculo_id))
    if not vehicle or vehicle.arquivado:
        return jsonify({"error": "Veículo não encontrado"}), 404
    if data.get("responsavel_id"):
        if not db.session.get(Funcionario, int(data["responsavel_id"])):
            return jsonify({"error": "Responsável não encontrado"}), 404
    status = data.get("status", "pendente")
    if status not in {"pendente", "em_andamento", "concluido", "cancelado"}:
        return jsonify({"error": "Status inválido"}), 400
    service = Servico(
        veiculo_id=vehicle.id, descricao=descricao, diagnostico=data.get("diagnostico"),
        pecas_utilizadas=data.get("pecas_utilizadas"), materiais_utilizados=data.get("materiais_utilizados"),
        responsavel_id=data.get("responsavel_id"), status=status,
        data_inicio=parse_datetime(data.get("data_inicio")), data_conclusao=parse_datetime(data.get("data_conclusao")), observacoes=data.get("observacoes"),
    )
    db.session.add(service)
    db.session.flush()
    db.session.add(HistoricoVeiculo(veiculo_id=vehicle.id, usuario_id=int(get_jwt_identity()), tipo_evento="servico", descricao=f"Serviço registrado: {descricao}"))
    db.session.commit()
    return jsonify(service_dict(service)), 201


@operations_bp.get("/servicos/<int:service_id>")
@protected
def get_service(service_id):
    item = db.session.get(Servico, service_id)
    if not item:
        return jsonify({"error": "Serviço não encontrado"}), 404
    return jsonify(service_dict(item))


@operations_bp.put("/servicos/<int:service_id>")
@protected
def update_service(service_id):
    item = db.session.get(Servico, service_id)
    if not item:
        return jsonify({"error": "Serviço não encontrado"}), 404
    data = request.get_json(silent=True) or {}
    for field in ("descricao", "diagnostico", "pecas_utilizadas", "materiais_utilizados", "observacoes"):
        if field in data:
            setattr(item, field, data[field])
    if "responsavel_id" in data:
        item.responsavel_id = int(data["responsavel_id"]) if data["responsavel_id"] else None
    if "status" in data:
        if data["status"] not in {"pendente", "em_andamento", "concluido", "cancelado"}:
            return jsonify({"error": "Status inválido"}), 400
        item.status = data["status"]
    if "data_inicio" in data:
        item.data_inicio = parse_datetime(data["data_inicio"])
    if "data_conclusao" in data:
        item.data_conclusao = parse_datetime(data["data_conclusao"])
    db.session.add(HistoricoVeiculo(veiculo_id=item.veiculo_id, usuario_id=int(get_jwt_identity()), tipo_evento="servico", descricao=f"Serviço atualizado: {item.descricao}"))
    db.session.commit()
    return jsonify(service_dict(item))


@operations_bp.delete("/servicos/<int:service_id>")
@protected
def delete_service(service_id):
    item = db.session.get(Servico, service_id)
    if not item:
        return jsonify({"error": "Serviço não encontrado"}), 404
    db.session.delete(item)
    db.session.commit()
    return jsonify({"message": "Serviço excluído"})


@operations_bp.get("/historico/<int:vehicle_id>")
@protected
def vehicle_history(vehicle_id):
    vehicle = db.session.get(Veiculo, vehicle_id)
    if not vehicle:
        return jsonify({"error": "Veículo não encontrado"}), 404
    items = HistoricoVeiculo.query.filter_by(veiculo_id=vehicle_id).order_by(HistoricoVeiculo.data_evento.desc()).all()
    return jsonify([{"id": item.id, "tipo_evento": item.tipo_evento, "descricao": item.descricao, "etapa_anterior": item.etapa_anterior, "etapa_nova": item.etapa_nova, "localizacao_anterior": item.localizacao_anterior, "localizacao_nova": item.localizacao_nova, "usuario_id": item.usuario_id, "data_evento": item.data_evento.isoformat()} for item in items])


@operations_bp.get("/relatorios/veiculos")
@protected
def vehicle_report():
    return jsonify([{"id": v.id, "placa": v.placa, "marca": v.marca, "modelo": v.modelo, "etapa": v.etapa_atual, "previsao_entrega": v.previsao_entrega.isoformat() if v.previsao_entrega else None} for v in Veiculo.query.filter_by(arquivado=False).all()])


@operations_bp.get("/relatorios/servicos")
@protected
def service_report():
    items = Servico.query.all()
    return jsonify([service_dict(item) for item in items])


@operations_bp.get("/relatorios/produtividade")
@protected
def productivity_report():
    items = []
    for employee in Funcionario.query.filter_by(ativo=True).all():
        total = Servico.query.filter_by(responsavel_id=employee.id).count()
        concluded = Servico.query.filter_by(responsavel_id=employee.id, status="concluido").count()
        items.append({"funcionario": employee.nome, "total_servicos": total, "concluidos": concluded})
    return jsonify(items)


@operations_bp.get("/relatorios/veiculos.csv")
@protected
def vehicle_csv():
    import csv, io
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "placa", "marca", "modelo", "etapa", "previsao_entrega"])
    for vehicle in Veiculo.query.filter_by(arquivado=False).all():
        writer.writerow([vehicle.id, vehicle.placa, vehicle.marca, vehicle.modelo, vehicle.etapa_atual, vehicle.previsao_entrega.isoformat() if vehicle.previsao_entrega else ""])
    return Response(output.getvalue(), mimetype="text/csv", headers={"Content-Disposition": "attachment; filename=veiculos.csv"})


@operations_bp.get("/relatorios/veiculos.pdf")
@protected
def vehicle_pdf():
    from io import BytesIO
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    output = BytesIO()
    pdf = canvas.Canvas(output, pagesize=A4)
    pdf.setTitle("Relatório de veículos - AutoPosition")
    pdf.drawString(40, 800, "Magrão Car Service - Relatório de veículos")
    y = 770
    for vehicle in Veiculo.query.filter_by(arquivado=False).all():
        line = f"{vehicle.placa} | {vehicle.marca} {vehicle.modelo} | {vehicle.etapa_atual}"
        pdf.drawString(40, y, line[:110])
        y -= 18
        if y < 40:
            pdf.showPage()
            y = 800
    pdf.save()
    output.seek(0)
    return Response(output.getvalue(), mimetype="application/pdf", headers={"Content-Disposition": "attachment; filename=veiculos.pdf"})
