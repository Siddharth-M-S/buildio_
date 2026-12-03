---
model: gpt-6.2-sol
last-updated: 02-12-2026
user: varunteja
---

# Share wishlists within a Secret Santa room

Current room members can view each other's wishlists before and after the draw. This includes existing wishlists and participants who join later. Only the wishlist owner can add or remove items.

## Implementation

- [x] Update [My Wishlist](../../../components/wishlist-editor.tsx) to explain that anyone who joins the room can see the list.
- [x] Add a read-only Convex query that confirms the viewer and wishlist owner are current members of the same room. Reuse the existing wishlist index and 20-item cap. Return item data only, independently of the draw and assignment queries. The existing schema supports both existing and new wishlists.
- [x] Add **View wishlist** beside each other participant in [Around the tree](../../../components/participants.tsx). Open a shared dialog and subscribe to the selected participant's list on demand. Reuse the existing item rows and cached previews. Show loading, empty, and unavailable states. Keep the assigned recipient's list available from the match view and keep editing in **My Wishlist**.

## Verification

- [x] Verify that participants can browse existing and new wishlists before and after the draw, late joiners can browse after joining, and item updates appear live. Confirm the assigned Santa can open the recipient's list from the match view.
- [x] Verify that a valid token without room membership cannot read lists, that a member cannot fetch a target from another room, and that participant removal revokes access. Confirm only the owner can add or remove items and that wishlist browsing returns no assignments.
- [x] Build and lint Secret Santa, typecheck the shared Convex backend, and run all four Secret Santa integration tests against a disposable local deployment. Verify the dialog in Chromium at 320 × 480, including scrolling, keyboard navigation, and focus restoration.
