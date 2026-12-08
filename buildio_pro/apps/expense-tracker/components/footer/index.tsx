import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { Copyright } from "lucide-react";

import { appConfig } from "@/app/appConfig";

export function Footer() {
  return (
    <MoreAppsFooter current="expense-tracker">
      <div className="mx-auto mt-6 flex min-h-16 items-center justify-center border-t px-4 pt-4">
        <p className="flex flex-wrap items-center justify-center gap-1 text-center text-sm leading-loose text-muted-foreground">
          <Copyright className="h-4 w-4" /> {new Date().getFullYear()}{" "}
          {appConfig.name}. All rights reserved.
        </p>
      </div>
    </MoreAppsFooter>
  );
}
