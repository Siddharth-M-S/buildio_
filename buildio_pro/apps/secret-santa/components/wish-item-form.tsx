"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { ListPlus, Pencil } from "lucide-react";
import { useId, useState, type SubmitEvent } from "react";
import { toast } from "sonner";

const labelClass =
  "w-24 shrink-0 border-r border-input px-3 text-sm text-muted-foreground";
const inputClass =
  "rounded-none border-0 bg-transparent shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent";

export function WishItemForm({
  item,
  onSave,
}: Readonly<{
  item?: { item_text: string; item_link?: string };
  onSave: (itemText: string, itemLink?: string) => Promise<null>;
}>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [itemText, setItemText] = useState("");
  const [itemLink, setItemLink] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const submitDisabled = isSaving || !itemText.trim();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitDisabled) return;

    setIsSaving(true);
    try {
      await onSave(itemText, itemLink.trim() || undefined);
      setOpen(false);
      setItemText("");
      setItemLink("");
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          item ? "Failed to save item" : "Failed to add item",
        ),
      );
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  }

  const form = (
    <form onSubmit={handleSubmit}>
      <div className="overflow-hidden rounded-xl border shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
        <div className="flex items-center">
          <label htmlFor={`${id}-name`} className={labelClass}>
            Name
          </label>
          <Input
            id={`${id}-name`}
            placeholder="Eg: A cozy blanket"
            value={itemText}
            onChange={(event) => setItemText(event.target.value)}
            maxLength={200}
            disabled={isSaving}
            className={inputClass}
          />
        </div>
        <div className="flex items-center border-t border-input">
          <label htmlFor={`${id}-link`} className={labelClass}>
            Link
          </label>
          <Input
            id={`${id}-link`}
            type="url"
            placeholder="Optional — eg: https://www.amazon.in/..."
            value={itemLink}
            onChange={(event) => setItemLink(event.target.value)}
            maxLength={500}
            disabled={isSaving}
            className={inputClass}
          />
        </div>
        {!item && (
          <Button
            type="submit"
            disabled={submitDisabled}
            className="w-full cursor-pointer rounded-none border-t"
          >
            <ListPlus />
            {isSaving ? "Adding…" : "Add to wishlist"}
          </Button>
        )}
      </div>
      {item && (
        <DialogFooter className="mt-4">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitDisabled}>
            {isSaving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      )}
    </form>
  );

  if (!item) return form;

  return (
    <Dialog
      animated
      open={open}
      onOpenChange={(nextOpen) => {
        if (isSaving) return;
        if (nextOpen) {
          setItemText(item.item_text);
          setItemLink(item.item_link ?? "");
        }
        setOpen(nextOpen);
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <DialogTrigger
              render={<Button type="button" variant="ghost" size="icon-sm" />}
              className="shrink-0 cursor-pointer"
              aria-label={`Edit ${item.item_text}`}
            />
          }
        >
          <Pencil />
        </TooltipTrigger>
        <TooltipContent>Edit item</TooltipContent>
      </Tooltip>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Edit wishlist item</DialogTitle>
          <DialogDescription>
            Update the name or optional link.
          </DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
