"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { Share2 } from "lucide-react";
import { toast } from "sonner";

type ShareBtnProps = React.ComponentProps<typeof Button>;

export function ShareBtn({ children, ...props }: Readonly<ShareBtnProps>) {
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Share link copied");
    } catch (error) {
      toast.error("Failed to copy");
      console.error("Failed to copy: ", error);
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button onClick={handleCopyLink} className="cursor-pointer" {...props}>
            <Share2 />
            {children}
          </Button>
        }
      />
      <TooltipContent>
        <p>Click to share</p>
      </TooltipContent>
    </Tooltip>
  );
}
