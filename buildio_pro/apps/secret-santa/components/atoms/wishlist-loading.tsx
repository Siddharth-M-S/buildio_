import { Skeleton } from "@workspace/ui/components/skeleton";

export function WishlistLoading() {
  return (
    <div
      className="santa-wishlist-empty flex min-h-32 flex-col items-center justify-center gap-3"
      role="status"
    >
      <span className="text-sm text-muted-foreground">Loading wishlist…</span>
      <Skeleton
        aria-hidden="true"
        className="h-4 w-2/3 bg-primary/10 motion-reduce:animate-none"
      />
      <Skeleton
        aria-hidden="true"
        className="h-4 w-1/2 bg-primary/10 motion-reduce:animate-none"
      />
    </div>
  );
}
