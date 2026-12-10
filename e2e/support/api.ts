import type { APIRequestContext, Page } from '@playwright/test'

export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8080'

export type Credentials = { name: string; email: string; password: string }

export async function createCustomer(request: APIRequestContext): Promise<Credentials> {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const credentials = {
    name: 'Cliente de Teste',
    email: `cliente-${stamp}@exemplo.com`,
    password: 'senha-de-teste-123',
  }
  const response = await request.post(`${API_URL}/auth/register`, { data: credentials })
  if (response.status() !== 201) {
    throw new Error(`Cadastro falhou com ${response.status()}`)
  }
  return credentials
}

export const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@orderflow.local',
  password: process.env.E2E_ADMIN_PASSWORD ?? 'change-me-in-production',
}

export async function loginApi(
  request: APIRequestContext,
  credentials: { email: string; password: string },
): Promise<string> {
  const response = await request.post(`${API_URL}/auth/login`, {
    data: { email: credentials.email, password: credentials.password },
  })
  if (response.status() !== 200) {
    throw new Error(`Login falhou com ${response.status()}`)
  }
  const body = (await response.json()) as { token: string }
  return body.token
}

const PAYMENT_TIMEOUT_MS = 30_000
const PAYMENT_POLL_MS = 500

export async function createPaidOrder(
  request: APIRequestContext,
): Promise<{ orderId: string; customer: Credentials }> {
  const customer = await createCustomer(request)
  const token = await loginApi(request, customer)
  const headers = { Authorization: `Bearer ${token}` }

  const products = await request.get(`${API_URL}/products?size=1`)
  const productId = ((await products.json()) as { content: { id: string }[] }).content[0]?.id
  if (!productId) {
    throw new Error('O catálogo está vazio')
  }

  const added = await request.post(`${API_URL}/cart/items`, {
    headers,
    data: { productId, quantity: 1 },
  })
  if (added.status() !== 200) {
    throw new Error(`Adicionar ao carrinho falhou com ${added.status()}`)
  }

  const checkout = await request.post(`${API_URL}/cart/checkout`, { headers })
  if (checkout.status() !== 200) {
    throw new Error(`Finalizar falhou com ${checkout.status()}`)
  }
  const orderId = ((await checkout.json()) as { id: string }).id

  const confirmed = await request.post(`${API_URL}/orders/${orderId}/confirm`, { headers })
  if (confirmed.status() !== 200) {
    throw new Error(`Confirmar falhou com ${confirmed.status()}`)
  }

  const deadline = Date.now() + PAYMENT_TIMEOUT_MS
  while (Date.now() < deadline) {
    const payment = await request.get(`${API_URL}/payments/orders/${orderId}`, { headers })
    if (payment.status() === 200) {
      const { status } = (await payment.json()) as { status: string }
      if (status === 'APPROVED') {
        return { orderId, customer }
      }
      if (status !== 'PENDING') {
        throw new Error(`Pagamento terminou em ${status}`)
      }
    }
    await new Promise((resolve) => setTimeout(resolve, PAYMENT_POLL_MS))
  }
  throw new Error('O pagamento não foi aprovado em 30 s')
}

export async function loginThroughUi(page: Page, credentials: Credentials): Promise<void> {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(credentials.email)
  await page.getByLabel('Senha').fill(credentials.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

export const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? 'http://localhost:8025'

const EMAIL_TIMEOUT_MS = 30_000

type MailpitSearch = { messages: { Subject: string }[] }

export async function waitForEmail(
  request: APIRequestContext,
  to: string,
  subject: string,
): Promise<void> {
  const deadline = Date.now() + EMAIL_TIMEOUT_MS
  while (Date.now() < deadline) {
    const response = await request.get(`${MAILPIT_URL}/api/v1/search`, {
      params: { query: `to:${to}` },
    })
    if (response.ok()) {
      const { messages } = (await response.json()) as MailpitSearch
      if (messages.some((message) => message.Subject === subject)) return
    }
    await new Promise((resolve) => setTimeout(resolve, PAYMENT_POLL_MS))
  }
  throw new Error(`O e-mail "${subject}" não chegou para ${to} em 30 s`)
}
