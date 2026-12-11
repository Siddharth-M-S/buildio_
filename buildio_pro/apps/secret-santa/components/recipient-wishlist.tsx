"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useQuery } from "convex/react";
import { Gift } from "lucide-react";
import { useParams } from "next/navigation";

import { WishItemRow } from "@/components/wish-item-row";
import { useLinkPreviews } from "@/hooks/use-link-previews";

export function RecipientWishlist() {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();

  const items = useQuery(
    api.secretSanta.getWishlistOfRecipient,
    userToken ? { roomCode: roomCode as string, userToken } : "skip",
  );

  useLinkPreviews(roomCode as string, userToken, items);

  return (
    <Card className="santa-letter">
      <CardHeader>
        <CardTitle className="santa-card-heading">
          <Gift aria-hidden="true" />
          Your match’s wishlist
        </CardTitle>
        <CardDescription>Gift ideas shared by your match.</CardDescription>
      </CardHeader>
      <CardContent>
        {items && items.length > 0 ? (
          <ul className="space-y-2">
            {items.map((item) => (
              <WishItemRow key={item._id} item={item} linkLabel="View" />
            ))}
          </ul>
        ) : items && items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No wishlist items yet. Time for some detective work! 🔍
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Loading wishlist… ⏳</p>
        )}
      </CardContent>
    </Card>
  );
}
