import { expect, test, type Page } from '@playwright/test'
import { loginAsMockAdmin, MOUSE_ID } from './support/screens'

const ADMIN_TEXTS = [
  'Refazer relatório',
  'Importar contatos',
  'Marcar enviado',
  'Informe o nome do produto.',
  'O início precisa ser até o fim.',
]

function collectScripts(page: Page) {
  const bodies: Promise<string>[] = []
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      bodies.push(response.text().catch(() => ''))
    }
  })
  return async () => {
    const texts = await Promise.all(bodies)
    return ADMIN_TEXTS.filter((text) => texts.some((body) => body.includes(text)))
  }
}

test('@mocks a loja não recebe o código do backoffice', async ({ page, isMobile }) => {
  test.skip(isMobile, 'basta uma largura')
  const leaked = collectScripts(page)

  await page.goto('/')
  await expect(page.getByRole('article').first()).toBeVisible()
  await page.goto(`/produtos/${MOUSE_ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill('ana@exemplo.com')
  await page.getByLabel('Senha').fill('segredo123')
  await page.getByRole('main').getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('article').first()).toBeVisible()

  await page
    .getByRole('banner')
    .getByRole('link', { name: /^Carrinho, / })
    .click()
  await expect(page.getByRole('heading', { name: 'Carrinho', exact: true })).toBeVisible()
  await page.getByRole('banner').getByRole('link', { name: 'Pedidos' }).click()
  await expect(page.getByRole('heading', { name: 'Meus pedidos' })).toBeVisible()
  await page.getByRole('banner').getByRole('link', { name: 'Conta' }).click()
  await expect(page.getByLabel('Nome')).toBeVisible()

  expect(await leaked()).toEqual([])
})

test('@mocks o admin recebe o código de vendas', async ({ page, isMobile }) => {
  test.skip(isMobile, 'basta uma largura')
  const received = collectScripts(page)
  await loginAsMockAdmin(page)
  await page
    .getByRole('navigation', { name: 'Backoffice' })
    .getByRole('link', { name: 'Vendas' })
    .click()
  await expect(page.getByRole('button', { name: 'Refazer relatório' })).toBeVisible()
  expect(await received()).toContain('Refazer relatório')
})
