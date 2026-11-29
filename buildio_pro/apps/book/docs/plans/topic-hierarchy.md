---
model: gpt-6.2-sol
last-updated: 29-11-2026
user: varunteja
---

# Topic hierarchy: topics → folders → books

**Status:** Ongoing. Topic scoping is implemented. Manual verification on the
development deployment is pending.
**Goal:** Switching topics updates the folder tree and bookshelf to show the
selected topic's folders and books.

## Design decisions

1. **Required `topic_id`, not optional.** Convex indexes do not match `undefined`
   fields (the existing `by_parent` top-level workaround exists for exactly this
   reason). Optional fields would push that pain into the main list path. Fields are
   required and a one-time backfill assigns legacy rows to the default topic.
2. **Two-step deploy.** Convex validates schema on read, so old rows missing
   `topic_id` would break a single-step deploy. Order: deploy with optional field +
   backfill mutation → run backfill → tighten to required → deploy again.
3. **Topic delete blocks when non-empty.** Deleting a topic with folders or books
   throws "Topic is not empty…". No cascade (reading notes must not be silently
   destroyed), matches the existing "permanently deleted" dialog copy.
4. **Favourites stays global.** `/home/favourites` remains a cross-topic view.
5. **Folder membership is covered by the [folder-notes plan](notes-in-folders.md).**
   The implementation adds optional `books.folder_id`, `books.listByFolder`, and
   `/home/notes/f/[folderId]`. Deleting a folder unfiles its notes.

## Implementation

- [x] Require `topic_id` on folders and books. Use `by_topic_created` for
  topic-scoped lists and top-level folder counts.
- [x] Pass the selected topic to folder and book creation. Book titles remain
  unique across topics.
- [x] Block deletion of a topic that still contains folders or books.
- [x] Share the active topic between the sidebar and bookshelf through
  `TopicProvider`. Persist the selected topic locally and fall back to the
  default or first available topic when the saved selection disappears.
- [x] Keep favourites global and individual note links addressable by ID.

## Verification

- [x] `pnpm --filter=book typecheck` and `pnpm --filter=book lint` both pass clean.
- [ ] Manual smoke (needs the deployed backend):
  1. Legacy folders/books all appear under the default "Second Brain" topic.
  2. Create a second topic → folder tree and bookshelf are empty.
  3. Add a folder and book there; switch back and forth — data follows topics.
  4. Deleting a non-empty topic errors cleanly; deleting an empty topic works and
     selection falls back to the default topic.
  5. Stale localStorage topic id falls back gracefully (already handled — retest).

## Development deployment

When the Book development deployment needs a backend refresh, run
`pnpm --filter @workspace/book-convex-backend setup` from `buildio_pro/`.
The package loads its target from `.env.local`. The schema currently requires
`topic_id`, and the temporary backfill step is historical.
