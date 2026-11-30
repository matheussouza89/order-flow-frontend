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

export async function loginThroughUi(page: Page, credentials: Credentials): Promise<void> {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(credentials.email)
  await page.getByLabel('Senha').fill(credentials.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}
