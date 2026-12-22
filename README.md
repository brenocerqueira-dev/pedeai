# PedeAí

### *Você pede. A gente conecta.*

**Um marketplace reverso que aproxima quem procura de quem tem para oferecer.**

[![Angular 20](https://img.shields.io/badge/Angular-20-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![MySQL 8.4](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Vercel](https://img.shields.io/badge/Web-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/API-Render-46E3B7?logo=render&logoColor=black)](https://render.com/)

O PedeAí muda a ordem da busca: em vez de procurar entre milhares de anúncios, a pessoa publica o que precisa. Do outro lado, vendedores cadastram seus produtos. O matching aproxima pedidos e anúncios compatíveis por categoria, localização, condição, preço e texto — e transforma a descoberta em uma conversa direta.

## ✨ O que você encontra

- **Dois caminhos para negociar:** compradores publicam pedidos; vendedores publicam anúncios.
- **Matching nos dois sentidos:** pedidos podem encontrar anúncios e anúncios podem encontrar pedidos, com critérios de categoria, cidade/UF, condição, preço e relevância textual.
- **Negociação dentro da plataforma:** envie ofertas para pedidos ou propostas para anúncios; acompanhe o status e responda às recebidas.
- **Contato protegido:** os dados de contato são exibidos após o aceite da oferta ou proposta.
- **Descoberta local:** filtros por categoria, estado e cidade, com estados e municípios carregados do IBGE.
- **Uma experiência para o dia a dia:** área pessoal, notificações, uploads de imagens, validações de formulário e temas claro e escuro.

> A página inicial é pública. Feeds, detalhes e recursos de negociação usam autenticação.

## 🚀 Demo em produção

| Aplicação | Endereço |
|---|---|
| Front-end | [pedeai-web-two.vercel.app](https://pedeai-web-two.vercel.app) |
| Health check da API | [pedeai-api-1voj.onrender.com/health](https://pedeai-api-1voj.onrender.com/health) |

> A API usa o plano gratuito do Render. Após um período sem atividade, a primeira requisição pode levar cerca de **50 segundos** enquanto o servidor acorda.

## 🏗️ Arquitetura

```mermaid
flowchart LR
    U[Usuário] --> V[Vercel<br/>Angular 20]
    V --> R[Render<br/>.NET 10 / Docker]
    R --> A[Aiven<br/>MySQL 8.4]
    V -. localidades .-> I[API pública do IBGE]
```

O navegador consome a API ASP.NET Core e consulta o IBGE diretamente para obter estados e municípios. A API persiste os dados no MySQL e aplica migrations quando configurada para isso.

## 🧭 Fluxos e áreas

| Área | O que faz |
|---|---|
| `/` | Apresentação do PedeAí e acesso às principais ações |
| `/pedidos` | Feed de pedidos abertos e filtros |
| `/anuncios` | Feed de anúncios ativos e filtros |
| `/pedidos/novo` · `/anuncios/novo` | Publicação e edição de pedidos e anúncios |
| `/pedidos/:id` · `/anuncios/:id` | Detalhes e envio/gestão de ofertas ou propostas |
| `/minha-area` | Pedidos, anúncios, ofertas e propostas do usuário |
| `/notificacoes` | Alertas de compatibilidade e negociação |
| `/login` · `/cadastro` · `/configuracoes` | Acesso, criação de conta e perfil |

As rotas de negociação e gestão são protegidas por autenticação e verificações de autoria.

## 🔌 API em resumo

Prefixo: `/api`. A autenticação usa JWT Bearer.

| Recurso | Endpoints principais |
|---|---|
| Saúde | `GET /health` |
| Conta | `POST /api/Auth/register`, `POST /api/Auth/login` |
| Categorias | `GET /api/Categorias` |
| Pedidos | `GET /api/Pedidos`, `GET /api/Pedidos/meus`, `GET /api/Pedidos/{id}`, `POST` e `PUT /api/Pedidos`, `PATCH` e `DELETE /api/Pedidos/{id}` |
| Anúncios | `GET /api/Anuncios`, `GET /api/Anuncios/meus`, `GET /api/Anuncios/{id}`, `POST` e `PUT /api/Anuncios`, `PATCH` e `DELETE /api/Anuncios/{id}` |
| Ofertas | `POST /api/pedidos/{pedidoId}/ofertas`, `GET /api/pedidos/{pedidoId}/ofertas`, `GET /api/ofertas/minhas`, `PATCH /api/ofertas/{id}/aceitar` e `/recusar` |
| Propostas em anúncios | `POST` e `GET /api/anuncios/{anuncioId}/propostas`, `GET /api/propostas-anuncios/recebidas` e `/minhas`, `PATCH /api/propostas-anuncios/{id}/aceitar` e `/recusar` |
| Notificações | `GET /api/Notificacoes`, `PATCH /api/Notificacoes/{id}/lida` |
| Perfil e imagens | `GET` e `PUT /api/Usuarios/me`, `POST /api/Uploads` |

Os feeds aceitam filtros de categoria, estado, cidade e texto. O status das ofertas e propostas é acompanhado no próprio recurso; contatos liberados são retornados após o aceite.

## 🗂️ Estrutura do repositório

```text
.
├── PedeAi.Api/
│   ├── Controllers/       # Endpoints HTTP
│   ├── Data/               # DbContext e configuração do EF Core
│   ├── DTOs/               # Contratos de entrada e saída
│   ├── Migrations/         # Evolução do schema MySQL
│   ├── Models/             # Usuários, pedidos, anúncios e negociações
│   ├── Services/           # Matching, notificações e JWT
│   └── Dockerfile
├── PedeAi.Api.Tests/       # Testes automatizados .NET
├── pedeai-web/
│   ├── public/             # Marca, ícones e ilustrações
│   └── src/app/
│       ├── core/           # Guards, interceptor, diretivas e componentes
│       ├── models/         # Interfaces TypeScript
│       ├── pages/          # Telas Angular standalone
│       └── services/       # Integrações com API e IBGE
├── PedeAi.slnx
└── README.md
```

## 💻 Rodar localmente

### Pré-requisitos

- .NET 10 SDK
- Node.js e npm
- MySQL 8.x com um schema local criado

### 1. Configure a API

No PowerShell, defina as variáveis para a sessão local. **Os valores abaixo são fictícios**: substitua a conexão pelo seu MySQL local e use uma chave de desenvolvimento própria com pelo menos 32 caracteres. Não versione credenciais.

| Variável | Exemplo fictício |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Development` |
| `ConnectionStrings__DefaultConnection` | `Server=localhost;Port=3306;Database=pedeai_local;User=pedeai_dev;Password=exemplo-ficticio;` |
| `Jwt__Key` | `chave-local-ficticia-com-mais-de-32-caracteres` |
| `Jwt__Issuer` | `PedeAi.Api` |
| `Jwt__Audience` | `PedeAi.Web` |
| `AUTO_MIGRATE` | `true` para aplicar migrations ao iniciar |
| `PORT` | `8080` (padrão de produção; o perfil local usa `5066`) |
| `FRONTEND_URL` | `http://localhost:4200` |
| `Cors__AllowedOrigins__0` | `https://pedeai-web-two.vercel.app` (origem adicional) |

Exemplo de inicialização local:

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"
$env:ConnectionStrings__DefaultConnection = "Server=localhost;Port=3306;Database=pedeai_local;User=pedeai_dev;Password=exemplo-ficticio;"
$env:Jwt__Key = "chave-local-ficticia-com-mais-de-32-caracteres"
$env:Jwt__Issuer = "PedeAi.Api"
$env:Jwt__Audience = "PedeAi.Web"
$env:AUTO_MIGRATE = "true"
dotnet run --project PedeAi.Api --launch-profile http
```

O perfil local inicia em `http://localhost:5066`. O Swagger fica disponível em `/swagger` durante o desenvolvimento e o health check em `/health`. Também é possível guardar os mesmos valores em `PedeAi.Api/appsettings.Development.json`; esse arquivo é ignorado pelo Git.

### 2. Inicie o Angular

Em outro terminal:

```powershell
cd pedeai-web
npm install
npm start
```

Abra [http://localhost:4200](http://localhost:4200). O ambiente de desenvolvimento usa `http://localhost:5066/api`; o build de produção usa a URL da API publicada configurada em `src/environments/environment.prod.ts`.

## 🧪 Build e testes

Na raiz:

```powershell
dotnet build PedeAi.Api
dotnet test PedeAi.Api.Tests
```

Em `pedeai-web`:

```powershell
npm run build
npm run test:ci
```

`npm run test:ci` executa os testes Angular em navegador headless; no Windows, requer Microsoft Edge.

## ☁️ Deploy

- **API:** `PedeAi.Api/Dockerfile` usa build multi-stage em .NET 10. Configure a connection string MySQL, os valores `Jwt__*`, `FRONTEND_URL` e, se desejado, `AUTO_MIGRATE=true` no provedor de hospedagem.
- **Web:** configure `pedeai-web` como diretório do projeto na Vercel. O `vercel.json` encaminha rotas Angular para a SPA.
- **CORS:** em produção, `FRONTEND_URL` aceita uma ou mais origens separadas por vírgula; a seção `Cors:AllowedOrigins` também pode fornecer origens adicionais.

## 🖼️ Screenshots

<!-- Adicione capturas reais em docs/screenshots/desktop.png e docs/screenshots/mobile.png. -->
<!-- ![PedeAí em desktop](docs/screenshots/desktop.png) -->
<!-- ![PedeAí em mobile](docs/screenshots/mobile.png) -->

## 🛣️ Próximos passos possíveis

Ideias para evoluções futuras, ainda não apresentadas como funcionalidades disponíveis:

- automatizar testes de ponta a ponta em diferentes tamanhos de tela;
- adicionar paginação e ordenação nos feeds;
- integrar o envio real de e-mails aos alertas;
- acompanhar métricas de uso e desempenho da API;
- ampliar recursos de acessibilidade com testes automatizados.
