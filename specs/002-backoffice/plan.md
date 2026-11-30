# Implementation Plan: Backoffice

**Branch**: `002-backoffice` (no git: `feat/backoffice`) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-backoffice/spec.md`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. As tarefas estão em [tasks.md](tasks.md).

**Goal:** o backoffice do OrderFlow funcionando contra o backend local: pedidos com detalhe, envio, entrega e cancelamento; produtos; vendas; notificações, só para o admin e sem pesar na loja.

**Architecture:** o mesmo app da loja. As rotas ficam em `src/routes/admin/`, com o `beforeLoad` barrando quem não é admin antes de carregar o código, que o `autoCodeSplitting` do TanStack Router já separa por rota. O backoffice ganha quatro features por domínio (`admin-orders`, `admin-products`, `sales`, `notifications`), separadas das features da loja para que nenhum `index.ts` da loja puxe código do admin. A casca do admin (`app/AdminShell.tsx`) troca o topo da loja por uma barra lateral; o `AppShell` escolhe o quadro pelo endereço.

**Tech Stack:** a da loja, mais TanStack Table (tabelas e cards), react-day-picker (calendário do período), Recharts (gráfico de vendas), `@radix-ui/react-alert-dialog` (diálogos de confirmação) e `@radix-ui/react-popover` (calendário).

**Spec:** [spec.md](spec.md). Decisões com o porquê no [README](../../README.md); API em [`docs/backend-reference.md`](../../docs/backend-reference.md), citada como §N. Textos e layout das telas vêm dos mockups em `.superpowers/brainstorm/` (`telas-restantes.html`, `celular.html`, `modo-escuro.html`), fora do repositório.

## Summary

Primeiro a conferência do único risco externo (o admin lê o pagamento de outro
cliente) e a base: guarda de admin, componentes novos do design system
(`DataTable`, `ConfirmDialog`, `DateField`, `CopyButton`), datas de
calendário no fuso de São Paulo e os handlers do MSW para as rotas de admin.
Depois uma fase por user story, na ordem da spec. A loja muda pouco: o admin
passa a ir ao backoffice, o topo ganha o link "Backoffice" para ele, e o bloco
de pagamento ganha textos para o admin. No fim, jornadas no Playwright contra o
Compose, acessibilidade, 360px, teclado e a prova de que a loja não baixa o
código do backoffice.

## Technical Context

**Language/Version**: TypeScript em modo `strict`, Node na LTS corrente

**Primary Dependencies**: as da loja (`package.json`), mais `@tanstack/react-table`, `react-day-picker`, `recharts`, `@radix-ui/react-alert-dialog` e `@radix-ui/react-popover`, nas versões estáveis do dia da instalação

**Storage**: nada novo no navegador. Período de vendas, estado das notificações, página e ordenação ficam no endereço

**Testing**: Vitest com jsdom e Testing Library, MSW no Node; Playwright contra o Compose (jornadas, `@infra`) e contra os mocks (`@mocks`: acessibilidade, 360px, teclado, separação do código)

**Target Platform**: a da loja; o backoffice é desenhado para computador, com layout de celular (README, "Celular")

**Project Type**: aplicação web de página única, sem servidor próprio

**Performance Goals**: a loja não baixa nenhum arquivo do backoffice (SC-004); a lista de pedidos faz no máximo 1 + 20 chamadas por página

**Constraints**: a API não filtra pedidos, não diz o cliente, não estorna e não reenvia e-mail (§10); relatórios eventuais (§5.6); `GET /admin/notifications` um estado por vez (§5.7)

**Scale/Scope**: 7 rotas novas (6 de admin e `/sem-acesso`), 4 features novas, cerca de 25 componentes

## Global Constraints

- Toda a interface em português do Brasil. Nenhuma `message` da API aparece na tela; a única exceção é o `lastError` das notificações, cru, em Falhou e Na fila (FR-026).
- Sem comentários no código: nomes explicam; explicações vão para o README.
- Testes antes do código em toda tarefa; o teste novo falha antes da implementação.
- Um commit ao fim de cada fase, com a mensagem do checkpoint, em Conventional Commits, em português, sem `Co-Authored-By`. Push só quando o usuário pedir.
- Nenhum módulo da loja (`features/auth`, `catalog`, `cart`, `orders`, `payments`, `account`, `app` fora de `AdminShell.tsx`, `routes/(loja)`) importa `admin-orders`, `admin-products`, `sales` ou `notifications`.
- Dinheiro sempre por `formatMoney`; totais vêm do servidor; somas no cliente só em centavos (`toCents`).
- Datas de calendário como texto `YYYY-MM-DD`, montadas no fuso `America/Sao_Paulo`, nunca por `toISOString()` (§8).
- Larguras: celular até 639px (linha vira card, botões de 44px); tablet de 640 a 1023px (Menu no topo, tabela continua); computador de 1024px em diante (barra lateral).
- Botões de linha de 36px (`size="sm"`) no tablet e no computador; um único botão cheio por tela.
- Listas do backoffice com 20 por página e desempate `id,asc` no `sort`.
- Tokens, identidade e modo escuro exatamente como no README; a barra lateral usa `bg-bar`.
- Feature só importa outra pelo `index.ts` dela.

## Review Focus

Entradas e falhas que a spec implica e que o admin encontra primeiro. Cada
linha tem teste na tarefa dona.

1. Endereço editado à mão (`?page=abc`, `?ordem=xyz`, `?estado=foo`, `?de=2026-13-45`, `?de=2025-01-01&ate=2026-11-30`): a tela abre no padrão (página 1, "Mais novos", "Falhou", últimos 30 dias), sem 400 da API (T010, T016, T019, T020, T022).
2. Preço digitado como `1.599,90`, `1599.9`, `1 599,90`, `R$ 1.599,90`, `0,001` ou `abc`: vira número certo ou erro claro no campo, nunca `NaN` no envio (T016).
3. "Hoje" perto da meia-noite: em `2026-12-01T01:30:00Z` ainda é 30/11 em São Paulo, e o período padrão termina em `2026-11-30` (T003).
4. Clique duplo em "Marcar enviado", "Salvar produto", "Refazer relatório" ou "Importar contatos": uma requisição só (T011, T017, T020, T023).
5. Página de pedidos em que só alguns pagamentos falham com 503: cada linha mostra o próprio estado, e só essas linhas bloqueiam o envio com "Pagamento indisponível agora" (T012).

## Project Structure

### Documentation (this feature)

```text
specs/002-backoffice/
├── spec.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── AppShell.tsx           escolhe o quadro: loja ou admin, pelo endereço
│   └── AdminShell.tsx         barra lateral, Menu do topo abaixo de 1024px
├── routes/
│   ├── (loja)/sem-acesso.tsx
│   └── admin/                 route (guarda e casca), index (pedidos),
│                              pedidos.$orderId, produtos.index, produtos.novo,
│                              produtos.$productId, vendas, notificacoes
├── features/
│   ├── admin-orders/          lista, detalhe, enviar, entregar, cancelar
│   ├── admin-products/        lista, formulário, excluir
│   ├── sales/                 período, resumo, gráfico, mais vendidos, refazer
│   └── notifications/         estados, tabela, importar contatos
├── shared/
│   ├── ui/                    DataTable, ConfirmDialog, DateField, CopyButton
│   └── lib/                   datas de calendário, página na URL
└── mocks/                     handlers de admin e dados de demonstração
e2e/                           jornadas do admin, @infra, @mocks
```

**Structure Decision**: as features de admin ficam separadas das da loja,
por domínio, como no README ("Organização por feature"). Juntar o código de
admin às features `orders` e `catalog` faria o `index.ts` delas puxar o
backoffice para a loja no modo de desenvolvimento, que não descarta exports
sem uso.

## Interfaces

Nomes e assinaturas que mais de uma tarefa usa. Corpos ficam com quem
implementa. O que já existe na loja está no `plan.md` da spec 001.

**`shared/api/types.ts`** (acréscimos, da §5.9)

- `IsoDate = string`; `ProductRequest = { name: string; description: string | null; price: number }`; `DailySalesResponse = { date: IsoDate; total: Money }`; `TopProductResponse = { productId: Uuid; productName: string; quantity: number }`; `RebuildResponse = { rebuilt: number }`; `NotificationState = 'PENDING' | 'SENT' | 'NO_RECIPIENT' | 'FAILED' | 'SUPERSEDED'`; `NotificationResponse = { id: Uuid; orderId: Uuid; orderStatus: Exclude<OrderStatus, 'PENDING'>; state: NotificationState; attempts: number; lastError: string | null; updatedAt: IsoInstant }`; `ImportResponse = { imported: number }`.

**`shared/api/failure.ts`** (acréscimos)

- `FORBIDDEN_TEXT = 'Sua conta não tem acesso de administrador. Entre de novo com uma conta de administrador.'`; `describeFailure(error: unknown, fallback: string): string` (403 vira `FORBIDDEN_TEXT`; o resto, `fallback`).

**`shared/lib`** (acréscimos)

- `dates.ts`: `todayInSaoPaulo(now = new Date()): IsoDate`; `addDays(date: IsoDate, days: number): IsoDate`; `daysInclusive(from: IsoDate, to: IsoDate): number`; `isIsoDate(value: unknown): value is IsoDate` (data de calendário que existe); `parseBrDate(text: string): IsoDate | null` (`'03/11/2026'` → `'2026-11-03'`); `formatDate(date: IsoDate): string` → `'03/11/2026'`; `formatShortDate(date: IsoDate): string` → `'03/11'`; `formatClock(ms: number): string` → `'14:32'`, no fuso de São Paulo.
- `pageSearch.ts`: `pageParam` (zod: inteiro a partir de 1, padrão 1, valor inválido vira 1); `ADMIN_PAGE_SIZE = 20`.

**`shared/ui`** (acréscimos, cada um com história no Storybook)

- `ConfirmDialog({ open, onOpenChange, title, description, keepLabel, confirmLabel, onConfirm, pending = false })`, sobre `@radix-ui/react-alert-dialog`: o botão de manter é o `Cancel` do Radix e recebe o foco ao abrir; o de confirmar é `danger`.
- `DataTable<T>({ caption, columns, data, getRowId, busy = false, empty })` com `columns: ColumnDef<T, unknown>[]` do TanStack Table e `meta?: { align?: 'right'; actions?: boolean }` por coluna. De 640px em diante, `<table>` com `<caption>` escondido; abaixo, uma `<ul>` de cards: a primeira coluna é o título, as demais viram pares rótulo e valor num `<dl>`, e as colunas `actions` vão para o rodapé do card. `busy` esmaece e marca `aria-busy`.
- `DateField({ label, value, onChange, error })`: campo de texto `dd/mm/aaaa` com botão "Abrir calendário" que abre o `DayPicker` (locale `ptBR`) num popover; `value` e `onChange` em `IsoDate | ''`.
- `CopyButton({ value, label = 'Copiar número' })`: copia e mostra o toast "Número copiado". O `CopyOrderNumber` do `OrderView` passa a usá-lo.
- `status.ts`: `notificationStatusView(state: NotificationState): StatusView` → `PENDING` "Na fila" (`pending`, vazado), `SENT` "Enviada" (`approved`), `FAILED` "Falhou" (`failed`), `NO_RECIPIENT` "Sem destinatário" (`processing`), `SUPERSEDED` "Substituída" (`cancelled`), as cores da tabela de status do README.

**`features/auth`** (mudanças)

- `requireAdmin(href: string): void`: sem sessão, `redirect` para `/entrar?volta=<href>`; cliente, para `/sem-acesso`; admin, segue.
- `homeFor` de admin passa a `'/admin'`; `requireCustomer` com admin redireciona para `'/admin'`.

**`features/orders`** (novos exports)

- `orderKey`, `cancelOrder`, `useOrder`, `OrderSteps`, `OrderItems`.

**`features/payments`** (novos exports e mudança)

- `fetchPaymentByOrder`; `paymentSnapshotQuery(orderId: string)` (`queryOptions`, chave `['payment-snapshot', orderId]`, `staleTime: 0`); `paymentViewOf(payment: PaymentResponse | null): PaymentView` (`null` e `PENDING` → `'processing'`).
- `PaymentBlock` ganha `audience?: 'customer' | 'admin'` (padrão `'customer'`). Com `'admin'`, o texto de aprovado é `Referência no gateway: <gatewayReference>.`; o de recusado, `Motivo: <declineText>. Nada foi cobrado.`; o de falhou, `A cobrança pode ter acontecido: confira no gateway de pagamento antes de cancelar.`; os demais, os da loja.

**`features/admin-orders`**

- `adminOrdersSearchSchema` (`page`: `pageParam`; `ordem`: `'recentes' | 'status'`, padrão `'recentes'`); `fetchAdminOrders(search): Promise<PageResponse<OrderResponse>>`; `adminOrdersQuery(search)` (chave `['orders', 'admin', page, ordem]`, `staleTime: 0`, `refetchOnWindowFocus: true`, `placeholderData: keepPreviousData`) com `sort` `['createdAt,desc', 'id,asc']` ou `['status,asc', 'createdAt,desc', 'id,asc']`.
- `shipOrder(id)`, `deliverOrder(id)`: `Promise<OrderResponse>`.
- `shipGate(order: OrderResponse, payment: PaymentView | 'loading'): { allowed: boolean; reason: string | null }`: fora de `CONFIRMED`, `{ allowed: false, reason: null }`; `'approved'` libera; `'loading'` → `'Consultando o pagamento'`; `'processing'` e `'no-answer'` → `'Liberado quando o pagamento for aprovado'`; `'declined'` e `'failed'` → `'Pagamento não aprovado'`; `'unavailable'` → `'Pagamento indisponível agora'`.
- `type AdminAction = 'ship' | 'deliver' | 'cancel'`; `transitionNotice(action: AdminAction, before: OrderStatus, after: OrderStatus): string`: `after` igual ao alvo → `Este pedido já tinha sido <enviado | entregue | cancelado>.`; `after` igual a `before` → `A ação não chegou. O pedido continua <status em minúsculas>. Tente de novo.`; outro → `O pedido mudou enquanto você agia. Agora está <status em minúsculas>.`
- `useAdminOrderAction(order: OrderResponse, action: AdminAction): { run(): void; pending: boolean; notice: string | null }`: sucesso grava em `orderKey`, invalida `['orders']` e mostra o toast `Pedido enviado`, `Pedido entregue` ou `Pedido cancelado`; 409, 503, 504 e rede releem o pedido e põem `transitionNotice` em `notice`; releitura que falha dá `'Não deu para conferir o pedido agora. Recarregue a página.'`; 403 dá `FORBIDDEN_TEXT`; outro erro, `'Não deu para concluir a ação. Tente de novo.'`.
- `cancelDescription(order: OrderResponse, payment: PaymentView): string`: `PENDING` → `'Nada foi cobrado.'`; `CONFIRMED` com `'declined'` → `'O pagamento foi recusado: nada foi cobrado.'`; demais → `'Se houve cobrança, o valor não volta sozinho: o estorno é feito fora do OrderFlow.'`.
- `AdminOrdersPage({ search, onSearchChange })`, `AdminOrderPage({ orderId })`.

**`features/admin-products`**

- `adminProductsSearchSchema` (`page`); `fetchAdminProducts(page): Promise<PageResponse<ProductResponse>>`; `adminProductsQuery(page)` (chave `['products', 'admin', page]`, `sort` `['createdAt,desc', 'id,asc']`).
- `parsePrice(text: string): number | null` (com vírgula, os pontos são milhar e a vírgula é decimal; sem vírgula, o ponto é decimal; aceita espaços e `R$`); `productFormSchema` (campos `name`, `description`, `price` como texto); `toProductRequest(values): ProductRequest` (apara nome e descrição; descrição vazia vira `null`); `translateProductError(message: string): string | undefined`.
- `createProduct(input: ProductRequest)`, `updateProduct(id, input)`: `Promise<ProductResponse>`; `deleteProduct(id): Promise<void>`. Toda mutação invalida `['products']` e `['product', id]`.
- `AdminProductsPage({ page, onPageChange })`, `ProductForm({ product?: ProductResponse })`, `DeleteProductButton({ product, onDeleted })`.

**`features/sales`**

- `salesSearchSchema` (`de?`, `ate?` como texto); `resolvePeriod(search, today: IsoDate): { from: IsoDate; to: IsoDate }` (ausente, inválido, invertido ou acima de 366 dias → `addDays(today, -29)` até `today`); `periodErrors(from: string, to: string): { de?: string; ate?: string }`.
- `salesSummary(days: DailySalesResponse[]): { total: number; daysWithSales: number; bestDay: DailySalesResponse | null }` (soma em centavos; melhor dia é o maior total, e no empate o mais recente; `null` sem venda).
- `fetchDailySales(from, to)`, `fetchTopProducts(limit)`, `rebuildSales()`; `dailySalesQuery(from, to)` (chave `['sales', 'daily', from, to]`, `staleTime: 0`) e `topProductsQuery()` (chave `['sales', 'top', TOP_PRODUCTS_LIMIT]`); `TOP_PRODUCTS_LIMIT = 10`; `rebuildText(result: RebuildResponse): string`.
- `SalesPage({ search, onSearchChange })`, `SalesChart({ days })`.

**`features/notifications`**

- `NOTIFICATION_SLUGS`: `falhou` → `FAILED`, `na-fila` → `PENDING`, `enviada` → `SENT`, `sem-destinatario` → `NO_RECIPIENT`, `substituida` → `SUPERSEDED`, nesta ordem; `notificationsSearchSchema` (`estado`, padrão `'falhou'`; `page`).
- `fetchNotifications(state, page)` (`sort` `['updatedAt,desc', 'id,asc']`), `fetchNotificationCount(state): Promise<number>` (`size=1`, lê `totalElements`), `importContacts()`; chaves `['notifications', state, page]` e `['notifications', 'count', state]`; `importText(result: ImportResponse): string`; `showsLastError(state: NotificationState): boolean` (`FAILED` e `PENDING`).
- `NotificationsPage({ search, onSearchChange })`.

**`app`**

- `AdminShell()`: barra lateral (computador) ou topo com Menu (abaixo de 1024px), com "OrderFlow", "Backoffice", a navegação `Backoffice` (Pedidos, Produtos, Vendas, Notificações), "Ver loja", o tema e "Sair"; `ConnectionBanner` e `<main id="conteudo">` com o `<Outlet />`.
- `AppShell` renderiza o quadro da loja fora de `/admin` e só o `<Outlet />` dentro, mantendo `Toaster`, `SessionEndedRedirect` e `UserScopedCacheReset` nos dois. `SessionEndedRedirect` passa a proteger `/admin`.

**`mocks`** (acréscimos)

- `db.products`, `db.dailySales`, `db.topProducts`, `db.notifications`, `db.contactsToImport`, zerados no `resetDb`; `seedDemo()` e `DEMO_ORDERS` em `src/mocks/demo.ts`, só para o navegador (desenvolvimento e Playwright com mocks).

**`e2e/support`** (acréscimos)

- `ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? 'admin@orderflow.local', password: process.env.E2E_ADMIN_PASSWORD ?? 'change-me-in-production' }`; `MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? 'http://localhost:8025'`.
- `loginApi(request, credentials): Promise<string>` (access token); `createPaidOrder(request): Promise<{ orderId: string; customer: Credentials }>` (cadastro, login, um produto no carrinho, finalizar, confirmar e esperar `APPROVED` por até 30 s); `waitForEmail(request, subject: string, timeoutMs = 60_000): Promise<void>` (busca no Mailpit).
- `screens.ts`: `visitAdminScreens(page, mobile, check)` com os mocks (entra como `admin@exemplo.com`).

## Etapas

| Etapa | O que entrega |
|---|---|
| Setup | Conferência do pagamento lido pelo admin; dependências; tipos da API. |
| Base | Datas de calendário, página na URL, falha 403, `ConfirmDialog`, `DataTable`, `DateField`, `CopyButton`, status de notificação, handlers e dados de demonstração do MSW. |
| US1 | Guarda de admin, `/sem-acesso`, casca do backoffice, link "Backoffice" na loja. |
| US2 | Lista de pedidos com pagamento, enviar, entregar, detalhe do pedido. |
| US3 | Cancelar pelo detalhe, com o diálogo que diz se houve cobrança. |
| US4 | Lista, criar, editar e excluir produtos. |
| US5 | Vendas: período, resumo, gráfico, mais vendidos, refazer relatório. |
| US6 | Notificações: estados, contagens, tabela, importar contatos. |
| Fim | Jornadas, `@infra`, acessibilidade, 360px, teclado, separação do código, histórias, README. |

## Riscos

1. **Admin lendo o pagamento de outro cliente** (§11, item 33). Sem isso, nenhum pedido seria enviado. Mitigação: T001 confere antes de tudo; a correção, se precisar, vai para o repositório do backend.
2. **Recharts no jsdom**, sem tamanho de tela. Mitigação: os testes do gráfico passam largura e altura fixas; a navegação por teclado vem do `accessibilityLayer` do Recharts e é conferida no Playwright.
3. **Código do admin vazando para a loja.** Mitigação: features separadas (Structure Decision), guarda no `beforeLoad`, e T027 baixa a loja como visitante e cliente e procura textos do backoffice nos arquivos recebidos.
4. **Refazer relatório e importar contatos longos** (§5.6, §5.7): o gateway desiste em 4,5 s, e o serviço continua. Mitigação: 504 vira "Pode ainda estar rodando", sem dizer que falhou.
5. **Versões novas das bibliotecas.** Mitigação: como na spec 001, o lockfile fixa; API diferente do que o plano supõe é ajustada na tarefa e anotada no README.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `AppShell` com dois quadros, escolhidos pelo endereço | O backoffice tem barra lateral; a loja, topo (README, "Identidade visual") | Um layout pathless (`_loja`) exigiria mover e renomear todas as rotas da loja |
| `DataTable` com tabela e cards | No celular, cada linha vira card (README, "Celular") | Tabela rolando de lado foi descartada no README |
| Uma consulta de pagamento por pedido confirmado na lista | "Marcar enviado" só com pagamento aprovado (README, "Envio só com pagamento aprovado") | Sem consulta, nada impede enviar um pedido não pago |
| Quatro features novas, separadas das da loja | A loja não pode baixar o código do admin (SC-004) | No modo de desenvolvimento, o `index.ts` de `orders` e `catalog` puxaria tudo o que exporta |
