"use client";
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-items-center p-6">
      <div className="card w-full max-w-md p-6 text-center">
        <h1 className="font-display text-xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-600">We could not load this page. Check your connection and try again.</p>
        <button type="button" className="btn-primary mt-5" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
