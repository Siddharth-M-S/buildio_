import { ExternalLink } from "lucide-react";

import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";

export function OpenInNewTabBtn({ fileUrl }: Readonly<{ fileUrl: string }>) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <a href={fileUrl} target="_blank" rel="noreferrer">
            <Button size={"icon"} className="cursor-pointer" variant={"default"}>
              <ExternalLink />
            </Button>
          </a>
        }
      />
      <TooltipContent>
        <p>Open in new tab</p>
      </TooltipContent>
    </Tooltip>
  );
}
