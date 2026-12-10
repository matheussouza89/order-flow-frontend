import { expect, test, type Page } from '@playwright/test'
import { visitAdminScreens, visitAllScreens } from './support/screens'

async function pageOverflow(page: Page, screen: string): Promise<string | null> {
  const sizes = await page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement
    return { scroll: root.scrollWidth, client: root.clientWidth }
  })
  return sizes.scroll > sizes.client ? `${screen}: ${sizes.scroll} > ${sizes.client}` : null
}

test('@mocks nenhuma tela rola na horizontal a 360px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no projeto celular')
  const overflowing: string[] = []
  await visitAllScreens(page, true, async (screen) => {
    const problem = await pageOverflow(page, screen)
    if (problem) overflowing.push(problem)
  })
  expect(overflowing).toEqual([])
})

test('@mocks no backoffice a 360px, só o gráfico rola de lado', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no projeto celular')
  const overflowing: string[] = []
  let chartScrolls = false
  await visitAdminScreens(page, true, async (screen) => {
    const problem = await pageOverflow(page, screen)
    if (problem) overflowing.push(problem)
    if (screen === 'vendas') {
      chartScrolls = await page
        .getByRole('figure', { name: 'Vendas por dia' })
        .locator(':scope > div')
        .evaluate((element) => element.scrollWidth > element.clientWidth)
    }
  })
  expect(overflowing).toEqual([])
  expect(chartScrolls).toBe(true)
})
