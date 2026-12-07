---
last-updated: 07-12-2026
status: in progress
---

# Secret Santa exchange improvements

Use the existing Next.js app, shared UI and game components, and shared Convex
backend. Develop against a separate Convex deployment with its own data. Submit
each change from the contributor's fork when ready for upstream review.

## Draw reset feedback

- [x] Confirm that the existing removal dialog warns the host that removing a
  participant after the draw clears the current assignments.
- [x] Surface a room-visible reset notice from persisted Convex state so
  participants who reload or return later know their previous assignment expired.
- [x] Verify host-only actions and the absence of stale assignments after a reset.
- [ ] Verify host cancellation and live notice rendering in two browsers.

## Cross-device recovery

- [x] Use a Secret Santa server route to verify Google OAuth and link the
  provider subject to the existing shared Convex user ID.
- [x] Add optional Google sign-in and an explicit guest-account linking flow.
  Require proof of the current guest session and authenticated Google identity.
  Preserve the original user ID and prevent conflicting account links.
- [x] Verify backend recovery, conflicting links, and preservation of host permissions.
- [ ] Verify the live Google redirect and recovery from a fresh browser with
  configured OAuth credentials. See the app’s `.env.example`.

## Email sign-in

- [x] Send a single-use six-digit code through Resend. Bind a link attempt to
  the current guest profile and preserve its user ID when verified.
- [x] Expire codes after ten minutes, limit attempts and delivery, and prune
  old challenges. Store a keyed digest in Convex.
- [ ] Verify live email delivery with a verified Resend sender. Configure
  the server environment using the app’s `.env.example`.

## Exchange date and reminders

- [x] Add an optional exchange date to Secret Santa's Convex room state. Add
  host controls and display the date to members. Make date and time zone
  semantics explicit and support existing rooms without a date.
- [x] Show host progress for joins, wishlists, and match views. Scope match-view
  status to the current draw and keep recipient identities private.
- [x] Show in-app reminders in the final seven days and on the exchange day.
  Derive them from current room progress and the UTC exchange date.
- [x] Verify host authorization, date changes, redraw behavior, and privacy.

## Private chat for each assignment

- [x] After the draw, let participants message their assigned recipient or
  the Santa who drew them. Label the conversations **My recipient** and
  **My Secret Santa**. If the same two people draw each other, keep each
  assignment's conversation separate.
- [x] Store messages in Convex under the assignment. On each read and send,
  verify that the caller is a current room member and belongs to that
  assignment. Give hosts access only to their own conversations.
- [x] Hide the Santa's identity from the recipient until the existing reveal
  rules allow disclosure. Keep identifying fields out of recipient-facing
  message data before reveal.
- [x] Close chats on reset or redraw and revoke access when a participant
  leaves or is removed. Keep previous messages out of new assignments.
- [x] Verify two-way messaging, anonymity, current membership, and access
  after a redraw, including reciprocal assignments in a two-person room.

## Verification

- [x] Run Secret Santa lint, typecheck, and build from `buildio_pro/`.
- [x] Typecheck shared backend changes and run Secret Santa integration tests
  with `SECRET_SANTA_TEST_CONVEX_URL` set to a disposable development deployment.
