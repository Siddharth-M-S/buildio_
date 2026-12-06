export function DocumentLoadingRows({ rows }: { rows: number }) {
  const count = Math.min(Math.max(rows, 1), 6);
  return (
    <div className="flex flex-col gap-2 px-2 py-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-6 w-full animate-pulse rounded bg-muted" />
      ))}
    </div>
  );
}
