import { execSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { API_URL, createCustomer, loginThroughUi } from './support/api'

const BACKEND_DIR = process.env.BACKEND_DIR

function compose(command: string) {
  execSync(`docker compose ${command}`, { cwd: BACKEND_DIR, stdio: 'inherit' })
}

async function waitForService(path: string) {
  await expect
    .poll(async () => (await fetch(`${API_URL}${path}`)).status, { timeout: 90_000 })
    .not.toBe(503)
}

test('@infra um serviço fora não derruba o resto', async ({ page, request, isMobile }) => {
  test.skip(!BACKEND_DIR, 'defina BACKEND_DIR com a pasta do backend')
  test.skip(isMobile, 'basta uma largura')
  test.setTimeout(300_000)

  const customer = await createCustomer(request)
  await loginThroughUi(page, customer)
  await page
    .getByRole('button', { name: /^Adicionar ao carrinho: / })
    .first()
    .click()
  await page.getByRole('link', { name: /^Carrinho, / }).click()
  await page.getByRole('button', { name: 'Finalizar compra' }).click()
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByText('Aprovado')).toBeVisible({ timeout: 15_000 })
  const orderUrl = page.url()

  compose('stop catalog')
  try {
    await page.getByRole('banner').getByRole('link', { name: 'Pedidos' }).click()
    await expect(page.getByRole('heading', { name: 'Meus pedidos' })).toBeVisible()
    await expect(page.getByRole('link', { name: /^Pedido \w{8}$/ }).first()).toBeVisible()
    await page.goto(orderUrl)
    await expect(page.getByRole('region', { name: 'Pagamento' })).toBeVisible()
  } finally {
    compose('start catalog')
    await waitForService('/products?page=0&size=1')
  }

  compose('stop payment')
  try {
    await page.goto(orderUrl)
    await expect(page.getByText('Indisponível agora')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('list', { name: 'Andamento do pedido' })).toBeVisible()
  } finally {
    compose('start payment')
  }
})
