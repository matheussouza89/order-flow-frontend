import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { useTheme, visitAllScreens, type Theme } from './support/screens'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const theme of ['light', 'dark'] as Theme[]) {
  test(`@mocks sem violação séria ou crítica no tema ${theme}`, async ({ page, isMobile }) => {
    await useTheme(page, theme)
    const problems: string[] = []
    await visitAllScreens(page, isMobile, async (screen) => {
      const result = await new AxeBuilder({ page }).withTags(TAGS).analyze()
      for (const violation of result.violations) {
        if (violation.impact === 'serious' || violation.impact === 'critical') {
          const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ')
          problems.push(`${screen}: ${violation.id} (${violation.impact}) em ${targets}`)
        }
      }
    })
    expect(problems).toEqual([])
  })
}
