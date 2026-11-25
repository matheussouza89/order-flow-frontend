import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useMediaQuery } from './useMediaQuery'

describe('useMediaQuery', () => {
  it('devolve se a consulta casa', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query === '(max-width: 639px)',
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    )
    expect(renderHook(() => useMediaQuery('(max-width: 639px)')).result.current).toBe(true)
    expect(renderHook(() => useMediaQuery('(min-width: 1024px)')).result.current).toBe(false)
  })
})
