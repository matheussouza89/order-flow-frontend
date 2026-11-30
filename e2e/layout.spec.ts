import { expect, test } from '@playwright/test'
import { visitAllScreens } from './support/screens'

test('@mocks nenhuma tela rola na horizontal a 360px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no projeto celular')
  const overflowing: string[] = []
  await visitAllScreens(page, true, async (screen) => {
    const sizes = await page.evaluate(() => {
      const root = document.scrollingElement ?? document.documentElement
      return { scroll: root.scrollWidth, client: root.clientWidth }
    })
    if (sizes.scroll > sizes.client)
      overflowing.push(`${screen}: ${sizes.scroll} > ${sizes.client}`)
  })
  expect(overflowing).toEqual([])
})
