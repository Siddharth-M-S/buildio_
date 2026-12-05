"use client";

import { api } from "@workspace/book-convex-backend/convex/_generated/api";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible";
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@workspace/ui/components/sidebar";
import { useQuery } from "convex/react";
import {
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
  StarIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { FolderMenu, type DialogState } from "@/components/folder-menu";
import { FolderNoteRow } from "@/components/folder-note-row";
import type { FolderNode } from "@/lib/folders";

function FolderTrigger({
  node,
  hasChildren,
  open,
  topLevel,
}: {
  node: FolderNode;
  hasChildren: boolean;
  open: boolean;
  topLevel: boolean;
}) {
  const pathname = usePathname();
  const href = `/home/notes/f/${node.id}`;
  const Icon = open && hasChildren ? FolderOpenIcon : FolderIcon;

  const favoriteMark = node.isFavorite ? (
    <StarIcon className="size-3.5 shrink-0 fill-current text-amber-500" />
  ) : null;

  const disclosure = hasChildren ? (
    <CollapsibleTrigger
      type="button"
      aria-label={`${open ? "Collapse" : "Expand"} folder ${node.name}`}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring group-data-[collapsible=icon]:hidden"
    >
      <ChevronRightIcon
        className="size-4 group-data-open/collapsible:rotate-90 motion-safe:transition-transform"
        aria-hidden
      />
    </CollapsibleTrigger>
  ) : null;

  if (topLevel) {
    // Main folders align with other menu items; the chevron hugs the right
    // edge instead of padding the front.
    return (
      <div className="flex min-w-0 items-center pr-8 group-data-[collapsible=icon]:pr-0">
        <SidebarMenuButton
          isActive={pathname === href}
          tooltip={node.name}
          className="min-w-0 flex-1"
          render={
            <Link href={href}>
              <Icon />
              <span className="truncate">{node.name}</span>
              {favoriteMark}
            </Link>
          }
        />
        {disclosure}
      </div>
    );
  }
  return (
    <div className="flex min-w-0 items-center">
      {/* Disclosure chevron leads the row; leaves keep an invisible spacer
          so folder icons stay aligned at every depth. */}
      {disclosure ?? <span className="size-6 shrink-0" aria-hidden />}
      <SidebarMenuSubButton isActive={pathname === href}
        render={
          <Link
            href={href}
            // Reserve room for the hover action so it never covers the label.
            className="min-w-0 flex-1 gap-2 pr-7 text-left"
          >
            <Icon />
            <span className="truncate">{node.name}</span>
            {favoriteMark}
          </Link>
        }
      />
    </div>
  );
}

/** Renders a folder row (with optional nested children) at the given level. */
export function FolderRow({
  node,
  topLevel,
  onOpenDialog,
}: {
  node: FolderNode;
  topLevel: boolean;
  onOpenDialog: (dialog: DialogState) => void;
}) {
  const [open, setOpen] = useState(true);
  // Each folder row subscribes to its own notes so the collapsed tree can
  // reveal them; folder counts are small, so per-row queries stay cheap.
  const notes = useQuery(api.books.listInFolder, { folderId: node.id });
  const hasNotes = (notes?.length ?? 0) > 0;
  const hasChildren = node.children.length > 0 || hasNotes;
  const trigger = (
    <FolderTrigger
      node={node}
      hasChildren={hasChildren}
      open={open}
      topLevel={topLevel}
    />
  );
  const content = (
    <>
      {/* Row-scoped hover group: wraps only the trigger and action so
          hovering one nested row never reveals another row's actions. */}
      <div className="group/folder-row relative">
        {trigger}
        <FolderMenu node={node} onOpenDialog={onOpenDialog} />
      </div>
      {hasChildren ? (
        <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-out data-starting-style:h-0 data-ending-style:h-0">
          {/* Cap the recursive indent: the stock mx-3.5 px-2.5 costs 48px per
              level, which starves depth-6 labels of any width. */}
          <SidebarMenuSub className="ml-2.5 mr-0 pl-1.5 pr-0">
            {node.children.map((child) => (
              <FolderRow
                key={child.id}
                node={child}
                topLevel={false}
                onOpenDialog={onOpenDialog}
              />
            ))}
            {notes?.map((note) => (
              <FolderNoteRow key={note.id} note={note} />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      ) : null}
    </>
  );

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="group/collapsible"
      render={
        topLevel ? (
          <SidebarMenuItem>{content}</SidebarMenuItem>
        ) : (
          <SidebarMenuSubItem>{content}</SidebarMenuSubItem>
        )
      }
    />
  );
}
