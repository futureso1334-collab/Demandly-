export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 max-w-full rounded-lg bg-stone-200/80 dark:bg-slate-700/50" />
      <div className="h-4 w-72 max-w-full rounded bg-stone-200/70 dark:bg-slate-700/40" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-stone-200/70 dark:bg-slate-700/40" />
        ))}
      </div>
      <div className="h-56 rounded-2xl bg-stone-200/60 dark:bg-slate-700/30" />
    </div>
  );
}
