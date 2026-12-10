import { expect, type Page } from '@playwright/test'

export type Theme = 'light' | 'dark'

export const MOUSE_ID = '00000000-0000-4000-8000-000000000001'

export const DEMO_APPROVED_ORDER = '3f2a9c41-5b1e-4d7a-9c3e-1a2b3c4d5e01'

export async function useTheme(page: Page, theme: Theme) {
  await page.addInitScript((value) => {
    window.localStorage.setItem('orderflow.theme', value)
  }, theme)
}

async function openFromMenuOrNav(page: Page, name: string, mobile: boolean) {
  if (mobile) {
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('dialog').getByRole('link', { name }).click()
    return
  }
  await page
    .getByRole('banner')
    .getByRole('link', { name: name === 'Meus pedidos' ? 'Pedidos' : name })
    .click()
}

export async function visitAllScreens(
  page: Page,
  mobile: boolean,
  check: (screen: string) => Promise<void>,
) {
  await page.goto('/')
  await expect(page.getByRole('article').first()).toBeVisible()
  await check('catálogo')

  await page.goto(`/produtos/${MOUSE_ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await check('detalhe do produto')

  await page.goto('/criar-conta')
  await expect(page.getByRole('heading', { name: 'Criar conta' })).toBeVisible()
  await check('criar conta')

  await page.goto('/entrar')
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  await check('entrar')

  await page.getByLabel('E-mail').fill('ana@exemplo.com')
  await page.getByLabel('Senha').fill('segredo123')
  await page.getByRole('main').getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('article').first()).toBeVisible()

  await page
    .getByRole('button', { name: 'Adicionar ao carrinho: Mouse sem fio', exact: true })
    .click()
  await expect(
    page.getByText('Mouse sem fio adicionado ao carrinho', { exact: true }),
  ).toBeVisible()
  await expect(page.locator('[data-sonner-toast]').first()).toHaveCSS('opacity', '1')
  await page.getByRole('link', { name: /^Carrinho, / }).click()
  await expect(page.getByRole('heading', { name: 'Carrinho' })).toBeVisible()
  await check('carrinho')

  await page.getByRole('button', { name: 'Finalizar compra' }).click()
  await expect(page.getByRole('heading', { name: 'Revise e confirme' })).toBeVisible()
  await check('revisão do pedido')

  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByText('Aprovado')).toBeVisible()
  await check('pedido')

  await openFromMenuOrNav(page, 'Meus pedidos', mobile)
  await expect(page.getByRole('heading', { name: 'Meus pedidos' })).toBeVisible()
  await check('meus pedidos')

  await openFromMenuOrNav(page, 'Conta', mobile)
  await expect(page.getByLabel('Nome')).toBeVisible()
  await check('conta')

  await page.goto('/admin')
  await expect(
    page.getByRole('heading', { name: 'Esta área é só para administradores' }),
  ).toBeVisible()
  await check('sem acesso')
}

export async function loginAsMockAdmin(page: Page) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill('admin@exemplo.com')
  await page.getByLabel('Senha').fill('segredo123')
  await page.getByRole('main').getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Pedidos' })).toBeVisible()
}

async function openAdminArea(page: Page, name: string, mobile: boolean) {
  if (mobile) {
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('dialog').getByRole('link', { name }).click()
    return
  }
  await page.getByRole('navigation', { name: 'Backoffice' }).getByRole('link', { name }).click()
}

export async function visitAdminScreens(
  page: Page,
  mobile: boolean,
  check: (screen: string) => Promise<void>,
) {
  await loginAsMockAdmin(page)
  await expect(page.getByText('Aprovado').first()).toBeVisible()
  await check('pedidos do backoffice')

  await page.getByRole('link', { name: `Pedido ${DEMO_APPROVED_ORDER.slice(0, 8)}` }).click()
  await expect(page.getByRole('region', { name: 'Pagamento' })).toBeVisible()
  await check('detalhe do pedido no backoffice')

  await openAdminArea(page, 'Produtos', mobile)
  await expect(page.getByRole('link', { name: /^Editar: / }).first()).toBeVisible()
  await check('produtos')

  await page.getByRole('main').getByRole('link', { name: 'Novo produto' }).first().click()
  await expect(page.getByRole('heading', { name: 'Novo produto' })).toBeVisible()
  await check('novo produto')

  await openAdminArea(page, 'Produtos', mobile)
  await page
    .getByRole('link', { name: /^Editar: / })
    .first()
    .click()
  await expect(page.getByRole('heading', { name: 'Editar produto' })).toBeVisible()
  await check('editar produto')

  await openAdminArea(page, 'Vendas', mobile)
  await expect(page.getByRole('figure', { name: 'Vendas por dia' })).toBeVisible()
  await expect(page.getByText(/^Lido às /)).toBeVisible()
  await check('vendas')

  await openAdminArea(page, 'Notificações', mobile)
  await expect(page.getByRole('button', { name: /^Falhou \d+$/ })).toBeVisible()
  await check('notificações')
}
