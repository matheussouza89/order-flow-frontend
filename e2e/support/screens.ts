import { expect, type Page } from '@playwright/test'

export type Theme = 'light' | 'dark'

export const MOUSE_ID = '00000000-0000-4000-8000-000000000001'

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
}
