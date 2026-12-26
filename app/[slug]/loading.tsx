export default function StorePageLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading store page">
      {/* Identity Card Skeleton */}
      <div className="medical-card p-6">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-slate-200" />
          <div className="flex-1 space-y-2.5">
            <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-32 animate-pulse rounded-full bg-slate-100" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
          </div>
        </div>

        {/* Quick Actions Skeleton */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div className="h-12 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-12 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>

      {/* Contact Section Skeleton */}
      <div className="medical-card p-6">
        <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}