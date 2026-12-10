import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { useTheme, visitAdminScreens, visitAllScreens, type Theme } from './support/screens'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

type Visit = typeof visitAllScreens

const AREAS: [string, Visit][] = [
  ['loja', visitAllScreens],
  ['backoffice', visitAdminScreens],
]

async function seriousProblems(page: Page, screen: string): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  return result.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => {
      const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ')
      return `${screen}: ${violation.id} (${violation.impact}) em ${targets}`
    })
}

for (const [area, visit] of AREAS) {
  for (const theme of ['light', 'dark'] as Theme[]) {
    test(`@mocks ${area} sem violação séria ou crítica no tema ${theme}`, async ({
      page,
      isMobile,
    }) => {
      await useTheme(page, theme)
      const problems: string[] = []
      await visit(page, isMobile, async (screen) => {
        problems.push(...(await seriousProblems(page, screen)))
      })
      expect(problems).toEqual([])
    })
  }
}
