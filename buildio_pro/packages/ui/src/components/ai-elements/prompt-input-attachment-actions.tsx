import { captureScreenshot } from "@workspace/ui/components/ai-elements/prompt-input-files";
import { ImageIcon, Monitor } from "lucide-react";
import type { ComponentProps } from "react";
import { useCallback } from "react";

import { usePromptInputAttachments } from "@workspace/ui/components/ai-elements/prompt-input-provider";
import { DropdownMenuItem } from "@workspace/ui/components/dropdown-menu";
import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";

// Menu items are Base UI `<div>`s, so their click events carry the
// `preventBaseUIHandler` extras on top of the DOM `MouseEvent`.
type DropdownMenuItemClickEvent = Parameters<
  NonNullable<ComponentProps<typeof DropdownMenuItem>["onSelect"]>
>[0];

export type PromptInputActionAddAttachmentsProps = ComponentProps<
  typeof DropdownMenuItem
> & {
  label?: string;
};

export const PromptInputActionAddAttachments = ({
  label = "Add photos or files",
  ...props
}: PromptInputActionAddAttachmentsProps) => {
  const attachments = usePromptInputAttachments();

  const handleSelect = useCallback(
    (e: DropdownMenuItemClickEvent) => {
      e.preventDefault();
      attachments.openFileDialog();
    },
    [attachments],
  );

  return (
    <DropdownMenuItem {...props} onClick={handleSelect} closeOnClick={false}>
      <ImageIcon className="mr-2 size-4" /> {label}
    </DropdownMenuItem>
  );
};

export type PromptInputActionAddScreenshotProps = ComponentProps<
  typeof DropdownMenuItem
> & {
  label?: string;
};

export const PromptInputActionAddScreenshot = ({
  label = "Take screenshot",
  onClick,
  ...legacyProps
}: PromptInputActionAddScreenshotProps) => {
  const [onSelect, props] = splitLegacyProp(legacyProps, "onSelect");
  const attachments = usePromptInputAttachments();

  const handleSelect = useCallback(
    async (event: DropdownMenuItemClickEvent) => {
      onSelect?.(event);
      onClick?.(event);
      if (event.defaultPrevented) {
        return;
      }

      try {
        const screenshot = await captureScreenshot();
        if (screenshot) {
          attachments.add([screenshot]);
        }
      } catch (error) {
        if (
          error instanceof DOMException &&
          (error.name === "NotAllowedError" || error.name === "AbortError")
        ) {
          return;
        }
        throw error;
      }
    },
    [onSelect, onClick, attachments],
  );

  return (
    <DropdownMenuItem {...props} onClick={handleSelect}>
      <Monitor className="mr-2 size-4" />
      {label}
    </DropdownMenuItem>
  );
};
