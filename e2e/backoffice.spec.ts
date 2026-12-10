import { expect, test, type Page } from '@playwright/test'
import { ADMIN, createPaidOrder, loginThroughUi, waitForEmail } from './support/api'

async function loginAsAdmin(page: Page) {
  await loginThroughUi(page, { name: 'Admin', ...ADMIN })
  await expect(page.getByRole('heading', { name: 'Pedidos' })).toBeVisible()
}

test('admin cria, muda e exclui um produto', async ({ page, isMobile }) => {
  test.skip(isMobile, 'basta uma largura')
  test.setTimeout(90_000)
  const name = `Produto e2e ${Date.now()}`
  await loginAsAdmin(page)

  await page.goto('/admin/produtos/novo')
  await page.getByLabel('Nome').fill(name)
  await page.getByLabel('Preço').fill('123,45')
  await page.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page).toHaveURL(/\/admin\/produtos$/)
  const edit = page.getByRole('link', { name: `Editar: ${name}` })
  const href = await edit.getAttribute('href')
  const productId = href?.split('/').pop() ?? ''

  await page.goto('/')
  const card = page.getByRole('article').filter({ hasText: name })
  await expect(card).toContainText('R$ 123,45')

  await page.goto(`/admin/produtos/${productId}`)
  await page.getByLabel('Preço').fill('99,90')
  await page.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page).toHaveURL(/\/admin\/produtos$/)
  await page.goto(`/produtos/${productId}`)
  await expect(page.getByRole('main')).toContainText('R$ 99,90')

  await page.goto('/admin/produtos')
  await page.getByRole('button', { name: `Excluir: ${name}` }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir produto' }).click()
  await expect(page.getByRole('link', { name: `Editar: ${name}` })).toHaveCount(0)
  await page.goto(`/produtos/${productId}`)
  await expect(page.getByText('Página não encontrada')).toBeVisible()
})

test('admin envia e entrega um pedido pago', async ({ page, request, isMobile }) => {
  test.skip(isMobile, 'basta uma largura')
  test.setTimeout(120_000)
  const { orderId, customer } = await createPaidOrder(request)
  await loginAsAdmin(page)

  const row = page.getByRole('row').filter({
    has: page.getByRole('link', { name: `Pedido ${orderId.slice(0, 8)}` }),
  })
  await expect(row.getByText('Aprovado')).toBeVisible({ timeout: 15_000 })
  await row.getByRole('button', { name: 'Marcar enviado' }).click()
  await expect(row.getByText('Enviado')).toBeVisible()
  await row.getByRole('button', { name: 'Marcar entregue' }).click()
  await expect(row.getByText('Entregue')).toBeVisible()

  await waitForEmail(request, customer.email, `Pedido ${orderId} enviado`)
  await waitForEmail(request, customer.email, `Pedido ${orderId} entregue`)
})
