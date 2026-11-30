import { Skeleton } from '@/shared/ui/Skeleton'

export function PageSkeleton() {
  return (
    <div data-testid="tela-carregando" aria-busy="true" className="grid gap-4">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-40" />
      <div className="grid gap-4 lg:grid-cols-[1fr_288px]">
        <Skeleton className="h-48 rounded-box" />
        <Skeleton className="h-32 rounded-box" />
      </div>
    </div>
  )
}
