---
model: gpt-6.1-sol
last-updated: 08-12-2026
user: varunteja
---

# Guest and Google login

- [x] Preserve existing guest access and data.
- [x] Wire Convex Auth 2.1.0's Google component, provider and custom Santa user table.
- [x] Add Next.js auth handlers, client token refresh, login choices and sign-out.
- [x] Resolve Google profiles from verified sessions and reject guest-token access to them.
- [x] Add an offline authorization regression check and document OAuth setup.
- [x] Configure OAuth credentials on production and development, with the matching frontend origins.
- [x] Push the development backend; verify guest registration, room creation and wishlist access.
- [x] Release the production backend and frontend after explicit approval.
- [x] Remove the failing Netlify Node proxy; keep refresh in the Convex Auth client and auth routes.
- [x] Verify live pages, Google authorization/cancellation and auth endpoint rejection paths.
- [ ] Verify a real Google account sign-in, reload and sign-out in the browser.

Production is live at https://secret-santa.buildio.pro. Development now uses the current app-aware API, resolving the old `user:createUser` validator error. Guest and Google profiles are separate; account merging is outside this change. A real Google account round trip still needs a browser check.
