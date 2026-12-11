---

description: "Tarefas da implementação do backoffice"
---

# Tasks: Backoffice

**Input**: Design documents from `/specs/002-backoffice/`

**Prerequisites**: [plan.md](plan.md) (seções "Interfaces" e "Global Constraints"), [spec.md](spec.md), o [README](../../README.md), [`docs/backend-reference.md`](../../docs/backend-reference.md) e os mockups em `.superpowers/brainstorm/` (`telas-restantes.html`, `celular.html`, `modo-escuro.html`)

**Tests**: obrigatórios. Em cada fase, os testes vêm antes do código e devem
falhar antes da implementação. Textos citados entre aspas são exatos. Rodar
com `corepack pnpm test <arquivo>`: falha pelo motivo certo antes, passa
depois; ao fim de cada fase, `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` verde.

**Organization**: Setup e Base primeiro; depois uma fase por user story, na
ordem da spec; por fim, jornadas e verificações.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: a user story da tarefa (US1 a US6)

## Path Conventions

Como na spec 001: código em `src/` com o alias `@/`, teste ao lado do arquivo,
jornadas em `e2e/`. Testes de tela usam `renderRoute(rota, { session })` de
`src/test/render.tsx`, com `session: { userId: 'admin', role: 'ADMIN' }` para o
admin, e os dados de `src/mocks/db.ts`. Erros pontuais entram com `server.use`
e `errorBody`. "Hoje" nos testes de vendas é fixado com
`vi.setSystemTime(new Date('2026-11-30T15:00:00Z'))`, que é 12:00 em São Paulo.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: confere o único risco externo e traz as dependências

- [x] T001 Conferir que o admin lê o pagamento de outro cliente (§11, item 33), com o Compose do backend no ar. Em `e2e/support/api.ts`, acrescentar `ADMIN`, `loginApi` e `createPaidOrder` com as assinaturas do plano. Teste `e2e/pagamento-admin.spec.ts`: `createPaidOrder` e, com o token de `ADMIN`, `GET /payments/orders/<orderId>` responde 200 com `status: 'APPROVED'`. Rodar `corepack pnpm exec playwright test e2e/pagamento-admin.spec.ts --project=desktop`. Se der 404, abrir a correção no repositório do backend (fora deste plano) antes da Phase 4 e registrar no README, seção "Envio só com pagamento aprovado"
- [x] T002 [P] Instalar `@tanstack/react-table`, `react-day-picker`, `recharts`, `@radix-ui/react-alert-dialog` e `@radix-ui/react-popover`; acrescentar a `src/shared/api/types.ts` os tipos do plano (`IsoDate`, `ProductRequest`, `DailySalesResponse`, `TopProductResponse`, `RebuildResponse`, `NotificationState`, `NotificationResponse`, `ImportResponse`). Verificar: `corepack pnpm typecheck && corepack pnpm build` sem erro

**Checkpoint**: pagamento alheio confirmado para o admin. Commit: `chore: prepara o backoffice com dependências e tipos da API`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: o que todas as telas do admin usam

**⚠️ CRITICAL**: nenhuma user story começa antes desta fase

- [x] T003 [P] Testes primeiro em `src/shared/lib/`: `dates.test.ts` (`todayInSaoPaulo(new Date('2026-12-01T01:30:00Z'))` é `'2026-11-30'`; `addDays('2026-11-30', -29)` é `'2026-11-01'`; `addDays('2026-02-28', 1)` é `'2026-03-01'`; `daysInclusive('2025-12-01', '2026-12-01')` é 366; `isIsoDate('2026-02-30')` e `isIsoDate('2026-13-01')` são falsos; `parseBrDate('03/11/2026')` é `'2026-11-03'` e `parseBrDate('31/02/2026')` é `null`; `formatDate('2026-11-03')` é `'03/11/2026'`; `formatShortDate('2026-11-03')` é `'03/11'`; `formatClock(Date.parse('2026-11-30T17:32:00Z'))` é `'14:32'`) e `pageSearch.test.ts` (`pageParam` transforma `'abc'`, `0` e `-1` em 1 e `'3'` em 3). Depois, implementar as funções do plano em `dates.ts` e `pageSearch.ts`
- [x] T004 [P] Testes primeiro: `src/shared/api/failure.test.ts` (`describeFailure` de um 403 é `FORBIDDEN_TEXT`; de um 503, o `fallback`); `src/shared/ui/status.test.ts` (`notificationStatusView` dos cinco estados como no plano); `src/shared/ui/CopyButton.test.tsx` (clicar copia o `value` e mostra "Número copiado"; o nome padrão é "Copiar número"). Depois: `describeFailure`, `notificationStatusView`, `CopyButton`, e o `OrderView` passa a usar o `CopyButton` (os testes da loja continuam verdes)
- [x] T005 [P] Testes primeiro em `src/shared/ui/`: `ConfirmDialog.test.tsx` (aberto, tem `role="alertdialog"`, o título e a descrição; o foco começa no botão de manter; Esc e o botão de manter fecham sem chamar `onConfirm`; o de confirmar chama `onConfirm` e, com `pending`, fica desativado); `DataTable.test.tsx` (a 1280px, uma `table` com o `caption` e um cabeçalho por coluna; a 360px, uma lista com um `listitem` por linha, a primeira coluna como título, as demais como rótulo e valor, e as colunas `actions` no fim do card; `data` vazio mostra `empty`; `busy` põe `aria-busy="true"`). Depois: `ConfirmDialog.tsx` e `DataTable.tsx` com as interfaces do plano
- [x] T006 [P] Teste primeiro: `src/shared/ui/DateField.test.tsx` (digitar `10/11/2026` chama `onChange('2026-11-10')`; texto incompleto chama `onChange('')`; "Abrir calendário" abre o calendário em português, e escolher um dia preenche o campo e fecha; `error` liga `aria-invalid` como o `Field`). Depois: `DateField.tsx`
- [x] T007 Handlers e dados do MSW para o admin, com teste primeiro em `src/mocks/handlers.test.ts`: `POST /products` com nome vazio responde 400 `errors.name` `Product name cannot be empty` (a validação para no primeiro erro, na ordem nome, descrição, preço, como na §5.2); `PUT /products/<inexistente>` responde 404 antes de validar; `DELETE` some com o produto de `GET /products`; `POST /orders/<id>/ship` só em `CONFIRMED` (409 `Only confirmed orders can be shipped` nos outros) e `deliver` só em `SHIPPED`; `GET /orders?sort=status,asc` ordena pelo nome do status; `GET /admin/sales/daily?from=2026-11-01&to=2026-11-03` devolve três dias, com 0 nos sem venda, e período acima de 366 dias dá 400 `errors.to`; `GET /admin/notifications` sem `state` usa `FAILED`. Depois: em `src/mocks/db.ts`, `products` (cópia de `data/products`, lida também pelo catálogo), `dailySales: Record<IsoDate, number>`, `topProducts`, `notifications` e `contactsToImport` (0), todos zerados no `resetDb`; em `src/mocks/handlers.ts`, `productAdminHandlers`, as transições `ship` e `deliver`, `salesHandlers` (`daily`, `top-products`, `rebuild` → `{ rebuilt: db.orders.length }`) e `notificationHandlers` (lista paginada por estado e `contacts/import` → `{ imported: db.contactsToImport }`); `src/mocks/demo.ts` com `seedDemo()` e `DEMO_ORDERS` (ids fixos para um pedido de cada caso: confirmado com pagamento aprovado, recusado, com falha e sem pagamento; enviado; pendente; entregue; cancelado), 30 dias de vendas, cinco mais vendidos e notificações nos cinco estados, com `MailSendException: Connection refused: smtp:1025` nas falhas; `seedDemo()` chamado só em `src/mocks/browser.ts`

**Checkpoint**: componentes, datas e mocks prontos. Commit: `feat: cria a base do backoffice com tabela, diálogo, datas e mocks`

---

## Phase 3: User Story 1 - Entrar no backoffice (Priority: P1) 🎯 MVP

**Goal**: só o admin entra; casca com barra lateral e Menu; caminho entre loja e backoffice (FR-001 a FR-005)

**Independent Test**: entrar como admin e percorrer as quatro áreas; abrir `/admin` como cliente e como visitante

- [x] T008 [P] [US1] Testes primeiro: casos novos em `src/features/auth/guards.test.ts` (`homeFor` de admin é `'/admin'`; `requireCustomer` com admin lança redirect para `/admin`; `requireAdmin('/admin/vendas')` sem sessão lança redirect para `/entrar?volta=%2Fadmin%2Fvendas`, com cliente para `/sem-acesso` e com admin não lança); `src/app/AdminShell.test.tsx` (em `/admin` com admin, a 1280px: navegação "Backoffice" com "Pedidos", "Produtos", "Vendas" e "Notificações", o link "Ver loja" para `/`, o botão de tema e "Sair", e nenhum link "Catálogo" do topo da loja; "Sair" leva a `/` com o toast "Você saiu da conta"; a 800px, "Menu" abre um painel com os mesmos itens, e Esc fecha); `src/app/adminAccess.test.tsx` (cliente em `/admin` vai a `/sem-acesso`, com "Esta área é só para administradores", "Você entrou com uma conta de cliente. O backoffice só abre para contas de administrador." e o link "Voltar à loja"; visitante em `/admin/vendas` vai a `/entrar?volta=%2Fadmin%2Fvendas`; admin que entra pela tela Entrar vai a `/admin`; admin em `/carrinho` vai a `/admin`; com admin, o topo da loja mostra o link "Backoffice" para `/admin`; a sessão que acaba em `/admin/produtos` leva a `/entrar?motivo=sessao&volta=%2Fadmin%2Fprodutos`)
- [x] T009 [US1] Implementar `requireAdmin` e as mudanças de `homeFor` e `requireCustomer` em `src/features/auth/guards.ts` (exportar `requireAdmin`); `src/app/AdminShell.tsx`; `AppShell` com os dois quadros; o link "Backoffice" no `TopBar` e no `MobileMenu` para admin; `/admin` em `SessionEndedRedirect`; rotas `src/routes/(loja)/sem-acesso.tsx`, `src/routes/admin/route.tsx` (`beforeLoad: ({ location }) => requireAdmin(location.href)`, `component: AdminShell`) e `src/routes/admin/index.tsx` com o `PageHeader` "Pedidos" e "De todos os clientes", que a T013 completa

**Checkpoint**: backoffice abre só para admin. Commit: `feat: abre o backoffice só para administradores`

---

## Phase 4: User Story 2 - Levar pedidos até a entrega (Priority: P1)

**Goal**: lista com pagamento, enviar, entregar e detalhe (FR-006 a FR-009, FR-011 a FR-013)

**Independent Test**: marcar enviado um pago, entregue um enviado e ver o envio bloqueado nos outros

- [x] T010 [P] [US2] Testes primeiro em `src/features/admin-orders/`: `schemas.test.ts` (`adminOrdersSearchSchema.parse({ page: 'abc', ordem: 'xyz' })` é `{ page: 1, ordem: 'recentes' }`; `{ page: '2', ordem: 'status' }` vira `{ page: 2, ordem: 'status' }`); `api.test.ts` (`fetchAdminOrders({ page: 2, ordem: 'status' })` chama `GET /orders?page=1&size=20&sort=status,asc&sort=createdAt,desc&sort=id,asc`, e `'recentes'` usa `sort=createdAt,desc&sort=id,asc`; `shipOrder('x')` faz `POST /orders/x/ship`; `deliverOrder('x')`, `POST /orders/x/deliver`); `rules.test.ts` (`shipGate` para cada caso do plano, inclusive `SHIPPED` e `PENDING` com `{ allowed: false, reason: null }`; `transitionNotice('ship', 'CONFIRMED', 'SHIPPED')` é "Este pedido já tinha sido enviado."; `('ship', 'CONFIRMED', 'CONFIRMED')` é "A ação não chegou. O pedido continua confirmado. Tente de novo."; `('deliver', 'SHIPPED', 'CANCELLED')` é "O pedido mudou enquanto você agia. Agora está cancelado.")
- [x] T011 [P] [US2] Testes primeiro: `src/features/admin-orders/hooks/useAdminOrderAction.test.tsx` (`ship` com 200 grava `SHIPPED` em `orderKey` e mostra "Pedido enviado"; dois `run` seguidos fazem um `POST` só; 409 com releitura `SHIPPED` dá o `notice` "Este pedido já tinha sido enviado."; 504 com releitura `CONFIRMED`, "A ação não chegou. O pedido continua confirmado. Tente de novo."; 504 com releitura que falha, "Não deu para conferir o pedido agora. Recarregue a página."; 403, `FORBIDDEN_TEXT`; nenhum caso repete o `POST`); em `src/features/payments/`, `paymentViewOf.test.ts` (`null` e `PENDING` dão `'processing'`; os três finais dão o próprio nome) e casos novos em `PaymentBlock.test.tsx` (com `audience="admin"`: aprovado mostra "Referência no gateway: ch_abc123def456."; recusado com `insufficient_funds`, "Motivo: saldo insuficiente. Nada foi cobrado."; falhou, "A cobrança pode ter acontecido: confira no gateway de pagamento antes de cancelar."; sem `audience`, os textos da loja não mudam)
- [x] T012 [P] [US2] Testes primeiro: `src/features/admin-orders/components/AdminOrdersPage.test.tsx` (em `/admin`: "Pedidos" e "De todos os clientes"; cada linha com o código curto como link para `/admin/pedidos/<id>`, data, status, pagamento e total; só os pedidos `CONFIRMED` geram `GET /payments/orders/<id>`; aprovado tem "Marcar enviado" ativo; recusado e com falha, desativado com "Pagamento não aprovado"; sem pagamento (404), "Liberado quando o pagamento for aprovado"; com três confirmados e só um pagamento respondendo 503 duas vezes, só essa linha mostra "Indisponível" e "Pagamento indisponível agora", e as outras seguem seus próprios estados; enviado tem "Marcar entregue"; "Marcar enviado" troca o status da linha para "Enviado" e mostra "Pedido enviado"; "Ordenar por" tem "Mais novos" e "Por status", e escolher "Por status" leva a URL a `ordem=status` sem `page`; 21 pedidos mostram "Página 1 de 2"; sem pedidos, "Nenhum pedido ainda"; `GET /orders` com 503 duas vezes mostra "Os pedidos não carregaram"; com 403, `FORBIDDEN_TEXT`; voltar o foco da janela relê `GET /orders`; a 360px, cada pedido é um card e os botões têm 44px); `AdminOrderPage.test.tsx` (em `/admin/pedidos/<id>`: "Pedido <código curto>", o número inteiro com "Copiar número", etapas, itens, total e o bloco de pagamento com os textos de admin; confirmado e aprovado tem "Marcar enviado" ativo; com falha, desativado com o motivo; enviado tem "Marcar entregue"; pendente não tem "Confirmar"; 409 no envio com releitura `SHIPPED` mostra "Este pedido já tinha sido enviado."; id inexistente mostra "Página não encontrada")
- [x] T013 [US2] Implementar `src/features/admin-orders/` (`api.ts` com `fetchAdminOrders`, `adminOrdersQuery`, `shipOrder` e `deliverOrder`; `schemas.ts`; `rules.ts`; `hooks/useAdminOrderAction.ts`; `components/AdminOrdersPage.tsx`, `OrderActions.tsx`, `AdminOrderPage.tsx`; `index.ts`); em `features/orders`, exportar `orderKey`, `cancelOrder`, `useOrder`, `OrderSteps` e `OrderItems`; em `features/payments`, `paymentSnapshotQuery`, `paymentViewOf`, `fetchPaymentByOrder` e `audience` no `PaymentBlock`; rotas `src/routes/admin/index.tsx` (`validateSearch: adminOrdersSearchSchema`) e `src/routes/admin/pedidos.$orderId.tsx` (`loader` com `ensureQueryData(orderQuery(id))`, 404 e 400 viram `notFound()`, `errorComponent` "Não deu para carregar o pedido" e "O serviço de pedidos não respondeu.")

**Checkpoint**: pedidos levados até a entrega pelo backoffice. Commit: `feat: leva os pedidos até a entrega no backoffice`

---

## Phase 5: User Story 3 - Cancelar um pedido (Priority: P2)

**Goal**: cancelar pelo detalhe, sabendo se houve cobrança (FR-010)

**Independent Test**: cancelar um pendente, um confirmado recusado e um confirmado aprovado, lendo o diálogo de cada um

- [x] T014 [US3] Testes primeiro: casos novos em `src/features/admin-orders/rules.test.ts` (`cancelDescription` para pendente, confirmado com `'declined'` e confirmado com `'approved'`, `'failed'`, `'processing'` e `'unavailable'`, com os textos do plano) e em `AdminOrderPage.test.tsx` (pendente: "Cancelar pedido" abre o diálogo "Cancelar o pedido <código curto>?" com "Nada foi cobrado." e o foco em "Manter pedido"; "Manter pedido" fecha sem `POST`; "Cancelar pedido" no diálogo cancela, o status vira "Cancelado" e aparece "Pedido cancelado"; confirmado e aprovado: "Se houve cobrança, o valor não volta sozinho: o estorno é feito fora do OrderFlow."; confirmado e recusado: "O pagamento foi recusado: nada foi cobrado."; enviado, entregue e cancelado não têm "Cancelar pedido"; cancelar com 504 e releitura `CANCELLED` mostra "Este pedido já tinha sido cancelado.")
- [x] T015 [US3] Implementar `cancelDescription` em `rules.ts` e `components/CancelOrderButton.tsx` (botão `secondary` no cabeçalho do detalhe, `ConfirmDialog` com "Manter pedido" e "Cancelar pedido", `useAdminOrderAction(order, 'cancel')`)

**Checkpoint**: cancelamento com o efeito explicado. Commit: `feat: cancela pedidos pelo backoffice`

---

## Phase 6: User Story 4 - Manter o catálogo (Priority: P1)

**Goal**: listar, criar, editar e excluir produtos (FR-014 a FR-018)

**Independent Test**: criar, mudar o preço e excluir, conferindo a loja a cada passo

- [x] T016 [P] [US4] Testes primeiro em `src/features/admin-products/`: `schemas.test.ts` (`parsePrice`: `'1.599,90'`, `'1599.9'`, `'1 599,90'` e `'R$ 1.599,90'` dão 1599.9; `'10,5'` dá 10.5; `'abc'` e `'1.599.90'` dão `null`; `productFormSchema` com nome `'   '`, descrição de 1001 caracteres e preço vazio dá os três erros juntos: "Informe o nome do produto.", "Use até 1000 caracteres." e "Informe o preço."; nome de 151 caracteres, "Use até 150 caracteres."; preço `'0'` e `'0,00'`, "O preço precisa ser maior que zero."; `'0,001'`, "Use no máximo duas casas decimais."; `'abc'`, "Escreva o preço como 1.599,90."; `'10.000.000.000,00'`, "O preço passou do limite aceito."; `toProductRequest({ name: '  Mouse  ', description: '  ', price: '279,90' })` é `{ name: 'Mouse', description: null, price: 279.9 }`; `adminProductsSearchSchema.parse({ page: 'abc' })` é `{ page: 1 }`; `translateProductError('Product price cannot be negative')` é "O preço precisa ser maior que zero."); `api.test.ts` (`fetchAdminProducts(2)` chama `GET /products?page=1&size=20&sort=createdAt,desc&sort=id,asc`; `updateProduct` manda `name`, `description` e `price` mesmo com `description: null`; `deleteProduct` faz `DELETE /products/<id>`)
- [x] T017 [P] [US4] Testes primeiro em `src/features/admin-products/components/`: `AdminProductsPage.test.tsx` (em `/admin/produtos`: "Produtos" e o link "Novo produto" para `/admin/produtos/novo`; cada linha com nome, `R$ 1.599,00` e a data de alteração como `19/11, 17:40`; "Editar" é link para `/admin/produtos/<id>` com nome acessível "Editar: <nome>"; "Excluir" abre "Excluir <nome>?" com "A exclusão é definitiva. O produto sai do catálogo e dos carrinhos de quem o tinha. Pedidos já feitos não mudam." e o foco em "Manter produto"; "Excluir produto" faz o `DELETE`, tira a linha e mostra "Produto excluído"; sem produtos, "Nenhum produto ainda" com "Novo produto"); `ProductForm.test.tsx` (em `/admin/produtos/novo`: enviar vazio mostra "Informe o nome do produto." e "Informe o preço." juntos, sem chamar a API; o contador mostra "0 de 1000" e acompanha a descrição; envio válido faz um `POST` com nome e descrição aparados, mostra "Produto salvo" e volta a `/admin/produtos`; clique duplo em "Salvar produto" faz um `POST` só; 400 com `errors.name` `Product name cannot exceed 150 characters` mostra "Use até 150 caracteres." no nome; em `/admin/produtos/<id>`: campos preenchidos, `PUT` com os três campos, "Excluir produto" disponível; `PUT` com 404 mostra "Este produto foi excluído em outra aba. As alterações não foram salvas." e o link "Voltar à lista"; com alterações, clicar em "Produtos" na barra lateral ou em "Descartar" abre "Sair sem salvar?" com "As alterações neste produto se perdem.", "Continuar editando" (com o foco) e "Sair sem salvar"; sem alterações, ou depois de salvar, sai sem diálogo; id inexistente mostra "Página não encontrada")
- [x] T018 [US4] Implementar `src/features/admin-products/` (`api.ts` com `fetchAdminProducts`, `adminProductsQuery`, `createProduct`, `updateProduct` e `deleteProduct`; `schemas.ts`; `components/AdminProductsPage.tsx`, `ProductForm.tsx` com `useBlocker` do TanStack Router (`enableBeforeUnload` quando há alterações), `DeleteProductButton.tsx`; `index.ts`) e as rotas `src/routes/admin/produtos.index.tsx`, `produtos.novo.tsx` e `produtos.$productId.tsx` (`loader` com `ensureQueryData(productQuery(id))`, 404 e 400 viram `notFound()`)

**Checkpoint**: catálogo mantido pelo backoffice. Commit: `feat: mantém o catálogo pelo backoffice`

---

## Phase 7: User Story 5 - Ler as vendas (Priority: P2)

**Goal**: período, resumo, gráfico, mais vendidos e refazer relatório (FR-019 a FR-024)

**Independent Test**: confirmar um pedido na loja, abrir Vendas e atualizar até ele aparecer hoje; mudar o período

- [x] T019 [P] [US5] Testes primeiro em `src/features/sales/`: `schemas.test.ts` (`resolvePeriod({}, '2026-11-30')` é de `'2026-11-01'` a `'2026-11-30'`; `{ de: '2026-11-10', ate: '2026-11-20' }` fica; `{ de: '2026-13-45' }`, `{ de: '2026-11-20', ate: '2026-11-10' }` e `{ de: '2025-01-01', ate: '2026-11-30' }` voltam ao padrão; `{ de: '2025-12-01', ate: '2026-12-01' }` fica, com 366 dias; `periodErrors('', '')` é `{ de: 'Informe a data de início.', ate: 'Informe a data de fim.' }`; início depois do fim dá `de` "O início precisa ser até o fim."; 367 dias dá `ate` "Escolha um período de até 366 dias."); `summary.test.ts` (com `[0, 100.1, 200.2, 200.2]` em quatro dias seguidos, total 500.5, três dias com venda e melhor dia o quarto; tudo zero dá total 0 e melhor dia `null`); `api.test.ts` (`fetchDailySales('2026-11-01', '2026-11-30')` chama `GET /admin/sales/daily?from=2026-11-01&to=2026-11-30`; `fetchTopProducts(10)`, `?limit=10`; `rebuildSales()`, `POST /admin/sales/rebuild`); `rebuildText` (0: "Relatório refeito. Nenhum pedido precisou ser regravado."; 1: "Relatório refeito: 1 pedido regravado."; 12: "Relatório refeito: 12 pedidos regravados.")
- [x] T020 [P] [US5] Testes primeiro em `src/features/sales/components/`: `SalesChart.test.tsx` (com largura fixa, uma barra por dia, `data-day` com a data; dia sem venda com `data-empty`; o gráfico tem nome acessível "Vendas por dia"); `SalesPage.test.tsx` (em `/admin/vendas`: "Vendas" e "Pedidos confirmados, enviados e entregues"; chama o diário de `2026-11-01` a `2026-11-30` e os mais vendidos com `limit=10`; "Total no período", "Dias com venda" e "Melhor dia" com data `dd/mm` e valor; "Lido às 12:00", e depois de um minuto "Atualizar" relê os dois e mostra "Lido às 12:01"; o aviso "Pedidos confirmados levam alguns segundos para entrar nos números, e um cancelamento pode mudar um dia que já passou."; De `10/11/2026`, Até `20/11/2026` e "Aplicar" levam a URL a `de=2026-11-10&ate=2026-11-20` e a uma leitura nova; início depois do fim mostra o erro e não chama a API; `?de=2026-13-45` abre nos últimos 30 dias; "Mais vendidos" com produto e unidades e a linha "Unidades vendidas desde o início da loja. Não segue o período acima."; sem vendas, "Nenhuma venda ainda."; o texto "Os números parecem errados? Refazer o relatório relê todos os pedidos. Leva alguns segundos e pode ser repetido."; clique duplo em "Refazer relatório" faz um `POST` só, e o sucesso mostra o `rebuildText` e relê o diário; 504 mostra "Pode ainda estar rodando. Atualize em instantes."; 503, "O serviço de pedidos não respondeu. Nada se perdeu. Tente de novo."; diário com 503 duas vezes mostra "As vendas do período não carregaram" e os mais vendidos continuam; mais vendidos com 503, "Os mais vendidos não carregaram"; 403, `FORBIDDEN_TEXT`)
- [x] T021 [US5] Implementar `src/features/sales/` (`api.ts`, `schemas.ts`, `summary.ts`, `components/SalesPage.tsx`, `PeriodForm.tsx` com `DateField`, `SalesSummary.tsx`, `SalesChart.tsx` com Recharts, `accessibilityLayer` e barra de 2px em `line` nos dias zerados, `TopProducts.tsx` com `DataTable`, `RebuildPanel.tsx`; `index.ts`) e a rota `src/routes/admin/vendas.tsx` (`validateSearch: salesSearchSchema`); no celular, o gráfico rola de lado dentro do bloco, aberto no dia mais recente

**Checkpoint**: vendas lidas no backoffice. Commit: `feat: mostra as vendas no backoffice`

---

## Phase 8: User Story 6 - Conferir as notificações (Priority: P3)

**Goal**: estados com contagem, tabela e importar contatos (FR-025 a FR-027)

**Independent Test**: com o servidor de e-mail parado, achar a falha em Notificações e abrir o pedido

- [x] T022 [P] [US6] Testes primeiro em `src/features/notifications/`: `schemas.test.ts` (`notificationsSearchSchema.parse({ estado: 'foo', page: 'x' })` é `{ estado: 'falhou', page: 1 }`; `NOTIFICATION_SLUGS['na-fila']` é `'PENDING'`); `api.test.ts` (`fetchNotifications('FAILED', 2)` chama `GET /admin/notifications?state=FAILED&page=1&size=20&sort=updatedAt,desc&sort=id,asc`; `fetchNotificationCount('SENT')` chama com `size=1` e devolve `totalElements`; `importContacts()` faz `POST /admin/notifications/contacts/import`); `importText` (0: "Nenhum contato novo para importar."; 1: "1 contato importado."; 5: "5 contatos importados."); `showsLastError` (verdadeiro só para `FAILED` e `PENDING`)
- [x] T023 [P] [US6] Testes primeiro: `src/features/notifications/components/NotificationsPage.test.tsx` (em `/admin/notificacoes`: "Notificações" e "E-mails de pedido para os clientes"; cinco botões, "Falhou", "Na fila", "Enviada", "Sem destinatário" e "Substituída", cada um com a contagem lida com `size=1`, e "Falhou" com `aria-pressed="true"`; cada linha com o código curto como link para `/admin/pedidos/<orderId>`, "Copiar número" com o número inteiro, o aviso "Confirmado", as falhas, o último erro `MailSendException: Connection refused: smtp:1025` em fonte mono e a data `19/11, 08:12`; escolher "Enviada" leva a URL a `estado=enviada` e tira a coluna "Último erro"; estado vazio mostra `Nenhuma notificação em "Substituída".`; o texto "\"Importar contatos\" copia os e-mails dos clientes para o serviço de avisos. Rode uma vez ao começar; ajuda só os avisos ainda na fila."; clique duplo em "Importar contatos" faz um `POST` só; o sucesso mostra o `importText` e relê as contagens; 503 mostra "O serviço de contas não respondeu. O que já foi copiado fica. Tente de novo."; 504, "Pode ainda estar rodando. Atualize em instantes."; a lista com 503 duas vezes mostra "As notificações não carregaram")
- [x] T024 [US6] Implementar `src/features/notifications/` (`api.ts`, `schemas.ts`, `components/NotificationsPage.tsx`, `StateButtons.tsx`, `ImportContactsPanel.tsx`; `index.ts`) e a rota `src/routes/admin/notificacoes.tsx` (`validateSearch: notificationsSearchSchema`)

**Checkpoint**: notificações conferidas no backoffice. Commit: `feat: mostra as notificações no backoffice`

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: jornadas, critérios de sucesso, histórias e README

- [x] T025 [P] `e2e/backoffice.spec.ts`, contra o Compose, com `waitForEmail` e `MAILPIT_URL` em `e2e/support/api.ts`: "admin cria, muda e exclui um produto" (SC-001: cria `Produto e2e <carimbo>` a `123,45`, vê o card na loja com `R$ 123,45`, muda o preço para `99,90` e vê `R$ 99,90` no detalhe, exclui e vê "Página não encontrada" no detalhe); "admin envia e entrega um pedido pago" (SC-002: `createPaidOrder`, "Marcar enviado" e "Marcar entregue" na lista, e os e-mails `Pedido <id> enviado` e `Pedido <id> entregue` chegam ao Mailpit)
- [x] T026 [P] Em `e2e/degradacao.spec.ts`, o teste `@infra o backoffice aguenta vendas e pagamento fora` (SC-007): com um pedido pago, `docker compose stop sales` e conferir que Pedidos, Produtos e Notificações abrem e Vendas mostra "As vendas do período não carregaram"; `start sales`; `stop payment` e conferir na lista "Indisponível" e "Pagamento indisponível agora" na linha do pedido; `start payment`
- [x] T027 [P] Verificações com mocks: `visitAdminScreens` em `e2e/support/screens.ts` (Pedidos, o detalhe de `DEMO_ORDERS.approved`, Produtos, Novo produto, Editar produto, Vendas e Notificações) e `/sem-acesso` em `visitAllScreens`, ambos usados por `e2e/acessibilidade.spec.ts` e `e2e/layout.spec.ts` (SC-005, SC-006; o gráfico rola dentro do bloco, e a página não); `e2e/backoffice-teclado.spec.ts`, `@mocks`, só no `desktop`: criar um produto e marcar enviado `DEMO_ORDERS.approved` só com `Tab`, `Shift+Tab`, `Enter` e `Space` (SC-005), e, em Vendas, com o foco no gráfico, a seta para a direita mostra o dia seguinte na caixa flutuante (FR-021); `e2e/separacao.spec.ts`, `@mocks`: como visitante (catálogo, produto, Entrar) e como cliente (carrinho, Meus pedidos, Conta), nenhum script recebido contém "Refazer relatório", "Importar contatos" ou "Marcar enviado"; como admin em `/admin/vendas`, algum script contém "Refazer relatório" (SC-004). Verificar: `corepack pnpm e2e:mocks`
- [x] T028 [P] Histórias no Storybook: `DataTable` (tabela e cards), `ConfirmDialog`, `DateField`, `SalesChart` com dias sem venda, `PaymentBlock` com `audience="admin"` (aprovado, recusado, falhou) e `StatusMarker` com os estados de notificação, nos dois temas. Verificar: `corepack pnpm build-storybook`
- [x] T029 README: Arquitetura (árvore com as quatro features, `AdminShell`, `routes/admin` e `/sem-acesso`); Stack (as dependências novas na tabela, com versão); Decisões ("Backoffice separado da loja no código", com o porquê das features à parte, do `beforeLoad` e de `/sem-acesso`; o `lastError` cru em Notificações; o resultado da T001); Como rodar (`admin@exemplo.com` nos mocks com os dados de demonstração); Como testar (as jornadas e verificações novas); Telas (o backoffice implementado); Roadmap

**Checkpoint**: todos os critérios de sucesso medidos. Commits: `test: cobre as jornadas do backoffice` e `docs: registra o backoffice no README`

---

## Dependencies & Execution Order

- **Setup (T001, T002)**: T001 depende só do backend no ar; T002 em paralelo.
- **Base (T003 a T007)**: depois de T002; T003 a T006 em paralelo; T007 depois de T003 (usa as datas).
- **US1 (T008, T009)** depois da Base.
- **US2 (T010 a T013)** depois da US1 e de T001.
- **US3 (T014, T015)** depois da US2 (o detalhe já existe).
- **US4 (T016 a T018)**, **US5 (T019 a T021)** e **US6 (T022 a T024)** depois da US1; podem correr em paralelo com a US2 e entre si. A US6 linka para o detalhe de pedido da US2.
- **Fim (T025 a T029)** depois de todas as user stories.

Dentro de cada fase, os testes marcados [P] podem ser escritos em paralelo, e a
implementação começa quando todos os testes da fase falham pelo motivo certo.

---

## Depois da revisão final

A revisão independente do branch achou 7 problemas importantes, corrigidos
antes do merge, e os 9 menores abaixo, deixados para depois. Nenhum impede o
trabalho do admin: pioram uma mensagem, o foco ou a manutenção.

**Mensagens**

- [x] Data digitada inválida diz "Informe a data de início." em vez de dizer que a data é inválida
- [x] "1.599" ou "1.500" (milhar sem centavos) diz "Use no máximo duas casas decimais."; a mensagem de formato serviria melhor
- [x] "Atualizar" que falha nos Mais vendidos, com dados na tela, não avisa
- [x] No detalhe, enquanto o pagamento carrega, o motivo diz "Liberado quando o pagamento for aprovado" em vez de "Consultando o pagamento"

**Telas**

- [x] Os dois "Abrir calendário" do período têm o mesmo nome; usar "Abrir calendário: De" e "Abrir calendário: Até"
- [x] O esqueleto de Mais vendidos aparece na hora, sem os 300 ms do FR-028
- [x] O 404 dentro do backoffice oferece "Ir para o catálogo"
- [x] O foco cai no body depois de cancelar um pedido ou excluir um produto na linha

**Código**

- [x] A regra "loja não importa admin" só é conferida pelo e2e; falta uma política do eslint-plugin-boundaries

## Depois da revisão de fechamento

- [ ] Confirmar um diálogo que navega ("Excluir produto" na edição, "Sair sem salvar") deixa o foco no body, porque o título da página nova ainda não existe; focar depois que a rota resolve. No Safari, o clique não foca o botão, e "Manter" também cai no body
