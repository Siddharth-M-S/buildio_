"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useMutation, useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { toast } from "sonner";

import { WishItemForm } from "@/components/wish-item-form";
import { WishItemRow } from "@/components/wish-item-row";
import { useLinkPreviews } from "@/hooks/use-link-previews";

export function WishlistEditor() {
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();

  const items = useQuery(
    api.secretSanta.getMyWishlist,
    userToken ? { roomCode, userToken } : "skip",
  );
  const addWishItem = useMutation(api.secretSanta.addWishItem);
  const updateWishItem = useMutation(api.secretSanta.updateWishItem);
  const removeWishItem = useMutation(api.secretSanta.removeWishItem);

  useLinkPreviews(roomCode, userToken, items);

  const handleRemove = async (itemId: Id<"santa_room_wishlist_items">) => {
    try {
      await removeWishItem({
        roomCode,
        userToken,
        itemId,
      });
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to remove item"));
      console.error(error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">My Wishlist 📝</CardTitle>
        <CardDescription>
          Gift ideas for your Santa to sniff out. Anyone who joins this room can
          see your list.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <WishItemForm
          onSave={(itemText, itemLink) =>
            addWishItem({ roomCode, userToken, itemText, itemLink })
          }
        />

        <AutoHeight deps={[items?.length]}>
          {items && items.length > 0 ? (
            <ul className="space-y-2">
              {items.map((item) => (
                <WishItemRow
                  key={item._id}
                  item={item}
                  linkLabel="Link"
                  editAction={
                    <WishItemForm
                      item={item}
                      onSave={(itemText, itemLink) =>
                        updateWishItem({
                          roomCode,
                          userToken,
                          itemId: item._id,
                          itemText,
                          itemLink,
                        })
                      }
                    />
                  }
                  onRemove={handleRemove}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nothing here yet — drop your first wish! 🌟
            </p>
          )}
        </AutoHeight>
      </CardContent>
    </Card>
  );
}
