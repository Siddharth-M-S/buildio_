"use client";

import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
} from "@workspace/ui/components/animate-ui/components/base/tabs";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Separator } from "@workspace/ui/components/separator";
import { toast } from "sonner";

export function TabsDemo() {
  return (
    <Tabs defaultValue="account" className="w-full">
      <TabsList className="w-full sm:w-fit">
        <TabsTab value="account">Account</TabsTab>
        <TabsTab value="workspace">Workspace</TabsTab>
        <TabsTab value="advanced" disabled>
          Advanced
        </TabsTab>
      </TabsList>
      <TabsPanel value="account" className="rounded-md border p-4 text-sm">
        Account settings content.
      </TabsPanel>
      <TabsPanel value="workspace" className="rounded-md border p-4 text-sm">
        <div className="flex items-center gap-2">
          <Badge>Pro</Badge> Workspace settings content.
        </div>
        <Separator className="my-3" />
        <Button
          size="sm"
          variant="outline"
          onClick={() => toast.info("Workspace saved")}
        >
          Save
        </Button>
      </TabsPanel>
      <TabsPanel value="advanced" className="rounded-md border p-4 text-sm">
        Disabled tab content.
      </TabsPanel>
    </Tabs>
  );
}
