# TaskFY — Desafio Técnico Bootcamp Web Front

Aplicação web para cadastro e gerenciamento de tarefas, desenvolvida como desafio técnico do Bootcamp Web Front.

## Tecnologias utilizadas

- **Front-end:** Angular
- **Back-end:** ASP.NET Core Web API (C#)
- **Banco de dados:** SQL Server
- **ORM:** Entity Framework Core
- **Comunicação:** API REST (JSON)

---

## Pré-requisitos

Antes de rodar o projeto, você precisa ter instalado na sua máquina:

- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- [.NET SDK 8.0](https://dotnet.microsoft.com/download/dotnet/8.0)
- [SQL Server Express LocalDB](https://learn.microsoft.com/pt-br/sql/database-engine/configure-windows/sql-server-express-localdb) — instalado junto com o Visual Studio ou separadamente
- [Angular CLI](https://angular.io/cli) — opcional, o projeto roda com `npm start`

---

## Como rodar o projeto

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/seu-repositorio.git
cd "Projeto desafio bootcamp"
```

### 2. Configure e rode o back-end

Entre na pasta do backend:

```bash
cd backend
```

Verifique a connection string no arquivo `appsettings.json`. Por padrão ele usa o SQL Server LocalDB:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=TaskDb;Trusted_Connection=True;TrustServerCertificate=True;"
}
```

> Se você usa SQL Server Express, troque `(localdb)\\MSSQLLocalDB` por `localhost\\SQLEXPRESS`.

Aplique as migrations para criar o banco e a tabela:

```bash
dotnet ef database update
```

Suba a API:

```bash
dotnet run
```

A API ficará disponível em `http://localhost:5000`. Você pode testar os endpoints no Swagger em `http://localhost:5000/swagger`.

### 3. Rode o front-end

Abra **outro terminal** e entre na pasta do frontend:

```bash
cd frontend
npm install
npm start
```

Acesse a aplicação em `http://localhost:4200`.

---

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/tarefas` | Lista todas as tarefas |
| GET | `/api/tarefas/{id}` | Busca uma tarefa por ID |
| POST | `/api/tarefas` | Cria uma nova tarefa |
| PUT | `/api/tarefas/{id}` | Atualiza uma tarefa |
| DELETE | `/api/tarefas/{id}` | Remove uma tarefa |

---

## Funcionalidades implementadas

- Listagem de tarefas com filtros por status e responsável
- Criação de novas tarefas via formulário
- Edição de tarefas existentes
- Exclusão de tarefas com confirmação
- Mudança rápida de status direto no card
- Três visões do painel: Lista, Kanban e Calendário
- Indicador de tarefas atrasadas
- Busca textual por título, descrição, responsável e anexos
- Feedback visual de erros e sucesso nas operações

---

## Estrutura do projeto

```
Projeto desafio bootcamp/
├── backend/
│   ├── Controllers/        # TarefasController (endpoints REST)
│   ├── Data/               # AppDbContext (EF Core)
│   ├── Migrations/         # Migrations do banco de dados
│   ├── Models/             # Entidade Tarefa
│   ├── Program.cs          # Configuração da aplicação
│   └── appsettings.json    # Connection string e configurações
└── frontend/
    └── src/
        └── app/
            ├── components/
            │   ├── tarefa-form/    # Formulário de criação/edição
            │   └── tarefa-lista/   # Painel principal com as visões
            ├── models/             # Interface Tarefa
            ├── services/           # TarefaService (HttpClient)
            └── app.component.*     # Componente raiz com login local
```

---

## Observações

- O login presente na aplicação é apenas local (front-end), criado para simular uma sessão. Não há autenticação real no back-end.
- Os dados são persistidos no SQL Server e mantidos entre sessões enquanto a instância do banco estiver ativa.
- A aplicação roda em modo de desenvolvimento. Para build de produção, execute `npm run build` no frontend."# taskfy-bootcamp" 
