---
model: gpt-6.2-sol
last-updated: 07-12-2026
user: varunteja
---

# Private chat with your Secret Santa

After the draw, matched players get a floating **Santa chat** button in their room. Each player can send text to the Santa assigned to them and react with emoji to messages from the recipient they drew.

## Room experience

- [x] Add the button at the bottom right of the [room page](../../../app/rooms/[roomCode]/page.tsx), clear of the mobile safe area. Use the shared [Sheet](../../../../../packages/ui/src/components/sheet.tsx) with a scrollable message list and a visible close control. Give the button and emoji controls accessible labels and restore focus when the sheet closes.
- [x] Open on **Message my Santa** with a text composer and incoming reactions beside each message. Label the other person **Your Secret Santa**. In **My match**, show messages from the person the player drew, with emoji controls as the only reply action. Start with 👍, ❤️, 👀, and 🎁. Allow one reaction per message, which Santa can replace or remove.
- [x] Subscribe to messages when the sheet opens. Load the latest page in chronological order with an option to load older messages. Show loading, empty, and send-error states. Keep a failed draft available to retry, and close or reset the sheet when its draw changes.

## Backend and privacy

- [x] Add a Secret Santa message table keyed by the current `santa_room_assignments` ID. Store message text, creation time, and an optional emoji reaction on the same row. Add the recipient lookup index alongside the existing Santa lookup index. Use the app-specific tables so the feature works for new rooms and migrated draws. [Secret Santa schema](../../../../../packages/games-convex-backend/convex/lib/santa.schema.ts)
- [x] Reuse room membership checks and verify that both parties still belong to the room and the assignment belongs to the current completed draw. The server resolves the caller’s two roles. Only the recipient can send text on an assignment, and only its Santa can react. Limit text length and send bursts, cap history pages, and validate reactions against the fixed emoji list on the server. Return message IDs, text, timestamps, and reactions while keeping Santa’s profile, guest ID, and assignment ID out of their recipient’s chat response. Hosts see only their own conversations, even if the draw is revealed to them. [Current membership and assignment checks](../../../../../packages/games-convex-backend/convex/secretSanta.ts)
- [x] Verify the viewer’s own assignment ID on writes so a stale composer after a redraw cannot send a draft to a newly assigned Santa. For reactions, also verify that the message belongs to the current assignment the viewer is Santa for. Redraw, reset, and removal revoke access to old threads immediately. Host transfer leaves threads accessible to the same players. Age out stored messages through the existing 45-day Santa cleanup. [Santa cleanup](../../../../../packages/games-convex-backend/convex/cleanup.ts)

## Verification

- [x] On a disposable Convex deployment, use at least three matched players to verify that text and reactions update live in the correct views, Santa can replace or remove a reaction, and a late joiner gets chat access only after being matched.
- [x] Call the Convex mutations directly to verify that Santa cannot send text on their recipient’s thread. Reject outsider and cross-room access, forged message IDs, arbitrary reaction text, and stale writes after redraw. Verify that a host cannot read other chats and the responses keep Santa’s identity private.
- [x] Confirm history is inaccessible after a reset or removal, a redraw starts fresh, and cleanup removes expired rows. Check the floating button, scrolling, composer, keyboard navigation, and focus restoration on a narrow mobile viewport. Regenerate the Convex API, typecheck the backend, and run the Secret Santa typecheck, lint, build, and integration tests.
