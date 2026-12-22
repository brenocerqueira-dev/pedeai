# PedeAí Web

Front-end do MVP PedeAí, construído com Angular 20, componentes standalone e sem SSR.

## Executar localmente

1. Inicie a API ASP.NET Core em `http://localhost:5066`:

   ```bash
   dotnet run --project ../PedeAi.Api
   ```

2. Na pasta `pedeai-web`, inicie o Angular:

   ```bash
   npm install
   npm start
   ```

3. Abra `http://localhost:4200`.

A URL base da API está configurada como `http://localhost:5066/api` em `src/environments/`. O serviço IBGE fornece os estados e municípios usados nos filtros e formulários.

## Funcionalidades

- Feed filtrável de pedidos e anúncios.
- Cadastro e login com sessão JWT armazenada no navegador.
- Publicação de pedidos/anúncios e matching com alertas.
- Envio e gerenciamento de ofertas, com liberação de contatos após aceite.
- Propostas para anúncios, edição das publicações e imagens de perfil, pedidos e anúncios.
- Área de configurações, tema claro/escuro e feedback em toasts.
- Notificações persistentes com contador e marcação de leitura.

## Build e testes

```bash
npm run build
npm run test:ci
```

O comando `npm run test:ci` executa a suíte headless no Microsoft Edge instalado no Windows.
