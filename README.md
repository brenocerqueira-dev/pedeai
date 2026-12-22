# PedeAí

O PedeAí é um marketplace reverso: compradores publicam o que procuram e vendedores anunciam o que oferecem. O motor de matching compara os dois lados e gera notificações para aproximar pessoas com interesses compatíveis.

## Stack

- **API:** ASP.NET Core 10, Entity Framework Core e MySQL
- **Web:** Angular 20, componentes standalone e TypeScript, sem SSR
- **Localidades:** API pública de estados e municípios do IBGE
- **Deploy:** Docker para a API e Vercel para o front-end

## Funcionalidades

- Cadastro, login e autenticação JWT.
- Feed de pedidos e anúncios com filtros.
- Criação, edição e gestão de pedidos e anúncios.
- Matching bidirecional e notificações.
- Envio e gestão de ofertas e propostas, com liberação de contatos após aceite.
- Upload de imagens, área pessoal, tema claro/escuro e feedback por toasts.
- Formulários com validações e localidades carregadas do IBGE.

## Estrutura

```text
PedeAi.Api/          API, migrations, Dockerfile e configuração ASP.NET Core
PedeAi.Api.Tests/    Testes automatizados do back-end
pedeai-web/          Aplicação Angular e configuração da Vercel
PedeAi.slnx          Solução .NET
```

## Executar localmente

### Pré-requisitos

- .NET 10 SDK
- Node.js e npm compatíveis com Angular 20
- MySQL em execução
- Microsoft Edge para `npm run test:ci` no Windows

### API

A configuração local fica em `PedeAi.Api/appsettings.Development.json` e não é versionada. Configure nela `ConnectionStrings:DefaultConnection` e os valores `Jwt:Key`, `Jwt:Issuer` e `Jwt:Audience`. A chave JWT deve ter pelo menos 32 caracteres. Os valores versionáveis em `appsettings.json` são apenas placeholders seguros.

Com o MySQL configurado, inicie a API na porta local 5066:

```powershell
dotnet run --project PedeAi.Api --launch-profile http
```

A documentação Swagger fica disponível em `http://localhost:5066/swagger` no ambiente Development e o health check público em `http://localhost:5066/health`.

### Front-end

Na pasta `pedeai-web`:

```powershell
npm install
npm start
```

Abra `http://localhost:4200`. O ambiente local aponta para `http://localhost:5066/api`; a origem local já é permitida pelo CORS em Development.

## Build e testes

Na raiz:

```powershell
dotnet build PedeAi.Api
dotnet test PedeAi.Api.Tests
```

Na pasta `pedeai-web`:

```powershell
npm run build
npm run test:ci
```

## Deploy da API com Docker

O contexto de build deve ser a pasta `PedeAi.Api`:

```powershell
docker build -t pedeai-api -f PedeAi.Api\Dockerfile PedeAi.Api
docker run -p 8080:8080 `
  -e ConnectionStrings__DefaultConnection="SUA_CONNECTION_STRING" `
  -e Jwt__Key="SUA_CHAVE_SEGURA_COM_PELO_MENOS_32_CARACTERES" `
  -e Jwt__Issuer="PedeAi" `
  -e Jwt__Audience="PedeAi" `
  -e FRONTEND_URL="https://seu-site.vercel.app" `
  pedeai-api
```

O container escuta em `PORT` (padrão `8080`). Em plataformas que gerenciam a porta, configure a variável `PORT` conforme necessário. Para aplicar migrations automaticamente na inicialização, defina `AUTO_MIGRATE=true`; falhas são registradas e interrompem a inicialização. Em produção, configure credenciais por variáveis de ambiente ou pelo gerenciador de segredos da plataforma — não inclua segredos em imagens ou no repositório.

## Deploy do Angular na Vercel

Importe o projeto e configure `pedeai-web` como diretório raiz (Root Directory). Use `npm run build` como comando de build e `dist/pedeai-web/browser` como diretório de saída. O arquivo `vercel.json` aplica o fallback de SPA para rotas Angular.

Antes do build de produção, substitua `https://YOUR_API_HOST/api` em `pedeai-web/src/environments/environment.prod.ts` pela URL pública da API. Configure também `FRONTEND_URL` na API para a origem da aplicação publicada; origens adicionais podem ser definidas em `Cors:AllowedOrigins`.
