"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import React from "react";

type WishlistItem = {
  _id: Id<"santa_room_wishlist_items">;
  item_link?: string | null;
  item_image?: string | null;
};

// Requests a thumbnail when a wishlist item first gains or changes its link.
export function useLinkPreviews(
  roomCode: string,
  userToken: string,
  items?: WishlistItem[],
) {
  const fetchLinkPreview = useAction(api.linkPreview.fetchLinkPreview);
  const previousLinks = React.useRef(new Map<WishlistItem["_id"], string>());

  React.useEffect(() => {
    if (!userToken || !items) return;
    const currentLinks = new Map<WishlistItem["_id"], string>();
    for (const item of items) {
      if (!item.item_link) continue;
      currentLinks.set(item._id, item.item_link);
      if (
        item.item_image ||
        previousLinks.current.get(item._id) === item.item_link
      )
        continue;
      fetchLinkPreview({ roomCode, userToken, itemId: item._id }).catch(
        (error) => {
          console.warn("Link preview fetch failed:", error);
        },
      );
    }
    previousLinks.current = currentLinks;
  }, [items, roomCode, userToken, fetchLinkPreview]);
}
