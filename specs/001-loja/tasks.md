---

description: "Tarefas da implementação da loja"
---

# Tasks: Loja

**Input**: Design documents from `/specs/001-loja/`

**Prerequisites**: [plan.md](plan.md) (seções "Interfaces" e "Global Constraints"), [spec.md](spec.md), o [README](../../README.md) e [`docs/backend-reference.md`](../../docs/backend-reference.md)

**Tests**: obrigatórios. Em cada fase, os testes vêm antes do código e devem
falhar antes da implementação. Textos citados entre aspas são exatos. Rodar
com `pnpm test <arquivo>`: falha pelo motivo certo antes, passa depois; ao fim
de cada fase, `pnpm lint && pnpm typecheck && pnpm test` verde.

**Organization**: Setup e Base primeiro; depois uma fase por user story, na
ordem de prioridade da spec; por fim, jornadas e verificações.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: a user story da tarefa (US1 a US7)

## Path Conventions

Código em `src/`, com o alias `@/` para `src/`. Teste unitário ou de componente
ao lado do arquivo, como `money.test.ts` junto de `money.ts`. Jornadas em `e2e/`.
Os testes de componente usam `renderWithProviders` (T017) e os handlers do MSW
de `src/mocks/`; cada tarefa que precisa de dados novos acrescenta handlers ao
`src/mocks/handlers.ts` e cenários ao `src/mocks/scenarios.ts`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: o projeto existe, compila, roda testes e confere o único risco externo

- [X] T001 Criar o projeto com `pnpm create vite` (template `react-ts`) na raiz do repositório, preservando `README.md`, `docs/`, `specs/` e `.gitignore`; `tsconfig` com `strict`, `noUncheckedIndexedAccess` e alias `@/*`; `vite.config.ts` com o plugin do TanStack Router (rotas em `src/routes`, árvore gerada em `src/routeTree.gen.ts`), `server.port` 5173 e `strictPort`; Tailwind e `shadcn init` (estilo padrão, CSS em `src/app/styles.css`, componentes em `src/shared/ui`); `@fontsource/ibm-plex-sans` (400, 500, 600), `@fontsource/ibm-plex-sans-condensed` (700) e `@fontsource/ibm-plex-mono` (400, 500); `lucide-react`; `.env.example` com `VITE_API_URL=http://localhost:8080` e `VITE_MOCKS=false`; `.gitignore` com `node_modules`, `dist`, `storybook-static`, `playwright-report`, `test-results`. Verificar: `pnpm dev` abre em `http://localhost:5173` e `pnpm build` termina sem erro
- [x] T002 Conferir o CORS nos erros do próprio gateway (§11, item 20), com o Compose do backend no ar: `curl -i -H "Origin: http://localhost:5173" http://localhost:8080/nao-existe` (404 do gateway) e, depois de `docker compose stop catalog` no repositório do backend, `curl -i -H "Origin: http://localhost:5173" http://localhost:8080/products` (503 do gateway); em seguida `docker compose start catalog`. Passa se as duas respostas trazem `Access-Control-Allow-Origin: http://localhost:5173`. Se faltar, abrir a correção no repositório do backend (fora deste plano) antes da Phase 3, e registrar o resultado no README, seção "Estados de tela"
- [X] T003 [P] ESLint (flat config) com `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y` e `eslint-plugin-boundaries`, com três regras: uma feature só importa outra por `@/features/<nome>` (o `index.ts`); `src/shared` não importa de `src/features` nem de `src/app`; `src/features` não importa de `src/routes`. Prettier com `singleQuote`, `semi: false`, `printWidth` 100. Scripts `lint`, `format`, `typecheck` (`tsc --noEmit`). Verificar: um arquivo temporário em `src/features/orders/` que importa `@/features/cart/api` faz `pnpm lint` falhar com a regra de fronteira; apagar o arquivo
- [X] T004 [P] Vitest com `jsdom`, `@testing-library/react`, `@testing-library/user-event` e `@testing-library/jest-dom`; `src/test/setup.ts` liga o servidor do MSW (`src/mocks/server.ts`, `onUnhandledRequest: 'error'`), reseta handlers, `localStorage`, `sessionStorage` e o `QueryClient` entre testes; `src/mocks/handlers.ts` exporta `handlers` (vazio por enquanto) e `src/mocks/scenarios.ts` exporta um objeto de cenários nomeados; `src/mocks/browser.ts` liga o worker só com `VITE_MOCKS=true`. Teste `src/test/smoke.test.ts`: `expect(1 + 1).toBe(2)`. Verificar: `pnpm test` passa
- [X] T005 [P] Storybook para `react-vite` com `msw-storybook-addon` usando `src/mocks/handlers.ts`, o CSS de `src/app/styles.css` e um seletor na barra que troca `data-theme` entre `light` e `dark`. Verificar: `pnpm build-storybook` termina sem erro
- [X] T006 [P] Playwright com os projetos `desktop` (1280 × 800) e `celular` (360 × 740, `isMobile`), `baseURL` `http://localhost:5173` e `webServer` `pnpm dev`; `e2e/support/api.ts` com `createCustomer(request): Promise<{ email: string; password: string; name: string }>` (cadastro direto em `POST http://localhost:8080/auth/register` com e-mail único por execução) e `loginThroughUi(page, credentials)`. Teste `e2e/smoke.spec.ts`: a página inicial responde 200. Verificar: `pnpm exec playwright test e2e/smoke.spec.ts`
- [X] T007 `.github/workflows/ci.yml` em `push` e `pull_request`: pnpm com cache, `pnpm install --frozen-lockfile`, `lint`, `typecheck`, `test`, `build` e `build-storybook`. O Playwright fica fora do CI porque precisa do Compose do backend; o README registra isso na T045

**Checkpoint**: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` verde. Commit sugerido: `chore: cria o projeto da loja com lint, testes e CI`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tudo o que toda tela usa: tokens, tema, utilitários, cliente HTTP, sessão, Query, design system e casca

**⚠️ CRITICAL**: nenhuma user story começa antes desta fase

- [X] T008 [P] Testes primeiro em `src/shared/lib/`: `money.test.ts` (`formatMoney(1234.56)` é `'R$ 1.234,56'`; `formatMoney(100)` é `'R$ 100,00'`; `toCents(0.1 + 0.2)` é 30); `dates.test.ts` (`formatDateTime('2026-11-18T17:32:05Z')` é `'18/11/2026, 14:32'`; o mesmo instante com `.123Z`, `.123456Z` e `.123456789Z` dá o mesmo texto; `formatDayTime('2026-11-18T17:32:05Z')` é `'18/11, 14:32'`); `ids.test.ts` (`shortId('3f9a2c1e-7b0d-4c1a-9e2f-51d0a8c4b7e3')` é `'3f9a2c1e'`; `extractUuids` tira os dois ids de `'Cart contains products that are no longer available: <id1>, <id2>'`); `storage.test.ts` (com `localStorage.getItem` lançando, `localStore.get` devolve `null` e `set` não lança); `useDelayedFlag.test.ts` (com timers falsos: `false` em 299 ms, `true` em 300 ms, volta a `false` quando `active` vira `false`). Depois, implementar `money.ts`, `dates.ts`, `ids.ts`, `storage.ts` e `useDelayedFlag.ts` com as assinaturas do plano
- [X] T009 [P] Tokens e tema. Teste primeiro: `src/shared/theme/theme.test.ts` (`resolveTheme('system', true)` é `'dark'`; `setThemePreference('dark')` grava `'dark'` em `orderflow.theme` e põe `data-theme="dark"` no `<html>`; valor inválido guardado vira `'system'`) e `src/shared/theme/themeBoot.test.ts` (lê o `<script id="theme-boot">` do `index.html`, roda no jsdom com `orderflow.theme` igual a `'dark'` e confere `data-theme="dark"`; com `'system'` e `matchMedia('(prefers-color-scheme: dark)')` verdadeiro, também `'dark'`). Depois: `src/app/styles.css` com os tokens do README como variáveis CSS (claro em `:root`, escuro em `[data-theme='dark']`, incluindo `success-*`, `info-*`, `warning-*`, `danger-*`, `disabled`, `shadow-float`, `overlay`, `raised`, `on-accent` e uma variável por cor de status, `--status-<chave>`), mapeados no tema do Tailwind; base de 16px em Plex Sans; foco com `outline: 2px solid var(--accent)` e `outline-offset: 2px`; `prefers-reduced-motion` desliga transformações e animações; `src/shared/theme/theme.ts` com a interface do plano; o script `theme-boot` inline no `<head>` do `index.html`
- [X] T010 Testes primeiro em `src/shared/api/`: `failure.test.ts` (erro do axios com resposta 503 e corpo `ErrorResponse` vira `{ kind: 'http', status: 503, ... }`; sem resposta e `code` `'ERR_NETWORK'` vira `{ kind: 'network' }`; `'ECONNABORTED'` vira `{ kind: 'timeout' }`; `isTransient` é verdadeiro para rede, tempo esgotado, 503 e 504 e falso para 400, 401, 404 e 409) e `client.test.ts`, com MSW (`isPublicRequest` é verdadeiro para `POST /auth/login`, `GET /products?page=0` e `GET /products/<id>`, e falso para `POST /products` e `GET /cart`; com ganchos instalados, requisição pública sai sem `Authorization` e protegida sai com `Bearer <token>`; 401 numa protegida chama `handleUnauthorized` e, com `'retry'`, repete uma vez com o token novo; dois 401 seguidos rejeitam sem terceira chamada; 401 em `/auth/*` não chama `handleUnauthorized`; com `noRetryAfterRefresh: true`, o 401 chama `handleUnauthorized` e rejeita sem repetir). Depois: `types.ts`, `failure.ts` e `client.ts` com as interfaces do plano
- [X] T011 Teste primeiro: `src/shared/api/connection.test.ts`, com MSW e timers falsos: uma falha de rede põe `useConnectionStatus` em `'offline'`; um 503 não muda o status; com `'offline'`, `GET /products?page=0&size=1` sai a cada 10 s; quando ele responde 200, o status volta a `'online'` e os ouvintes de `onReconnect` são chamados uma vez. Depois, implementar `connection.ts` e ligá-lo ao interceptor de resposta de `client.ts`
- [X] T012 Testes primeiro: `src/features/auth/session.test.ts`, com MSW, `localStorage` limpo e um `navigator.locks` falso que roda os pedidos em fila: `signIn` grava o refresh em `orderflow.refresh` e mantém o access só em memória; `getSession` tira `userId` de `sub` e `role` de `roles[0]`; `initSession` com refresh guardado chama `/auth/refresh` e troca os dois tokens; `refreshSession` com 401 apaga o refresh e devolve `'expired'`; com 503, devolve `'unavailable'`, mantém o refresh e não grava `orderflow.refresh-uncertain-at`; com 504 ou erro de rede, devolve `'uncertain'` e grava a marca; uma nova chamada em menos de 5000 ms devolve `'uncertain'` sem requisição; depois de 5000 ms, envia uma vez com o mesmo refresh; duas chamadas simultâneas na mesma aba fazem uma requisição só; quando outra aba troca o refresh antes de esta pegar a trava, a requisição sai com o refresh novo; um evento `storage` que apaga `orderflow.refresh` zera a sessão desta aba; `signOut` faz `POST /auth/logout` com o refresh e sem `Authorization` e limpa memória e storage mesmo se a chamada falhar. Depois: `src/features/auth/api.ts` (`register`, `login`, `refreshTokens`, `logout`) e `session.ts` com a interface do plano; sem `navigator.locks`, só a promise compartilhada
- [X] T013 Testes primeiro: `src/features/auth/interceptors.test.ts` (`ensureFreshAccess` renova quando o access vence em menos de 30 s; `handleUnauthorized` devolve `'retry'` com `'refreshed'`, chama os ouvintes de `onSessionEnded` e devolve `'fail'` com `'expired'`, e devolve `'fail'` sem encerrar a sessão com `'unavailable'` ou `'uncertain'`) e `guards.test.ts` (`sanitizeReturnTo('/carrinho')` é `'/carrinho'`; `'//evil.example'`, `'https://evil.example'`, `'/entrar'`, `'/criar-conta?x=1'`, `undefined` e `42` viram `'/'`; `homeFor` de admin é `'/'`; de cliente com `'/carrinho'` é `'/carrinho'`; `requireCustomer` sem sessão lança redirect para `/entrar?volta=<href>`; com admin, para `/`). Depois: `interceptors.ts` (chama `installAuthHooks`), `guards.ts` e `src/features/auth/index.ts` exportando a interface do plano
- [X] T014 Teste primeiro: `src/app/queryClient.test.ts`: uma consulta que falha com 503 e depois responde 200 é repetida uma vez, 1000 ms depois, e termina com dados; com 400, não repete; uma mutação com 503 não repete; `refetchOnWindowFocus` é falso por padrão. Depois: `src/app/queryClient.ts` com `createQueryClient()` (`retry` só para `isTransient` e no máximo 1, `retryDelay` 1000, `staleTime` 30 000, mutações sem `retry`) e `onReconnect` chamando `invalidateQueries`
- [X] T015 [P] Testes primeiro em `src/shared/ui/`: `Button.test.tsx` (`primary`, `secondary` e `danger` com as classes dos tokens; `pending` desativa, mostra o marcador girando e mantém o rótulo); `status.test.ts` (`orderStatusView` e `paymentStatusView` devolvem rótulo, cor e vazado exatamente como a tabela de status do README; `PENDING` de pedido é `'Pendente'` vazado; `DECLINED` é `'Recusado'`); `StatusMarker.test.tsx` (o rótulo sempre aparece como texto); `Field.test.tsx` (com `error`, o controle tem `aria-invalid="true"` e `aria-describedby` com os ids da dica e do erro); `Note.test.tsx` (`tone="danger"` usa `role="alert"`, os outros `role="status"`). Depois: `shadcn add button input label select sheet sonner`; `Button`, `StatusMarker`, `status.ts`, `Note`, `Field`, `Skeleton`, cada um com história em `*.stories.tsx` nos dois temas
- [X] T016 [P] Testes primeiro em `src/shared/ui/`: `ErrorBlock.test.tsx` (mostra título e texto; "Tentar de novo" chama `onRetry`; com `prominent`, o botão é `primary`; senão, `secondary`); `Pager.test.tsx` ("Anterior" desativado na página 1; "Próxima" desativado na última; o texto é `Página 1 de 8`; tem `aria-label` vindo de `label`); `QuantityControl.test.tsx` (botões com nome "Diminuir" e "Aumentar"; "Diminuir" desativado no mínimo; o valor fica num `<output>`). Depois: `ErrorBlock`, `Pager`, `QuantityControl`, `PageHeader` e `Toaster` (Sonner embaixo à direita; abaixo de 640px, embaixo e no centro; 4000 ms), com histórias
- [X] T017 Testes primeiro: `src/app/AppShell.test.tsx`, com `renderWithProviders`: no desktop, o topo mostra "OrderFlow", "Catálogo", "Pedidos", "Conta" e o botão de tema; com `matchMedia` de 360px, aparece "Menu" e não aparecem os links soltos; "Menu" abre um painel com "Catálogo", "Meus pedidos", "Conta" e o grupo "Tema" (Sistema, Claro, Escuro), e Esc fecha; escolher "Escuro" põe `data-theme="dark"`; com conexão `'offline'`, aparece "Sem conexão com o servidor. A página tenta de novo sozinha."; uma rota que não existe mostra "Página não encontrada", "O endereço pode estar errado, ou o que você procura não existe mais." e o link "Ir para o catálogo". Depois: `src/app/router.tsx` (contexto `{ queryClient }`, `defaultNotFoundComponent`), `src/routes/__root.tsx` com `AppShell` (`TopBar`, `MobileMenu` com o `Sheet` do topo, `ConnectionBanner`, `Toaster`, `<Outlet />`), `src/main.tsx` (`initSession`, `installSessionInterceptors`, MSW opcional, render) e `src/test/render.tsx` com `renderWithProviders(ui, { route?: string; session?: Session | null; width?: number })`

**Checkpoint**: casca navegável com tema, Menu e "Página não encontrada". Commit sugerido: `feat: cria a base da loja com sessão, tema e design system`

---

## Phase 3: User Story 1 - Ver o catálogo e o produto (Priority: P1) 🎯 MVP

**Goal**: visitante vê o catálogo em páginas, ordena e abre o detalhe (FR-001 a FR-004)

**Independent Test**: sem login, trocar ordenação e página e abrir um produto

- [X] T018 [P] [US1] Testes primeiro: `src/features/catalog/schemas.test.ts` (`catalogSearchSchema.parse({ page: 'abc', sort: 'xyz' })` é `{ page: 1, sort: 'novos' }`; `page: -1` e `page: 0` viram 1; `page: '3'` vira 3; `sortParams('menor-preco')` é `['price,asc', 'id,asc']` e os outros três como no plano) e `api.test.ts` (`fetchProducts({ page: 2, sort: 'menor-preco' })` chama `GET /products?page=1&size=12&sort=price,asc&sort=id,asc` sem `Authorization`)
- [X] T019 [P] [US1] Testes primeiro: `src/features/catalog/components/ProductCard.test.tsx` (nome como link para `/produtos/<id>`; descrição com no máximo duas linhas; com `description: null`, o espaço da descrição continua lá (`data-empty`); preço `R$ 279,90`; o quadro mostra a primeira palavra do nome; a ação recebida por `action` aparece embaixo); `CatalogPage.test.tsx` (12 cards da primeira página; "Ordenar por" com "Mais novos", "Menor preço", "Maior preço" e "Nome, de A a Z"; trocar para "Menor preço" leva a URL a `sort=menor-preco` sem `page`; resposta em menos de 300 ms não mostra esqueleto; demora maior mostra seis cards de esqueleto; 503 duas vezes mostra "Os produtos não carregaram" com "Tentar de novo" cheio; lista vazia mostra "Nenhum produto ainda"; ao trocar de página, os cards anteriores ficam na tela, esmaecidos e com `aria-busy="true"`, até a página nova chegar); `ProductDetailPage.test.tsx` (quadro grande, nome, preço, descrição inteira, `QuantityControl` começando em 1 e a ação recebida; produto 404 mostra "Página não encontrada")
- [X] T020 [US1] Implementar `src/features/catalog/` (`api.ts`, `schemas.ts`, `hooks/useProducts.ts`, `hooks/useProduct.ts`, `components/ProductPlate.tsx`, `ProductCard.tsx`, `CatalogPage.tsx`, `CatalogSkeleton.tsx`, `ProductDetailPage.tsx`, `index.ts`) e as rotas `src/routes/(loja)/index.tsx` (`validateSearch: catalogSearchSchema`, `loader` com `ensureQueryData`) e `src/routes/(loja)/produtos.$productId.tsx`; no celular, card deitado (quadro de 96px à esquerda); no tablet, duas colunas; no computador, três; handlers do MSW com 30 produtos, alguns sem descrição

**Checkpoint**: catálogo e detalhe funcionam sem login. Commit sugerido: `feat: mostra o catálogo e o detalhe do produto`

---

## Phase 4: User Story 2 - Criar conta, entrar e sair (Priority: P1)

**Goal**: cadastro, login, sessão que sobrevive e sair (FR-005 a FR-011)

**Independent Test**: cadastrar, recarregar, abrir outra aba e sair

- [X] T021 [P] [US2] Testes primeiro: `src/features/auth/components/LoginPage.test.tsx` (envia e-mail e senha, entra e vai para `homeFor`; 401 mostra um aviso só, "E-mail ou senha não conferem.", sem marcar campo; `motivo=carrinho` mostra "Entre para adicionar o produto ao carrinho. Ele entra assim que você entrar."; `motivo=sessao` mostra "Sua sessão terminou. Entre de novo para continuar de onde parou."; o link "Criar conta" leva `volta` e `motivo` junto; o botão "Entrar" fica desativado durante o envio; 503 mostra "O serviço de contas não respondeu. Tente de novo em instantes."); `RegisterPage.test.tsx` (envio com nome vazio, e-mail `ana@exemplo` e senha `1234` mostra os três erros juntos: "Informe seu nome.", "Escreva o e-mail completo, como nome@exemplo.com." e "A senha precisa de pelo menos 8 caracteres."; senha com mais de 72 bytes em UTF-8 mostra "A senha passou do tamanho aceito."; 409 mostra no e-mail "Este e-mail já tem conta. Entre ou use outro e-mail."; um 400 com chave desconhecida mostra "Não deu para criar a conta. Confira os dados e tente de novo." e nunca a `message` da API; sucesso chama `/auth/login` com os mesmos dados e vai para `volta`)
- [X] T022 [P] [US2] Testes primeiro: `src/app/sessionEnded.test.tsx` (quando a sessão acaba em `/carrinho`, a loja vai para `/entrar?motivo=sessao&volta=%2Fcarrinho`) e casos novos em `AppShell.test.tsx` (com sessão de cliente, o topo e o Menu mostram "Sair"; "Sair" leva ao catálogo e mostra o toast "Você saiu da conta"; um evento `storage` que apaga o refresh troca "Sair" por "Entrar"; admin conectado não vê "Pedidos" nem "Carrinho")
- [X] T023 [US2] Implementar `src/features/auth/schemas.ts` (`authSearchSchema`, `registerSchema` com os textos de T021), `components/LoginPage.tsx`, `components/RegisterPage.tsx`, as rotas `src/routes/(loja)/entrar.tsx` e `criar-conta.tsx`, "Sair" e "Entrar" no `TopBar` e no `MobileMenu`, e o `onSessionEnded` ligado ao router em `src/app/router.tsx`

**Checkpoint**: conta criada, sessão sobrevive a recarregar, "Sair" funciona. Commit sugerido: `feat: cria conta, entrada e saída da loja`

---

## Phase 5: User Story 3 - Montar o carrinho (Priority: P1)

**Goal**: adicionar, mudar quantidade, remover, contagem no topo e intenção que sobrevive ao login (FR-012 a FR-014, FR-016)

**Independent Test**: adicionar dois produtos, mudar a quantidade de um, remover o outro e conferir o total

- [X] T024 [P] [US3] Testes primeiro: `src/features/cart/api.test.ts` (`fetchCart` com 404 devolve `{ items: [], total: 0 }`; `addCartItem` faz `POST /cart/items` com `{ productId, quantity }`; `setCartItemQuantity` faz `PUT /cart/items/<id>` com `{ quantity }`; as três mutações saem com `noRetryAfterRefresh: true`) e `hooks.test.tsx` (`useCartCount` soma as quantidades; qualquer erro numa mutação invalida `['cart']`; um 401 num `PUT` seguido de refresh bem-sucedido não repete o `PUT` e relê `GET /cart`); `addIntent.test.ts` (`rememberAddIntent` grava em `orderflow.add-intent` no `sessionStorage`; `takeAddIntent` devolve e apaga)
- [X] T025 [P] [US3] Testes primeiro: `src/features/cart/components/AddToCartButton.test.tsx` (sem sessão, guarda a intenção e vai para `/entrar?motivo=carrinho&volta=<href atual>`; com sessão de cliente, faz um `POST` só mesmo com clique duplo; na variante `detail`, mostra "Adicionado ao carrinho" com o link "Ver carrinho"; na variante `card`, mostra o toast "<nome> adicionado ao carrinho" com a ação "Ver carrinho"; para admin, não renderiza nada); `ResumeAddIntent.test.tsx` (com intenção guardada e sessão de cliente, faz o `POST` uma vez e mostra o toast); `CartPage.test.tsx` (cada linha com miniatura, nome, "R$ 489,90 cada", `QuantityControl` com "Diminuir" desativado em 1, subtotal e "Remover"; mudar a quantidade faz `PUT` com o valor novo; o total vem do servidor; carrinho vazio mostra "Seu carrinho está vazio" e "Ver catálogo"; com largura de 360px, total e "Finalizar compra" ficam no `CartTotalBar` fixo); caso novo em `AppShell.test.tsx` (o topo mostra a soma das quantidades do carrinho)
- [X] T026 [US3] Implementar `src/features/cart/` (`api.ts`, `addIntent.ts`, `hooks/`, `components/AddToCartButton.tsx`, `ResumeAddIntent.tsx`, `CartPage.tsx`, `CartLine.tsx`, `CartTotalBar.tsx`, `index.ts`); rota `src/routes/(loja)/carrinho.tsx` com `beforeLoad` chamando `requireCustomer`; nas rotas do catálogo e do detalhe, `AddToCartButton` passado como `action`; `ResumeAddIntent` montado no `AppShell`; contagem no `TopBar` e no Menu; handlers do MSW com carrinho em memória

**Checkpoint**: carrinho completo, com a intenção sobrevivendo ao login. Commit sugerido: `feat: monta o carrinho da loja`

---

## Phase 6: User Story 4 - Finalizar e confirmar a compra (Priority: P1)

**Goal**: finalizar, itens fantasma, finalizar incerto, revisão com aviso de preço, confirmar e cancelar (FR-015, FR-017 a FR-022)

**Independent Test**: finalizar, confirmar na revisão e chegar ao pedido; repetir cancelando

- [X] T027 [P] [US4] Testes primeiro: `src/features/orders/priceSnapshot.test.ts` (salvar e ler em `orderflow.price-snapshot.<id>`; cópia com mais de 7 dias volta `null` e é apagada; `comparePrices` sem mudança é `null`; com um preço diferente, lista o item com `before` e `after` e os dois totais; `0.1 + 0.2` contra `0.3` conta como igual); `rules.test.ts` (`canCustomerCancel` é verdadeiro para `PENDING` e para `CONFIRMED` com pagamento `DECLINED`; falso para `CONFIRMED` com pagamento `null`, `PENDING`, `APPROVED` ou `FAILED`, e para `SHIPPED`, `DELIVERED` e `CANCELLED`); `api.test.ts` (`findRecentPendingOrder(t)` chama `GET /orders?page=0&size=1` e devolve o pedido se ele está `PENDING` e foi criado em `t - 5000` ou depois; senão, `null`)
- [X] T028 [P] [US4] Testes primeiro: `src/features/orders/hooks/useOrderTransition.test.tsx`: `confirm` com 200 dá `'done'`; com 504 e releitura `PENDING`, `'still-pending'`; com 504 e releitura `CONFIRMED`, `'already-confirmed'`; com 409, relê e reflete o status lido; `cancel` com 504 e releitura `CANCELLED` dá `'already-cancelled'`; erro sem releitura possível dá `'failed'`; nenhum caso repete a transição sozinho
- [X] T029 [P] [US4] Testes primeiro: `src/features/cart/hooks/useCheckout.test.tsx`: sucesso salva a cópia de preços do carrinho, zera `['cart']` e vai para `/pedidos/<id>`; 409 com dois ids na `message` faz `DELETE` dos dois, `status` vira `'phantoms-removed'`, `removedCount` vira 2 e não há segundo checkout; 504 deixa `status` `'uncertain'` e `locked` verdadeiro; com 504 e `GET /cart` 404, abre o pedido de `findRecentPendingOrder`; 503 `Service unavailable: catalog` não trava; o botão não envia duas vezes. Casos novos em `CartPage.test.tsx`: com itens removidos, "2 itens saíram do catálogo e foram tirados do carrinho. Confira e finalize de novo."; com `'uncertain'`, quantidade e "Remover" desativados, o aviso "Não sabemos se o pedido foi criado. Tente de novo sem mudar o carrinho: se ele já existe, você recebe o mesmo pedido." e o botão "Tentar de novo"; com 503 do catálogo, "O catálogo não respondeu. Nada foi criado. Tente de novo."
- [X] T030 [P] [US4] Testes primeiro: `src/features/orders/components/ReviewView.test.tsx`: título "Revise e confirme", "Pedido 7d21c0f4" em mono, "Pendente" vazado, itens com o preço congelado, total e "Nada foi cobrado ainda. A cobrança começa quando você confirma."; com cópia de preços diferente, o aviso "O Monitor 27" 165 Hz baixou de R$ 1.649,00 para R$ 1.599,00 desde que você o pôs no carrinho. O total abaixo já usa o preço novo.", a linha "O total passou de R$ 1.828,80 para R$ 1.778,80." e o preço antigo riscado no item; sem cópia, nenhum aviso; "Confirmar compra" é o único botão cheio; com `'still-pending'`, "A confirmação não chegou. Conferimos: o pedido continua pendente, e nada foi cobrado. Você pode confirmar de novo."; com `'already-confirmed'`, a tela passa ao pedido com "A resposta demorou, mas o pedido foi confirmado. O pagamento já está sendo processado."; "Cancelar pedido" cancela e mostra o toast "Pedido cancelado"; a 360px, total e "Confirmar compra" ficam na barra fixa e "Cancelar pedido" fica no fim da lista
- [X] T031 [US4] Implementar `useCheckout`, `parsePhantomIds` e `isCheckoutUncertain` em `src/features/cart/`; `src/features/orders/` (`api.ts`, `priceSnapshot.ts`, `rules.ts`, `hooks/useOrder.ts`, `hooks/useOrderTransition.ts`, `components/OrderPage.tsx`, `ReviewView.tsx`, `PriceChangeNote.tsx`, `index.ts`); rota `src/routes/(loja)/pedidos.$orderId.tsx` com `requireCustomer`, `loader` e 404 virando "Página não encontrada"; `OrderPage` mostra `ReviewView` em `PENDING` e apaga a cópia de preços nos demais status; cenários do MSW `checkout504`, `checkout504CartGone`, `checkoutPhantoms`, `checkoutCatalog503`, `confirm504Pending` e `confirm504Confirmed`

**Checkpoint**: compra em dois passos completa, com as falhas tratadas. Commit sugerido: `feat: finaliza e confirma a compra em dois passos`

---

## Phase 7: User Story 5 - Acompanhar o pedido e o pagamento (Priority: P2)

**Goal**: pedido com etapas, itens, "Copiar número" e pagamento que se atualiza sozinho (FR-023 a FR-027, FR-020)

**Independent Test**: confirmar e ver "Processando" virar "Aprovado"; com cenários do MSW, recusado, falhou, sem resposta e indisponível

- [X] T032 [P] [US5] Testes primeiro: `src/features/payments/schedule.test.ts` (`pollDelay`: 0 → 1000, 14 999 → 1000, 15 000 → 3000, 59 999 → 3000, 60 000 → `false`); `declineText.test.ts` (`'insufficient_funds'` → `'saldo insuficiente'`; código desconhecido e `null` → `'o banco não informou o motivo'`); `usePayment.test.tsx`, com timers falsos (pedido `PENDING` não consulta; `CONFIRMED` com 404 e depois `APPROVED` passa de `'processing'` a `'approved'` e para; 60 s de `PENDING` dão `'no-answer'` sem novas consultas; `checkAgain` recomeça o ciclo; 503 duas vezes dá `'unavailable'`; `CANCELLED` com 404 dá `'no-payment'` com uma consulta só)
- [X] T033 [P] [US5] Testes primeiro: `src/features/payments/components/PaymentBlock.test.tsx` (um caso por `PaymentView`, com os textos do mockup: "Processando" com marcador girando e "Atualiza sozinho. Costuma levar alguns segundos."; "Aprovado" com "Pago em <data>."; "Recusado" com "O banco recusou a cobrança: saldo insuficiente. O pedido não foi pago." e "Cancelar pedido"; "Falhou" com "Não foi possível concluir o pagamento. Confira o extrato antes de comprar de novo: a cobrança pode ter acontecido."; "Sem resposta ainda" com "O pedido está confirmado. A resposta do pagamento está demorando mais que o normal." e "Verificar de novo"; "Indisponível agora" com "Não deu para consultar o pagamento. O pedido continua confirmado." e "Tentar de novo"; "Sem pagamento"); `src/features/orders/components/OrderView.test.tsx` (título "Pedido 3f9a2c1e", "Feito em 18/11/2026, 14:32", número inteiro em mono; "Copiar número" chama `navigator.clipboard.writeText` com o número inteiro e mostra o toast "Número copiado"; `OrderSteps` marca o passo atual com `aria-current="step"`; pedido cancelado mostra "Cancelado" sem etapas; confirmado sem recusa mostra "Pedidos confirmados não podem ser cancelados pela loja."; item sem link para o produto; o evento `focus` da janela relê o pedido; a 360px, o pagamento vem antes dos itens e as etapas ficam na vertical)
- [X] T034 [US5] Implementar `src/features/payments/` (`api.ts`, `schedule.ts`, `declineText.ts`, `hooks/usePayment.ts`, `components/PaymentBlock.tsx`, `index.ts`) e, em `src/features/orders/`, `OrderView.tsx`, `OrderSteps.tsx`, `OrderItems.tsx` e `CopyOrderNumber.tsx`; `useOrder` com `refetchOnWindowFocus: true`; "Cancelar pedido" no bloco de pagamento recusado usa `useOrderTransition('cancel')`; cenários do MSW `paymentDeclined`, `paymentFailed`, `paymentForever`, `payment503` e `paymentLate`

**Checkpoint**: pedido acompanha o pagamento sozinho. Commit sugerido: `feat: acompanha o pedido e o pagamento`

---

## Phase 8: User Story 6 - Ver meus pedidos (Priority: P2)

**Goal**: lista paginada que abre cada pedido (FR-028, FR-029)

**Independent Test**: com três pedidos, paginar e abrir cada um

- [X] T035 [P] [US6] Testes primeiro: `src/features/orders/components/OrdersListPage.test.tsx`: cada linha com "7d21c0f4" em mono, "20/11, 10:14", "Monitor 27" 165 Hz e mais 1 item" ("item" no singular, "itens" no plural), o status e o total; a linha inteira é um link para `/pedidos/<id>`; 10 por página, com a página na URL e `Pager` rotulado "Páginas de pedidos"; ao trocar de página, a lista anterior fica esmaecida até a nova chegar; sem pedidos, "Você ainda não fez nenhum pedido", "Os pedidos aparecem aqui assim que você finaliza uma compra." e "Ver catálogo"; a 360px, a tabela vira lista
- [X] T036 [US6] Implementar `OrdersListPage.tsx`, `OrderRow.tsx` e `hooks/useOrders.ts` em `src/features/orders/` e a rota `src/routes/(loja)/pedidos.index.tsx` (`requireCustomer`, `validateSearch` com `page` a partir de 1, corrigindo valores inválidos)

**Checkpoint**: Meus pedidos lista e abre pedidos. Commit sugerido: `feat: lista os pedidos do cliente`

---

## Phase 9: User Story 7 - Manter a conta (Priority: P3)

**Goal**: trocar nome, e-mail e senha separadamente (FR-030)

**Independent Test**: trocar os três e entrar com o e-mail e a senha novos

- [X] T037 [P] [US7] Testes primeiro: `src/features/account/components/AccountPage.test.tsx`: carrega `GET /users/<sub>`; três formulários, cada um com seu botão ("Salvar nome", "Salvar e-mail", "Trocar senha"); "Salvar nome" faz só `PUT /users/<id>/name` e mostra o toast "Nome salvo"; a dica do e-mail é "Vale na hora: o próximo login usa o e-mail novo, e os avisos de pedido vão para ele."; 409 no e-mail mostra "Este e-mail já tem conta. Entre ou use outro e-mail."; a dica da senha é "Mínimo de 8 caracteres. Aparelhos já conectados continuam conectados."; senha curta mostra o erro sem chamar a API; "Sair" encerra a sessão
- [X] T038 [US7] Implementar `src/features/account/` (`api.ts`, `schemas.ts` reaproveitando as regras de `registerSchema` pelo `index.ts` do `auth`, `components/AccountPage.tsx`, `index.ts`) e a rota `src/routes/(loja)/conta.tsx` com `requireCustomer`

**Checkpoint**: Conta funciona. Commit sugerido: `feat: permite manter a conta`

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: jornadas reais, critérios de sucesso medidos e documentação

- [X] T039 [P] Histórias do Storybook para os estados das telas, nos dois temas: `PaymentBlock` (sete visões), `CartPage` (vazio, itens removidos, finalizar incerto), `ReviewView` (preço mudou, confirmação que não chegou), `CatalogPage` (esqueleto, erro), `OrdersListPage` (vazia) e `ConnectionBanner`, todas com os cenários do MSW. Verificar: `pnpm build-storybook`
- [x] T040 [P] `e2e/compra.spec.ts` (SC-001, SC-003), nos projetos `desktop` e `celular`, contra o Compose: criar conta pela tela, adicionar dois produtos, mudar uma quantidade, finalizar, ver a revisão, confirmar e ver "Aprovado" em até 3000 ms depois do clique; no `desktop`, a mesma jornada só com teclado (`Tab`, `Shift+Tab`, `Enter`, `Space`), parte do SC-005
- [x] T041 [P] `e2e/sessao.spec.ts` (SC-002, FR-007, FR-010): duas páginas no mesmo contexto, cada uma com `page.clock.install()`; três vezes, avançar 16 minutos nas duas e navegar em cada uma; as duas continuam com "Sair"; recarregar mantém a sessão; "Sair" numa página faz a outra mostrar "Entrar"
- [x] T042 [P] `e2e/degradacao.spec.ts` (SC-004), marcado `@infra` e fora da execução padrão: com `BACKEND_DIR` apontando para o repositório do backend, `docker compose stop catalog` e conferir que Meus pedidos e um pedido abrem; `docker compose start catalog`; `docker compose stop payment` e conferir "Indisponível agora" no bloco de pagamento com o resto do pedido na tela; `docker compose start payment`
- [X] T043 [P] `e2e/acessibilidade.spec.ts` (SC-005), com `@axe-core/playwright` nas tags WCAG 2.2 AA: catálogo, detalhe, Entrar, Criar conta, carrinho, revisão, pedido, Meus pedidos e Conta, nos dois temas, sem violação `serious` nem `critical`; e `e2e/layout.spec.ts` (SC-006): as mesmas telas a 360px com `document.scrollingElement.scrollWidth` igual a `clientWidth`
- [x] T044 Lighthouse CI (SC-007, SC-008): `lighthouserc.json` com o preset `mobile` (4G simulado) em `pnpm build && pnpm preview` contra o Compose, na URL `/`, com asserções `largest-contentful-paint` ≤ 2500 e `cumulative-layout-shift` < 0.1; script `pnpm lhci`. Verificar: `pnpm lhci` passa
- [X] T045 README: linha de estado; como rodar (`pnpm install`, `.env`, `pnpm dev`, `VITE_MOCKS=true` para trabalhar sem o backend); scripts; pré-requisitos das jornadas (Compose do backend, `BACKEND_DIR` para `@infra`); por que o Playwright fica fora do CI; resultado da T002; o limite dos navegadores sem Web Locks; "Em aberto" com o deploy

**Checkpoint**: todos os critérios de sucesso medidos. Commit sugerido: `test: cobre as jornadas e os critérios de sucesso da loja`

---

## Dependencies & Execution Order

- **Setup (T001 a T007)**: T001 primeiro; T002 depende só do backend no ar; T003 a T006 em paralelo depois de T001; T007 depois de T003 e T004.
- **Base (T008 a T017)**: T008 e T009 em paralelo; T010 depois de T008; T011 depois de T010; T012 depois de T010; T013 depois de T012; T014 depois de T010; T015 e T016 depois de T009; T017 por último.
- **US1 (T018 a T020)** depois da Base.
- **US2 (T021 a T023)** depois da Base; pode correr junto com a US1.
- **US3 (T024 a T026)** depois da US1 (o botão entra no card) e da US2 (a intenção volta pelo login).
- **US4 (T027 a T031)** depois da US3.
- **US5 (T032 a T034)** depois da US4 (o pedido nasce da compra).
- **US6 (T035, T036)** e **US7 (T037, T038)** depois da US2; podem correr em paralelo com a US4 e a US5.
- **Fim (T039 a T045)** depois de todas as user stories.

Dentro de cada fase, os testes marcados [P] podem ser escritos em paralelo, e a
implementação começa quando todos os testes da fase falham pelo motivo certo.

---

## Depois da revisão final

A revisão independente do branch achou 8 problemas importantes, corrigidos
antes do merge, e os 16 menores abaixo, deixados para depois. Nenhum impede a
compra: pioram uma mensagem, um caso raro ou a manutenção.

**Mensagens**

- [x] Adicionar ao carrinho depois de 504, 503 ou 401 relê o carrinho, mas ainda diz "Não deu para adicionar", e a nova tentativa pode somar duas vezes
- [x] Falhas sem retorno na tela: quantidade e "Remover" no carrinho, intenção de compra depois do login e Conta com 503 ou 504
- [x] "O {produto}" no aviso de preço supõe nome masculino

**Telas**

- [x] O tema "Sistema" no celular não segue a troca do sistema com o Menu fechado
- [x] Página além da última mostra "Nenhum produto ainda" e "Página 999 de N"
- [x] No celular, o preço antigo riscado (unitário) aparece ao lado do subtotal novo

**Sessão e pagamento**

- [x] 5xx no refresh, além do 503, conta como indisponível e permite reusar o token na hora; tratar como incerto
- [x] A expiração vem do `exp` do token, não de `expiresIn` contado na chegada; com o relógio adiantado, renova a cada requisição
- [x] `signOut` sem a trava de Web Locks: uma renovação em outra aba pode regravar o refresh depois de sair
- [x] Login feito em outra aba não chega a uma aba de visitante
- [x] Com o serviço de contas fora na abertura, parece sessão encerrada; a guarda poderia tentar renovar antes de redirecionar
- [x] Pagamento que passa a falhar depois de um 404 continua "Processando" em vez de "Indisponível"

**Código e testes**

- [x] `declineText` com `constructor` ou `__proto__` devolveria propriedade do objeto; usar `Object.hasOwn`
- [x] `lighthouserc.json` mede a prévia na porta 4173, que o CORS do gateway recusa (§9.1, item 1); usar a 5173 ou um proxy
- [x] `src/mocks/scenarios.ts` ficou vazio, porque os cenários vivem nos testes; as respostas da API só recebem o tipo, sem validação por schema
- [x] Falta o teste da rota que corrige a URL do catálogo (parâmetros inválidos voltam ao padrão)

## Depois da revisão de fechamento

Ajustes menores da revisão da branch `chore/fecha-portfolio`, adiados.

- [ ] Sair enquanto a mesma aba renova a sessão mostra a pessoa logada por um instante, porque a renovação grava a sessão antes de o Sair pegar a trava; um contador de saída evitaria
- [ ] Sem Web Locks, uma aba de visitante que pega o login de outra aba renova junto com as outras e o backend revoga a família; pegar o login só quando houver `navigator.locks`
- [ ] Adicionar ao carrinho depois de um 504 compara com o carrinho em cache, que pode estar velho (outra aba, dois cliques no mesmo produto) e confirmar sem ter adicionado; ler o carrinho antes quando não houver cache
- [ ] "Não deu para mudar o carrinho" continua na tela depois de uma mudança seguinte que deu certo
- [ ] O aviso de item guardado que não entrou fica fora do `<main>`, e o link "Pular para o conteúdo" passa por cima dele
