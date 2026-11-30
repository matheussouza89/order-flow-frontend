import { Skeleton } from '@/shared/ui/Skeleton'

export function CatalogSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          data-testid="card-esqueleto"
          className="grid grid-cols-[96px_1fr] gap-3 rounded-box border border-line bg-surface p-3 sm:flex sm:flex-col sm:p-0"
        >
          <Skeleton className="size-24 rounded-control sm:h-24 sm:w-full sm:rounded-none" />
          <div className="grid content-start gap-2.5 sm:px-4 sm:pt-3">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-5 w-2/5" />
          </div>
          <Skeleton className="col-span-2 h-11 rounded-control sm:mx-4 sm:mb-4" />
        </div>
      ))}
    </div>
  )
}
