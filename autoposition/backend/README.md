# Backend Magrão Car Service

Backend Flask + SQLAlchemy + SQLite para o sistema AutoPosition do Magrão Car Service.

## Estrutura

- `app/__init__.py`: fábrica da aplicação e inicialização do banco.
- `app/config.py`: configuração Flask, JWT, SQLite e CORS.
- `app/extensions.py`: SQLAlchemy, JWT e Flask-Migrate.
- `app/models/__init__.py`: usuários, clientes, veículos, serviços, histórico, localizações, funcionários e 5S.
- `app/routes/`: autenticação, veículos, Kanban, dashboard, localização, serviços, 5S e relatórios.
- `instance/autoposition.db`: banco SQLite criado automaticamente pelo SQLAlchemy.
- `tests/test_api.py`: testes dos fluxos principais.

## Instalação no Windows

```powershell
cd .\autoposition\backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Na raiz do workspace, o ambiente já pode ser utilizado pelo VS Code/Pylance.

## Configuração

Copie `.env.example` para `.env` e preencha valores reais:

```env
SECRET_KEY=gere-uma-chave-longa
JWT_SECRET_KEY=gere-outra-chave-longa
DATABASE_URL=sqlite:///autoposition.db
CORS_ORIGINS=http://localhost:4173,http://127.0.0.1:4173
ADMIN_NAME=Administrador Magrão
ADMIN_EMAIL=admin@mdb.com.br
ADMIN_PASSWORD=senha-forte-do-administrador
```

Não use o `.env` em produção no GitHub. Ele contém informações sensíveis e está excluído pelo `.gitignore`.

## Inicialização

Defina as variáveis no terminal ou arquivo de ambiente e execute:

```powershell
$env:ADMIN_EMAIL="admin@mdb.com.br"
$env:ADMIN_PASSWORD="uma-senha-forte"
python run.py
```

Execute o site completo pela porta única do Flask:

```powershell
python run.py
```

A página institucional, o painel administrativo e a API ficarão disponíveis em `http://localhost:4173`. O banco `instance/autoposition.db` será criado na primeira execução.

## Endpoints principais

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/register`
- `GET|POST /api/veiculos`
- `GET|PUT|DELETE /api/veiculos/<id>`
- `PATCH /api/veiculos/<id>/localizacao`
- `GET /api/kanban`
- `PATCH /api/kanban/veiculo/<id>/etapa`
- `GET|POST /api/servicos`
- `GET|PUT|DELETE /api/servicos/<id>`
- `GET|POST /api/localizacoes`
- `GET|POST /api/5s/checklists`
- `PUT|PATCH /api/5s/checklists/<id>`
- `GET /api/5s/indicadores`
- `GET /api/dashboard`
- `GET /api/relatorios/veiculos`
- `GET /api/relatorios/veiculos.csv`
- `GET /api/relatorios/veiculos.pdf`
- `GET /api/relatorios/servicos`
- `GET /api/relatorios/produtividade`
- `GET /api/relatorios/5s`

Todas as rotas administrativas, exceto login, exigem `Authorization: Bearer <token>`.

## Testes

```powershell
python -m pytest tests/test_api.py -v
```

## Integração frontend

O frontend usa `autoposition-api.js`. Configure a URL antes de carregar o painel em uma página hospedada:

```html
<script>
  window.AUTO_POSITION_API_URL = "https://api-dominio-da-oficina.com";
</script>
<script src="autoposition-api.js"></script>
```

Para GitHub Pages, o backend precisa estar publicado em HTTPS. Configure também o domínio público em `CORS_ORIGINS`.

## Migrations

Para futuras alterações, inicialize ou gere migrations:

```powershell
python -m flask --app run.py db init
python -m flask --app run.py db migrate -m "estrutura inicial"
python -m flask --app run.py db upgrade
```

Os dados SQLite persistem enquanto o arquivo `instance/autoposition.db` não for removido.
