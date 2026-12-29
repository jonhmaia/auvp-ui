<img src="assets/icon.svg" width="64" height="64" alt="AUVP UI">

# AUVP UI

Interface web open source em **Next.js 16 (React 19 + TypeScript + Node)** para visualizar, categorizar e simular suas finanças conectadas ao **AUVP Financeiro via MCP**, pronta para deploy na Vercel.

## Recursos

- **Acesso sem login**: onboarding com a sua própria `x-api-key` do MCP da AUVP, armazenada apenas em cookie `httpOnly` criptografado (`iron-session`). A chave nunca é exposta ao JavaScript do navegador.
- **Permissões automáticas**: detecta se a API key é somente leitura ou permite escrita e adapta a interface automaticamente (rebaixando para leitura caso a API responda `401/403`).
- **Cache persistente da sessão**: TanStack Query v5 persistido em IndexedDB (`idb-keyval`) para abertura instantânea + agregação e cache curto no servidor para respeitar o rate limit de `60 req/min`.
- **181 artes de cartões de crédito brasileiros**: matching automático para cartões conectados via Open Finance (Nubank, Bradesco, Itaú, Inter, C6 Bank, BTG Pactual, XP, Santander, BB, BRB, Caixa, Porto Bank e mais) + seletor visual para trocar a arte manualmente.
- **Logos de bancos e estabelecimentos + categorização automática**: logos reais das instituições (Pluggy CDN) + reconhecimento de marcas (`simple-icons` + favicon + grupos de categoria) com sugestões de categoria/orçamento em 1 clique.
- **6 temas de cores × Escuro / Claro / Sistema**: Gelo, Menta, Lavanda, Mel, Quartzo e Grafite — com emblema de olho dinâmico que acompanha as cores do tema.
- **Responsivo (design bento)**: barra superior em pílula no desktop e bottom navigation flutuante com FAB `+` no mobile.
- **Telas e simuladores**: Visão Geral, Transações (filtros, criação manual e edição), Calendário de Recorrências (assinaturas e parcelas), Fluxo de Caixa (12 meses), Faturas, Orçamentos AUVP, Patrimônio e Investimentos, Contas e Saúde Open Finance, **Abatedor de Dívidas** (Avalanche e Bola de Neve) e **Simulador de Investimentos** (`% CDI`, `Prefixado`, `IPCA+`, IR regressivo e meta reversa).

## Segurança e privacidade

- Nenhuma API key ou segredo é incluído no código-fonte.
- `.env*` é ignorado pelo Git (use `.env.example` como referência).
- Cada usuário informa apenas a própria `x-api-key`, que trafega somente do servidor Node para `https://financas-api.auvp.com.br/mcp`.

## Rodando localmente

```bash
cp .env.example .env.local
# Edite .env.local e preencha SESSION_SECRET (32+ caracteres)
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) e cole sua API key no onboarding.

## Scripts

```bash
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm run test           # testes unitários (Vitest)
npm run test:contract  # teste de contrato somente leitura contra o MCP real (usa AUVP_API_KEY do .env.local)
npm run collect:cards  # atualiza o catálogo de artes de cartões em public/cards/
npm run build          # build de produção (Vercel)
```

## Deploy na Vercel

1. Importe o repositório na Vercel (região `gru1` configurada em `vercel.json`).
2. Configure a variável de ambiente obrigatória:
   - `SESSION_SECRET`: gere com `openssl rand -base64 32`.
3. Faça o deploy. Não é necessário banco de dados.

## Licença

[MIT](LICENSE)
