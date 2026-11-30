# Implementation Plan: Loja

**Branch**: `001-loja` | **Date**: 2026-11-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-loja/spec.md`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. As tarefas estão em [tasks.md](tasks.md).

**Goal:** a loja do OrderFlow funcionando contra o backend local, do catálogo ao pagamento aprovado, com a base (sessão, design system, tema, estados de tela) pronta para o backoffice da spec 002.

**Architecture:** SPA em React e TypeScript, organizada por feature (`src/features/*`, cada uma com um `index.ts` como única porta). O estado do servidor vive no TanStack Query; a sessão vive num módulo próprio (`features/auth/session.ts`), coordenado entre abas por Web Locks e pelo evento `storage`. O cliente HTTP (`shared/api`) não conhece a sessão: a feature `auth` instala nele os ganchos de token e de 401.

**Tech Stack:** Vite, React, TypeScript, TanStack Router (rotas por arquivo), TanStack Query, axios, React Hook Form e Zod, shadcn/ui com Tailwind, Sonner, Storybook, MSW, Vitest com Testing Library, Playwright, ESLint e Prettier, pnpm.

**Spec:** [spec.md](spec.md). As decisões, com o porquê, estão no [README](../../README.md); a API está em [`docs/backend-reference.md`](../../docs/backend-reference.md), citada como §N.

## Summary

A loja é construída de baixo para cima: primeiro a base que toda tela usa
(tokens, tema, cliente HTTP, sessão, Query, casca da aplicação e componentes
do design system), depois uma fase por user story, na ordem de prioridade da
spec. O mesmo conjunto de handlers do MSW alimenta testes, Storybook e o modo
de desenvolvimento com mocks, porque o backend local aprova todo pagamento e
não reproduz falhas. No fim, o Playwright roda as jornadas contra o Compose do
backend e confere acessibilidade, largura de 360px e métricas de carregamento.
O README é a pesquisa desta feature: não há `research.md`.

## Technical Context

**Language/Version**: TypeScript em modo `strict`, Node na LTS corrente

**Primary Dependencies**: as da tabela "Stack" do README, nas versões estáveis
da data da instalação, gravadas no `package.json` e no `pnpm-lock.yaml`; Tailwind
na versão que o `shadcn` da mesma data suporta; fontes IBM Plex servidas pelo
próprio app (`@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-sans-condensed`,
`@fontsource/ibm-plex-mono`); `lucide-react` para os ícones

**Storage**: nenhum banco. No navegador: access token só em memória; refresh,
tema, marca de renovação incerta e cópia de preços por pedido no
`localStorage`; intenção de "Adicionar ao carrinho" no `sessionStorage`

**Testing**: Vitest com jsdom e Testing Library, MSW no Node; Playwright com
`@axe-core/playwright` contra o Compose do backend; Lighthouse CI para LCP e CLS

**Target Platform**: navegadores atuais (Chrome, Firefox, Safari), de 360px a
desktop; dev server em `http://localhost:5173`, API em `http://localhost:8080`

**Project Type**: aplicação web de página única, sem servidor próprio

**Performance Goals**: catálogo visível em até 2,5 s num celular médio com 4G
simulado (SC-008); deslocamento de layout acumulado abaixo de 0,1 (SC-007);
pagamento aprovado na tela em até 3 s no caminho feliz (SC-003)

**Constraints**: nenhum pedido duplicado e nenhuma desconexão por corrida de
abas (antiobjetivos da spec); CORS só com `Authorization`, `Content-Type` e
`Idempotency-Key` e sem `PATCH` (§3.2); WCAG 2.2 AA

**Scale/Scope**: 9 rotas da loja, 7 features (`auth`, `catalog`, `cart`,
`orders`, `payments`, `account` e a casca em `app`), cerca de 40 componentes

## Global Constraints

- Toda a interface em português do Brasil. Nenhuma `message` da API aparece na tela (FR-036).
- Sem comentários no código: nomes explicam; explicações vão para o README.
- Testes antes do código em toda tarefa; o teste novo falha antes da implementação.
- Commits só quando o usuário pedir. Os checkpoints sugerem a mensagem, em Conventional Commits, em português, sem `Co-Authored-By`.
- `VITE_API_URL` define a API, com padrão `http://localhost:8080`; o dev server usa a porta 5173 com `strictPort`.
- Sem `Authorization` em `/auth/*` e em `GET /products*`; sem `withCredentials`; sem `axios-retry` (§4.1, §9.2, item 7).
- Dinheiro sempre formatado por `formatMoney`; totais vêm do servidor, nunca somados no cliente (§9.4, item 23).
- Larguras: celular até 639px, tablet de 640 a 1023px, computador de 1024px em diante.
- Alvo de toque de 44px na loja; texto mínimo de 13px; um único botão cheio por tela.
- Tokens, tipografia, botões, foco e movimento exatamente como no README ("Identidade visual", "Modo escuro").
- Feature só importa outra pelo `index.ts` dela; uma regra de ESLint barra o resto.

## Review Focus

Entradas e falhas que a spec implica e que um usuário encontra primeiro. Cada
linha tem teste na tarefa dona.

1. URL editada à mão (`?page=abc`, `?sort=xyz`, `?page=-1`): a tela corrige a URL e abre a página 1 na ordem padrão, sem 400 da API (T018).
2. Data com mais de 3 casas na fração (`2026-11-18T17:32:05.123456Z`, `...05.123456789Z`): formata igual a uma com 3 casas, sem `Invalid Date` (T008).
3. Voltar ao carrinho depois de finalizar: `GET /cart` responde 404, e a tela mostra o carrinho vazio, não um erro (T024).
4. Token que vence no meio de uma mutação do carrinho: depois do 401 e do refresh, a loja não repete a mutação e relê o carrinho, porque a mudança pode já ter sido gravada (§4.5, item 7) (T024).
5. `?volta=` apontando para fora do site (`//evil.example`, `https://evil.example`): o login ignora e volta ao catálogo (T013).

## Project Structure

### Documentation (this feature)

```text
specs/001-loja/
├── spec.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
index.html                    script de tema antes da primeira pintura
src/
├── main.tsx
├── app/                      providers, router, query client, casca
├── routes/                   rotas por arquivo, finas
│   ├── __root.tsx
│   └── (loja)/               index, produtos.$productId, entrar, criar-conta,
│                             carrinho, pedidos.index, pedidos.$orderId, conta
├── features/
│   ├── auth/                 sessão, refresh, interceptors, guardas, Entrar, Criar conta
│   ├── catalog/              catálogo, detalhe, quadro do produto
│   ├── cart/                 carrinho, adicionar, finalizar
│   ├── orders/               revisão, pedido, Meus pedidos, cópia de preços
│   ├── payments/             bloco de pagamento e polling
│   └── account/              Conta
├── shared/
│   ├── api/                  axios, tipos da API, falhas, conexão
│   ├── ui/                   shadcn e componentes do design system
│   ├── lib/                  dinheiro, datas, ids, storage, atraso
│   └── theme/                preferência e aplicação do tema
├── mocks/                    handlers e cenários do MSW
└── test/                     setup do Vitest e render com providers
e2e/                          Playwright contra o Compose do backend
.storybook/
.github/workflows/ci.yml
```

**Structure Decision**: a do README ("Organização por feature, como no
backend"). Cada feature tem `api.ts`, `schemas.ts` quando valida entrada,
`components/`, `hooks/` e `index.ts`. `shared` nunca importa de `features`.

## Interfaces

Nomes e assinaturas que mais de uma tarefa usa. Corpos ficam com quem
implementa.

**`shared/lib`**

- `money.ts`: `formatMoney(value: number): string` (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`); `toCents(value: number): number`.
- `dates.ts`: `parseInstant(iso: string): Date` (fração cortada em 3 casas antes do parse); `formatDateTime(iso: string): string` → `18/11/2026, 14:32`; `formatDayTime(iso: string): string` → `18/11, 14:32`; fuso `America/Sao_Paulo`.
- `ids.ts`: `shortId(id: string): string` (8 primeiros caracteres); `extractUuids(text: string): string[]`.
- `storage.ts`: `localStore` e `sessionStore`, cada um com `get(key): string | null`, `set(key, value): void`, `remove(key): void`, que nunca lançam; `STORAGE_KEYS = { refresh: 'orderflow.refresh', refreshUncertainAt: 'orderflow.refresh-uncertain-at', theme: 'orderflow.theme', addIntent: 'orderflow.add-intent' }` e `priceSnapshotKey(orderId: string): string` → `orderflow.price-snapshot.<orderId>`.
- `useDelayedFlag.ts`: `useDelayedFlag(active: boolean, delayMs = 300): boolean`.

**`shared/api`**

- `types.ts`: os tipos da §5.9 usados pela loja (`ErrorResponse`, `PageResponse<T>`, `Role`, `JwtPayload`, `TokenResponse`, `UserResponse`, `RegisterRequest`, `LoginRequest`, `ProductResponse`, `CartItemResponse`, `CartResponse`, `OrderStatus`, `OrderItemResponse`, `OrderResponse`, `PaymentStatus`, `PaymentResponse`).
- `failure.ts`: `type ApiFailure = { kind: 'http'; status: number; message: string; errors: Record<string, string> } | { kind: 'network' } | { kind: 'timeout' }`; `toApiFailure(error: unknown): ApiFailure`; `isTransient(failure: ApiFailure): boolean` (rede, tempo esgotado, 503, 504).
- `client.ts`: `api: AxiosInstance` (`baseURL` de `VITE_API_URL`, `timeout` 10000); `isPublicRequest(method: string, url: string): boolean`; `installAuthHooks(hooks: { getAccessToken(): string | null; ensureFreshAccess(): Promise<void>; handleUnauthorized(): Promise<'retry' | 'fail'> }): void`. Uma requisição com `noRetryAfterRefresh: true` na config ainda dispara o refresh no 401, mas não é repetida: as mutações do carrinho usam isso e releem o carrinho (§4.5, item 7).
- `connection.ts`: `useConnectionStatus(): 'online' | 'offline'`; `onReconnect(listener: () => void): () => void`. O interceptor de resposta marca `offline` em falha de rede; enquanto `offline`, `GET /products?page=0&size=1` a cada 10 s.

**`shared/theme`**

- `type ThemePreference = 'system' | 'light' | 'dark'`; `getThemePreference(): ThemePreference`; `setThemePreference(p: ThemePreference): void`; `resolveTheme(p: ThemePreference, prefersDark: boolean): 'light' | 'dark'`; `useThemePreference(): [ThemePreference, (p: ThemePreference) => void]`. O tema vai em `document.documentElement.dataset.theme`.

**`shared/ui`** (componentes do design system, cada um com história no Storybook)

- `Button` (variantes `primary`, `secondary`, `danger`; tamanhos `md` 44px e `sm` 36px; `pending` mostra o marcador girando e desativa).
- `StatusMarker({ color, hollow, spinning, label })`; `orderStatusView(status: OrderStatus)` e `paymentStatusView(status)` devolvem `{ label, color, hollow }` da tabela de status do README.
- `Note({ tone: 'info' | 'success' | 'warning' | 'danger', children })`.
- `Field({ label, hint, error, children })`, que liga `aria-describedby` e `aria-invalid`.
- `Skeleton`, `ErrorBlock({ title, text, onRetry, prominent })` (`prominent` usa o botão cheio), `Pager({ page, totalPages, onChange, label })`, `QuantityControl({ value, min = 1, onChange, disabled, label })`, `PageHeader`, `Toaster` (Sonner, embaixo à direita; embaixo e no centro no celular; 4 s).

**`features/auth`** (exporta pelo `index.ts`)

- `type Session = { userId: string; role: Role }`; `type RefreshOutcome = 'refreshed' | 'expired' | 'unavailable' | 'uncertain'`.
- `session.ts`: `initSession(): Promise<void>`; `signIn(tokens: TokenResponse): void`; `signOut(): Promise<void>`; `refreshSession(): Promise<RefreshOutcome>`; `getAccessToken(): string | null`; `getSession(): Session | null`; `useSession(): Session | null`; `useSessionReady(): boolean`; `onSessionEnded(handler: () => void): () => void`.
- `interceptors.ts`: `installSessionInterceptors(): void`.
- `guards.ts`: `requireCustomer(href: string): void` (lança `redirect`); `sanitizeReturnTo(value: unknown): string`; `homeFor(session: Session, returnTo?: string): string` (admin vai a `/` até a spec 002).
- Telas: `LoginPage`, `RegisterPage`; `authSearchSchema` com `volta?: string` e `motivo?: 'sessao' | 'carrinho'`.

**`features/catalog`**

- `CATALOG_PAGE_SIZE = 12`; `catalogSearchSchema` (`page` inteiro a partir de 1, padrão 1; `sort`: `'novos' | 'menor-preco' | 'maior-preco' | 'nome'`, padrão `'novos'`), que corrige valores inválidos em vez de falhar; `sortParams(sort): string[]` → `['createdAt,desc', 'id,asc']`, `['price,asc', 'id,asc']`, `['price,desc', 'id,asc']`, `['name,asc', 'id,asc']`.
- `fetchProducts({ page, sort }): Promise<PageResponse<ProductResponse>>` (página da URL menos 1); `fetchProduct(id): Promise<ProductResponse>`.
- `useProducts(search)`, `useProduct(id)`; chaves `['products', page, sort]` e `['product', id]`.
- `ProductPlate({ name, size: 'card' | 'detail' | 'thumb' })`, `ProductCard`, `CatalogPage`, `ProductDetailPage`. Card e detalhe recebem o botão por `action`, montado na rota, para o catálogo não depender do carrinho.

**`features/cart`**

- `type Cart = { items: CartItemResponse[]; total: number }`; `fetchCart(): Promise<Cart>` (404 vira carrinho vazio); `addCartItem(productId, quantity)`, `setCartItemQuantity(productId, quantity)`, `removeCartItem(productId)`, todas `Promise<Cart>`; `checkoutCart(): Promise<OrderResponse>`.
- `useCart()`, `useCartCount(): number` (soma das quantidades); `useAddToCart()`, `useSetQuantity()`, `useRemoveItem()`; chave `['cart']`.
- `rememberAddIntent(intent: { productId: string; quantity: number; productName: string }): void`; `takeAddIntent(): AddIntent | null`.
- `parsePhantomIds(message: string): string[]`; `isCheckoutUncertain(failure: ApiFailure): boolean` (rede, tempo esgotado, 504 e 503 `Service unavailable: orders`).
- `useCheckout(): { finalize(): void; status: 'idle' | 'sending' | 'uncertain' | 'phantoms-removed' | 'failed'; removedCount: number; locked: boolean }` (`'failed'` é falha em que nada foi criado, como o 503 do catálogo).
- `AddToCartButton`, `ResumeAddIntent`, `CartPage`, `CartTotalBar`.

**`features/orders`**

- `fetchOrders(page): Promise<PageResponse<OrderResponse>>` (10 por página); `fetchOrder(id)`; `confirmOrder(id)`; `cancelOrder(id)`; `findRecentPendingOrder(sinceMs: number): Promise<OrderResponse | null>`.
- `useOrders(page)`; `useOrder(id)` (relê ao voltar o foco); `useOrderTransition(id, action: 'confirm' | 'cancel'): { run(): void; pending: boolean; outcome: TransitionOutcome | null }` com `type TransitionOutcome = 'done' | 'still-pending' | 'already-confirmed' | 'already-cancelled' | 'failed'`.
- `type PriceSnapshot = { savedAt: number; total: number; prices: Record<string, number> }`; `savePriceSnapshot(orderId, cart: { items: { productId: string; price: number }[]; total: number }): void`; `readPriceSnapshot(orderId): PriceSnapshot | null` (apaga se tiver mais de 7 dias); `clearPriceSnapshot(orderId): void`; `comparePrices(order, snapshot): PriceChange | null` com `type PriceChange = { items: { productId: string; productName: string; before: number; after: number }[]; totalBefore: number; totalAfter: number }`.
- `canCustomerCancel(order: OrderResponse, payment: PaymentResponse | null): boolean`.
- `OrderPage` (revisão se `PENDING`, pedido nos demais), `ReviewView`, `OrderView`, `OrderSteps`, `OrdersListPage`.

**`features/payments`**

- `fetchPaymentByOrder(orderId): Promise<PaymentResponse | null>` (404 vira `null`).
- `pollDelay(elapsedMs: number): number | false` → 1000 abaixo de 15 000; 3000 abaixo de 60 000; `false` depois.
- `declineText(reason: string | null): string`; mapa `{ insufficient_funds: 'saldo insuficiente' }`, padrão `'o banco não informou o motivo'`.
- `type PaymentView = 'processing' | 'approved' | 'declined' | 'failed' | 'no-answer' | 'unavailable' | 'no-payment'`; `usePayment(order: OrderResponse): { payment: PaymentResponse | null; view: PaymentView; checkAgain(): void }`.
- `PaymentBlock({ order })`.

**`features/account`**

- `fetchUser(id)`, `updateName(id, name)`, `updateEmail(id, email)`, `updatePassword(id, password)`, todas `Promise<UserResponse>`; `AccountPage`.

## Etapas

| Etapa | O que entrega |
|---|---|
| Setup | Projeto, lint com fronteira de features, testes, MSW, Storybook, Playwright, CI; conferência do CORS nos erros do gateway. |
| Base | Tokens e tema, `shared/lib`, cliente HTTP e falhas, sessão com Web Locks, Query, casca com Menu e faixa de conexão, componentes do design system, guardas e "Página não encontrada". |
| US1 | Catálogo e detalhe do produto. |
| US2 | Criar conta, entrar, sair, sessão encerrada. |
| US3 | Carrinho, intenção de compra que sobrevive ao login, contagem no topo. |
| US4 | Finalizar, itens fantasma, finalizar incerto, revisão, confirmar e cancelar. |
| US5 | Pedido, etapas, pagamento com polling, cancelar com pagamento recusado. |
| US6 | Meus pedidos. |
| US7 | Conta. |
| Fim | Jornadas no Playwright, acessibilidade, 360px, métricas, histórias do Storybook, README. |

## Riscos

1. **CORS nos erros do gateway** (§11, item 20). Sem ele, a falha por serviço vira "Sem conexão". Mitigação: T002 confere antes de qualquer tela; a correção, se precisar, vai para o repositório do backend.
2. **Web Locks no Safari antigo.** A API existe nos navegadores atuais. Mitigação: sem `navigator.locks`, a renovação usa só a promise compartilhada da aba, e o README registra o limite.
3. **Relógio do Playwright e o polling.** Acelerar o tempo para forçar renovações pode afetar outros timers. Mitigação: o teste de duas abas (SC-002) só avança o relógio entre ações, sem polling de pagamento na tela.
4. **Versões novas das bibliotecas.** O plano não fixa versões. Mitigação: T001 instala as estáveis do dia e o lockfile fixa; qualquer API diferente do que este plano supõe é ajustada na tarefa e anotada no README.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Coordenação de refresh entre abas (Web Locks e evento `storage`) | Duas abas com o mesmo refresh derrubam o login (§4.5, FR-008) | Promise compartilhada só vale dentro de uma aba |
| Cópia de preços por pedido no `localStorage` | O aviso de preço precisa sobreviver a recarregar e a reabrir a revisão (FR-018) | Em memória, o aviso some justo quando o cliente volta para confirmar |
| Trava do carrinho depois de finalizar incerto | Editar e finalizar de novo devolve o pedido antigo e apaga o carrinho editado (§5.3, FR-019) | Deixar editar leva o cliente a uma revisão que não bate com o que ele montou |
