import { expect, test, type Page } from '@playwright/test'
import { DEMO_APPROVED_ORDER, loginAsMockAdmin } from './support/screens'

type Focused = { name: string; row: string; tag: string; inChart: boolean }

const MAX_TABS = 80

async function focused(page: Page): Promise<Focused> {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null
    if (!element) return { name: '', row: '', tag: '', inChart: false }
    const labelled = element.getAttribute('aria-label')
    const label = (element as HTMLInputElement).labels?.[0]?.textContent
    return {
      name: (labelled ?? label ?? element.textContent ?? '').trim(),
      row: element.closest('tr')?.textContent ?? '',
      tag: element.tagName.toLowerCase(),
      inChart: element.closest('figure[aria-label="Vendas por dia"]') !== null,
    }
  })
}

async function tabTo(
  page: Page,
  matches: (element: Focused) => boolean,
  key: 'Tab' | 'Shift+Tab' = 'Tab',
) {
  for (let step = 0; step < MAX_TABS; step += 1) {
    await page.keyboard.press(key)
    if (matches(await focused(page))) return
  }
  throw new Error('O foco não chegou ao elemento com Tab')
}

function named(name: string) {
  return (element: Focused) => element.name === name
}

function shortDate(text: string) {
  return text.match(/\d{2}\/\d{2}/)?.[0] ?? ''
}

function nextShortDate(date: string) {
  const [day, month] = date.split('/').map(Number)
  const next = new Date(Date.UTC(2000, (month ?? 1) - 1, (day ?? 1) + 1))
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(next.getUTCDate())}/${pad(next.getUTCMonth() + 1)}`
}

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, 'só no computador')
})

test('@mocks cria um produto e marca um pedido enviado só com o teclado', async ({ page }) => {
  const name = `Produto do teclado ${Date.now()}`
  await loginAsMockAdmin(page)
  await expect(page.getByText('Aprovado').first()).toBeVisible()

  await tabTo(page, named('Produtos'))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Produtos' })).toBeVisible()
  await tabTo(page, named('Novo produto'))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Novo produto' })).toBeVisible()
  await tabTo(page, (element) => element.tag === 'input' && element.name.startsWith('Nome'))
  await page.keyboard.type(name)
  await tabTo(page, (element) => element.tag === 'input' && element.name.startsWith('Preço'))
  await page.keyboard.type('45,00')
  await tabTo(page, named('Salvar produto'))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: `Editar: ${name}` })).toBeVisible()

  await tabTo(page, named('Pedidos'), 'Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Pedidos' })).toBeVisible()
  await expect(page.getByText('Aprovado').first()).toBeVisible()
  await tabTo(
    page,
    (element) =>
      element.name === 'Marcar enviado' && element.row.includes(DEMO_APPROVED_ORDER.slice(0, 8)),
  )
  await page.keyboard.press('Space')
  const row = page.getByRole('row').filter({
    has: page.getByRole('link', { name: `Pedido ${DEMO_APPROVED_ORDER.slice(0, 8)}` }),
  })
  await expect(row.getByText('Enviado')).toBeVisible()
})

test('@mocks em Vendas, a seta para a direita passa ao dia seguinte', async ({ page }) => {
  await loginAsMockAdmin(page)
  await page.mouse.move(0, 0)
  await tabTo(page, named('Vendas'))
  await page.keyboard.press('Enter')
  await expect(page.getByText(/^Lido às /)).toBeVisible()
  const chart = page.getByRole('figure', { name: 'Vendas por dia' })
  await tabTo(page, (element) => element.inChart)
  const tooltip = chart.locator('.recharts-tooltip-wrapper')
  await page.keyboard.press('ArrowRight')
  await expect(tooltip).toContainText(/\d{2}\/\d{2}/)
  const first = shortDate(await tooltip.innerText())
  await page.keyboard.press('ArrowRight')
  await expect(tooltip).toContainText(nextShortDate(first))
})
