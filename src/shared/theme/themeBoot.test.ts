import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

function bootScript(): string {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
  const match = html.match(/<script id="theme-boot">([\s\S]*?)<\/script>/)
  if (!match?.[1]) throw new Error('script theme-boot não encontrado no index.html')
  return match[1]
}

function runBoot(prefersDark: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) => ({ matches: prefersDark, media: query }) as MediaQueryList,
  )
  delete document.documentElement.dataset.theme
  new Function(bootScript())()
}

describe('script de tema no index.html', () => {
  it('aplica o escuro escolhido antes da primeira pintura', () => {
    localStorage.setItem('orderflow.theme', 'dark')
    runBoot(false)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('segue o sistema escuro quando a preferência é sistema', () => {
    localStorage.setItem('orderflow.theme', 'system')
    runBoot(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('usa o claro sem preferência e com sistema claro', () => {
    runBoot(false)
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
