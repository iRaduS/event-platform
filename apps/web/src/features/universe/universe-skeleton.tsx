import { Skeleton } from '@/components/ui/skeleton';

/** Same shape as the loaded page: one hero, three cards. */
export function UniverseSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      <Skeleton className="h-[300px] rounded-card bg-surface-3" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[340px] rounded-card bg-surface-3" />
        ))}
      </div>
    </div>
  );
}
