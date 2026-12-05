import { CopyBtn } from "@workspace/game-ui/components/atoms/copy-btn";
import { ShareBtn } from "@workspace/game-ui/components/atoms/share-btn";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { Copy, Menu } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";

export function PokerBoardHeader({ roomName }: { roomName?: string }) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";

  return (
    <div className="w-full flex justify-between gap-2 items-center">
      <div
        className="flex flex-row items-center gap-4 animate-in fade-in slide-in-from-right-8 duration-500 ease-out"
        style={{ animationDelay: "0ms", animationFillMode: "backwards" }}
      >
        <p className="font-bold text-lg text-primary underline underline-offset-8">
          {roomName}
        </p>
      </div>
      <div
        className="hidden flex-row items-center justify-end gap-2 sm:flex animate-in fade-in slide-in-from-right-8 duration-500 ease-out"
        style={{ animationDelay: "70ms", animationFillMode: "backwards" }}
      >
        <Link href={"/room"}>
          <Button variant={"destructive"} className="cursor-pointer">
            Leave Room
          </Button>
        </Link>
        <CopyBtn text={roomCode as string} disableTooltip>
          <Copy className="mr-0 sm:mr-2" />
          <span className="hidden sm:inline-block">Copy Room Code</span>
        </CopyBtn>
        <ShareBtn size="icon-sm" variant="outline" />
      </div>
      <div
        className="sm:hidden animate-in fade-in slide-in-from-right-8 duration-500 ease-out"
        style={{ animationDelay: "70ms", animationFillMode: "backwards" }}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="icon-sm" aria-label="Room actions">
                <Menu />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem render={<Link href="/room">Leave Room</Link>} />
            <DropdownMenuItem
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(roomCode as string);
                  toast.success("Copied to clipboard");
                } catch (error) {
                  toast.error("Failed to copy");
                  console.error("Failed to copy: ", error);
                }
              }}
            >
              Copy Room Code
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  toast.success("Share link copied");
                } catch (error) {
                  toast.error("Failed to copy");
                  console.error("Failed to copy: ", error);
                }
              }}
            >
              Share
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
