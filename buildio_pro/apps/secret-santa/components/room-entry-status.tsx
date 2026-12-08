import { Button } from "@workspace/ui/components/button";
import Link from "next/link";

export function RoomEntryStatus({
  message,
  exitHref,
  onRetry,
}: {
  message: string;
  exitHref?: "/" | "/rooms";
  onRetry?: () => void;
}) {
  return (
    <div className="flex min-h-[calc(100vh-10rem)] flex-col items-center justify-center gap-4 p-4 text-center text-muted-foreground">
      <p role="status">{message}</p>
      <div className="flex min-h-10 items-center gap-2">
        {onRetry && <Button onClick={onRetry}>Retry</Button>}
        {exitHref === "/" && (
          <Button variant="outline" onClick={() => window.location.assign("/")}>
            Back to home
          </Button>
        )}
        {exitHref === "/rooms" && (
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/rooms">Back to rooms</Link>}
          />
        )}
      </div>
    </div>
  );
}
