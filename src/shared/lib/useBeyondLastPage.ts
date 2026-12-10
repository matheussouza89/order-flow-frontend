import { useEffect, useEffectEvent } from 'react'

type Paged = { content: unknown[]; totalPages: number }

export function useBeyondLastPage(
  page: number,
  data: Paged | undefined,
  settled: boolean,
  goTo: (page: number) => void,
): boolean {
  const beyond = settled && data !== undefined && data.content.length === 0 && page > 1
  const lastPage = Math.max(1, data?.totalPages ?? 1)
  const goToLast = useEffectEvent(() => goTo(lastPage))

  useEffect(() => {
    if (beyond) goToLast()
  }, [beyond])

  return beyond
}
