import { cardSurface } from '@/lib/ui';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-line/60 ${className}`}
    />
  );
}

export function PageHeaderSkeleton({ withAction = false }: { withAction?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-9 w-56 sm:w-72" />
        <Skeleton className="h-4 w-72 max-w-full sm:w-96" />
      </div>
      {withAction && <Skeleton className="h-10 w-36 rounded-full" />}
    </div>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className={`${cardSurface} flex flex-col justify-between p-5`}>
      <Skeleton className="mb-4 aspect-video w-full rounded-xl" />
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-14" />
      </div>
    </div>
  );
}

export function CourseGridSkeleton({ count = 6, withFilters = false }: { count?: number; withFilters?: boolean }) {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading content">
      <PageHeaderSkeleton />
      {withFilters && (
        <div className={`${cardSurface} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5`}>
          <Skeleton className="h-10 w-full rounded-xl lg:col-span-2" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, index) => (
          <CourseCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading details">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="flex flex-wrap gap-2 pt-2">
            <Skeleton className="h-9 w-36 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
        </div>
        <div className={`${cardSurface} space-y-4 p-5`}>
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>

      <div className={`${cardSurface} divide-y divide-line`}>
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-7 w-7 rounded-full" />
              <Skeleton className="h-4 w-48 sm:w-72" />
            </div>
            <Skeleton className="h-3 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LearnSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading lesson player">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-64 sm:w-96" />
        </div>
        <Skeleton className="h-4 w-36" />
      </div>
      <Skeleton className="h-1.5 w-full rounded-full" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="aspect-video w-full rounded-[var(--radius)]" />
          <div className={`${cardSurface} flex items-center justify-between gap-4 p-4`}>
            <div className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-52 sm:w-72" />
            </div>
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>
        <div className={`${cardSurface} space-y-4 p-5`}>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <PageHeaderSkeleton />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-28 rounded-full" />
        ))}
      </div>
      <div className={`${cardSurface} grid gap-4 p-5 sm:grid-cols-3`}>
        <Skeleton className="aspect-video w-full rounded-xl" />
        <div className="space-y-3 sm:col-span-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <CourseCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export function AdminListSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading admin">
      <div className="flex gap-2 overflow-hidden border-b border-line pb-4">
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-20 shrink-0 rounded-lg" />
        ))}
      </div>
      <PageHeaderSkeleton withAction />
      <div className={`${cardSurface} divide-y divide-line`}>
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-56 sm:w-80" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-9 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
