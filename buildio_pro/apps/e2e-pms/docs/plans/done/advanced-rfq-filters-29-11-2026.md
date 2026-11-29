---
model: gpt-6.2-sol
last-updated: 29-11-2026
user: varunteja
---

# Advanced RFQ filters and shareable links

Start with RFQs. Applying advanced filters through the form or an AI voice command opens a link such as `/rfqs?view=<id>`. Anyone signed in to the current PMS demo workspace can open the link. It restores the selected filters and queries current RFQ data on every load.

## Implementation

- [x] Extend the RFQ filter schema with multiple plants, a due-date range, and a maximum supplier response count. Keep the existing search, status, part category, and follow-up filters. Validate allowed values and bounds on the server. Match any selected plant and combine different fields with AND.
- [x] Extend the AI command schema to accept typed RFQ filters. The RFQ form and voice command use the same server-side validation and apply logic. Invalid manual input gets a field error. Ambiguous or unsupported voice requests get a clarification before any view is saved.
- [x] Store an opaque ID, schema version, validated filter JSON, and creation timestamp in the local SQLite `rfq_filter_views` table or in Netlify Blobs on the hosted demo. Require a PMS session to create or read a view. Applying advanced filters saves the complete filter object under a new ID so previously shared links keep their criteria.
- [x] Keep the RFQ page server-rendered. When `view` is present, resolve the stored object, populate the controls from it, and use it as the source of filter criteria. Extend the existing parameterized SQLite query for both row count and paginated results. Applying filters starts on page 1, pagination keeps the view ID, and reset returns to `/rfqs`. Show a clear unavailable-view message for missing or invalid IDs.
- [x] Add **Copy link** for applied advanced filters. Simple filters retain ordinary GET URLs and existing voice navigation. Add nuqs only if URL-backed controls later need reactive updates. Use `shallow: false` for changes that must rerun the server query.

## Verification

- [x] Confirm the form and AI return the same RFQs for an example combining two plants, a due date, and zero supplier responses. Cover invalid ranges, unknown plants, and the zero-response boundary.
- [x] Refresh the link and open it in a second signed-in session. Confirm identical controls, current results, and pagination. Verify sign-in is required and a later edit leaves the original link intact.
- [x] Check unknown view IDs, reset, existing simple filter URLs, and RFQ detail navigation. Run the app lint, typecheck, and focused checks.

## What I need from you

Nothing. Netlify provides the shared storage for the hosted demo.

## What’s next

Open an advanced view on RFQs and select **Copy link** to share the criteria.
