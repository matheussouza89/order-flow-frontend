import { execSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { ADMIN, API_URL, createCustomer, createPaidOrder, loginThroughUi } from './support/api'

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

test('@infra o backoffice aguenta vendas e pagamento fora', async ({ page, request, isMobile }) => {
  test.skip(!BACKEND_DIR, 'defina BACKEND_DIR com a pasta do backend')
  test.skip(isMobile, 'basta uma largura')
  test.setTimeout(300_000)

  const { orderId } = await createPaidOrder(request)
  await loginThroughUi(page, { name: 'Admin', ...ADMIN })
  await expect(page.getByRole('heading', { name: 'Pedidos' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Backoffice' })

  compose('stop sales')
  try {
    await nav.getByRole('link', { name: 'Produtos' }).click()
    await expect(page.getByRole('link', { name: /^Editar: / }).first()).toBeVisible()
    await nav.getByRole('link', { name: 'Notificações' }).click()
    await expect(page.getByRole('group', { name: 'Estado' })).toBeVisible()
    await nav.getByRole('link', { name: 'Vendas' }).click()
    await expect(page.getByText('As vendas do período não carregaram')).toBeVisible({
      timeout: 15_000,
    })
    await nav.getByRole('link', { name: 'Pedidos' }).click()
    await expect(page.getByRole('link', { name: `Pedido ${orderId.slice(0, 8)}` })).toBeVisible()
  } finally {
    compose('start sales')
    await waitForService('/admin/sales/top-products?limit=1')
  }

  compose('stop payment')
  try {
    await page.reload()
    const row = page.getByRole('row').filter({
      has: page.getByRole('link', { name: `Pedido ${orderId.slice(0, 8)}` }),
    })
    await expect(row.getByText('Indisponível', { exact: true })).toBeVisible({ timeout: 15_000 })
    await expect(row.getByText('Pagamento indisponível agora')).toBeVisible()
  } finally {
    compose('start payment')
  }
})
