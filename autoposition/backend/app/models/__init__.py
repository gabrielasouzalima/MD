from datetime import datetime, date
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import db


class Usuario(db.Model):
    __tablename__ = "usuarios"
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    senha_hash = db.Column(db.String(255), nullable=False)
    perfil = db.Column(db.String(20), nullable=False, default="Mecânico")
    ativo = db.Column(db.Boolean, nullable=False, default=True)
    data_criacao = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    ultimo_acesso = db.Column(db.DateTime)

    def set_password(self, password):
        self.senha_hash = generate_password_hash(password)

    def check_password(self, password):
        if not self.senha_hash:
            return False
        return check_password_hash(self.senha_hash, password)

    def to_dict(self):
        return {"id": self.id, "nome": self.nome, "email": self.email, "perfil": self.perfil, "ativo": self.ativo, "ultimo_acesso": self.ultimo_acesso.isoformat() if self.ultimo_acesso else None}


class Cliente(db.Model):
    __tablename__ = "clientes"
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False, index=True)
    telefone = db.Column(db.String(30))
    email = db.Column(db.String(180), index=True)
    observacoes = db.Column(db.Text)
    data_cadastro = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    veiculos = db.relationship("Veiculo", back_populates="cliente")


class Funcionario(db.Model):
    __tablename__ = "funcionarios"
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False, index=True)
    telefone = db.Column(db.String(30))
    cargo = db.Column(db.String(80), nullable=False)
    especialidade = db.Column(db.String(120))
    ativo = db.Column(db.Boolean, nullable=False, default=True)


class Localizacao(db.Model):
    __tablename__ = "localizacoes"
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(80), unique=True, nullable=False, index=True)
    descricao = db.Column(db.String(255))
    ativo = db.Column(db.Boolean, nullable=False, default=True)


class Veiculo(db.Model):
    __tablename__ = "veiculos"
    id = db.Column(db.Integer, primary_key=True)
    placa = db.Column(db.String(12), unique=True, nullable=False, index=True)
    marca = db.Column(db.String(80), nullable=False)
    modelo = db.Column(db.String(80), nullable=False, index=True)
    ano = db.Column(db.Integer)
    cliente_id = db.Column(db.Integer, db.ForeignKey("clientes.id"), nullable=False, index=True)
    data_entrada = db.Column(db.Date, nullable=False)
    previsao_entrega = db.Column(db.Date)
    etapa_atual = db.Column(db.String(30), nullable=False, default="entrada", index=True)
    localizacao_id = db.Column(db.Integer, db.ForeignKey("localizacoes.id"), index=True)
    responsavel_id = db.Column(db.Integer, db.ForeignKey("funcionarios.id"), index=True)
    descricao_problema = db.Column(db.Text)
    observacoes = db.Column(db.Text)
    arquivado = db.Column(db.Boolean, nullable=False, default=False)
    data_criacao = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    data_atualizacao = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    cliente = db.relationship("Cliente", back_populates="veiculos")
    localizacao = db.relationship("Localizacao")
    responsavel = db.relationship("Funcionario")
    servicos = db.relationship("Servico", back_populates="veiculo", cascade="all")
    historico = db.relationship("HistoricoVeiculo", back_populates="veiculo", cascade="all")


class Servico(db.Model):
    __tablename__ = "servicos"
    id = db.Column(db.Integer, primary_key=True)
    veiculo_id = db.Column(db.Integer, db.ForeignKey("veiculos.id"), nullable=False, index=True)
    descricao = db.Column(db.String(255), nullable=False)
    diagnostico = db.Column(db.Text)
    pecas_utilizadas = db.Column(db.Text)
    materiais_utilizados = db.Column(db.Text)
    responsavel_id = db.Column(db.Integer, db.ForeignKey("funcionarios.id"), index=True)
    status = db.Column(db.String(30), nullable=False, default="pendente", index=True)
    data_inicio = db.Column(db.DateTime)
    data_conclusao = db.Column(db.DateTime)
    observacoes = db.Column(db.Text)

    veiculo = db.relationship("Veiculo", back_populates="servicos")
    responsavel = db.relationship("Funcionario")


class HistoricoVeiculo(db.Model):
    __tablename__ = "historico_veiculos"
    id = db.Column(db.Integer, primary_key=True)
    veiculo_id = db.Column(db.Integer, db.ForeignKey("veiculos.id"), nullable=False, index=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), index=True)
    tipo_evento = db.Column(db.String(50), nullable=False, index=True)
    descricao = db.Column(db.Text, nullable=False)
    etapa_anterior = db.Column(db.String(30))
    etapa_nova = db.Column(db.String(30))
    localizacao_anterior = db.Column(db.String(80))
    localizacao_nova = db.Column(db.String(80))
    data_evento = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, index=True)

    veiculo = db.relationship("Veiculo", back_populates="historico")
    usuario = db.relationship("Usuario")


class SolicitacaoAtendimento(db.Model):
    __tablename__ = "solicitacoes_atendimento"
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    telefone = db.Column(db.String(30), nullable=False)
    placa = db.Column(db.String(12))
    modelo = db.Column(db.String(80), nullable=False)
    servico = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), nullable=False, default="pendente", index=True)
    observacoes = db.Column(db.Text)
    data_solicitacao = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, index=True)


class Checklist5S(db.Model):
    __tablename__ = "checklist_5s"
    id = db.Column(db.Integer, primary_key=True)
    categoria = db.Column(db.String(20), nullable=False, index=True)
    descricao = db.Column(db.String(255), nullable=False)
    responsavel_id = db.Column(db.Integer, db.ForeignKey("funcionarios.id"), index=True)
    data_referencia = db.Column(db.Date, nullable=False, default=date.today)
    concluido = db.Column(db.Boolean, nullable=False, default=False, index=True)
    data_conclusao = db.Column(db.DateTime)
    observacoes = db.Column(db.Text)

    responsavel = db.relationship("Funcionario")
