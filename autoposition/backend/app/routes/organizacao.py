from datetime import date, datetime
from flask import Blueprint, request, jsonify, Response
from app.extensions import db
from app.models import Checklist5S, Funcionario, Veiculo, Servico
from app.routes.auth import protected

organizacao_bp = Blueprint("organizacao", __name__, url_prefix="/api")
CATEGORIES = {"Seiri", "Seiton", "Seiso", "Seiketsu", "Shitsuke"}


def checklist_dict(item):
    return {
        "id": item.id,
        "categoria": item.categoria,
        "descricao": item.descricao,
        "responsavel_id": item.responsavel_id,
        "responsavel": item.responsavel.nome if item.responsavel else None,
        "data_referencia": item.data_referencia.isoformat(),
        "concluido": item.concluido,
        "data_conclusao": item.data_conclusao.isoformat() if item.data_conclusao else None,
        "observacoes": item.observacoes,
    }


@organizacao_bp.get("/5s/checklists")
@protected
def list_checklists():
    query = Checklist5S.query
    if categoria := request.args.get("categoria"):
        query = query.filter_by(categoria=categoria)
    if request.args.get("pendentes") in {"true", "1", "sim"}:
        query = query.filter_by(concluido=False)
    items = query.order_by(Checklist5S.data_referencia.desc(), Checklist5S.id.desc()).all()
    return jsonify([checklist_dict(item) for item in items])


@organizacao_bp.post("/5s/checklists")
@protected
def create_checklist():
    data = request.get_json(silent=True) or {}
    categoria = str(data.get("categoria", "")).strip()
    descricao = str(data.get("descricao", "")).strip()
    if categoria not in CATEGORIES:
        return jsonify({"error": "Categoria 5S inválida", "categorias": sorted(CATEGORIES)}), 400
    if not descricao:
        return jsonify({"error": "Descrição é obrigatória"}), 400
    responsavel_id = data.get("responsavel_id")
    if responsavel_id and not db.session.get(Funcionario, int(responsavel_id)):
        return jsonify({"error": "Responsável não encontrado"}), 404
    try:
        reference = date.fromisoformat(str(data.get("data_referencia", date.today().isoformat()))[:10])
    except ValueError:
        return jsonify({"error": "data_referencia inválida"}), 400
    item = Checklist5S(categoria=categoria, descricao=descricao, responsavel_id=responsavel_id, data_referencia=reference, concluido=bool(data.get("concluido", False)), observacoes=data.get("observacoes"))
    if item.concluido:
        item.data_conclusao = datetime.utcnow()
    db.session.add(item)
    db.session.commit()
    return jsonify(checklist_dict(item)), 201


@organizacao_bp.put("/5s/checklists/<int:item_id>")
@protected
def update_checklist(item_id):
    item = db.session.get(Checklist5S, item_id)
    if not item:
        return jsonify({"error": "Atividade não encontrada"}), 404
    data = request.get_json(silent=True) or {}
    if "categoria" in data:
        if data["categoria"] not in CATEGORIES:
            return jsonify({"error": "Categoria 5S inválida"}), 400
        item.categoria = data["categoria"]
    for field in ("descricao", "responsavel_id", "observacoes"):
        if field in data:
            setattr(item, field, data[field])
    db.session.commit()
    return jsonify(checklist_dict(item))


@organizacao_bp.patch("/5s/checklists/<int:item_id>/concluir")
@protected
def complete_checklist(item_id):
    item = db.session.get(Checklist5S, item_id)
    if not item:
        return jsonify({"error": "Atividade não encontrada"}), 404
    data = request.get_json(silent=True) or {}
    item.concluido = bool(data.get("concluido", True))
    item.data_conclusao = datetime.utcnow() if item.concluido else None
    item.observacoes = data.get("observacoes", item.observacoes)
    db.session.commit()
    return jsonify(checklist_dict(item))


@organizacao_bp.get("/5s/indicadores")
@protected
def five_indicators():
    categories = {}
    total = Checklist5S.query.count()
    complete = Checklist5S.query.filter_by(concluido=True).count()
    for category in sorted(CATEGORIES):
        category_total = Checklist5S.query.filter_by(categoria=category).count()
        category_done = Checklist5S.query.filter_by(categoria=category, concluido=True).count()
        categories[category] = {"total": category_total, "concluido": category_done, "percentual": round(category_done / category_total * 100, 1) if category_total else 0}
    return jsonify({"total": total, "concluido": complete, "percentual": round(complete / total * 100, 1) if total else 0, "por_categoria": categories})


@organizacao_bp.get("/relatorios/5s")
@protected
def five_report():
    items = Checklist5S.query.order_by(Checklist5S.data_referencia.desc()).all()
    return jsonify([checklist_dict(item) for item in items])


@organizacao_bp.get("/relatorios/5s.csv")
@protected
def five_csv():
    import csv, io
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "categoria", "descricao", "responsavel", "data_referencia", "concluido", "observacoes"])
    for item in Checklist5S.query.all():
        writer.writerow([item.id, item.categoria, item.descricao, item.responsavel.nome if item.responsavel else "", item.data_referencia.isoformat(), "Sim" if item.concluido else "Não", item.observacoes or ""])
    return Response(output.getvalue(), mimetype="text/csv", headers={"Content-Disposition": "attachment; filename=relatorio_5s.csv"})
