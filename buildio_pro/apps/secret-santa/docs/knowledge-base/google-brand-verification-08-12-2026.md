---
model: gpt-6.1-sol
last-updated: 08-12-2026
user: varunteja
---

# Google branding verification

Google reported six issues: unverified homepage ownership, insufficient privacy disclosures, a login-focused homepage, unclear app purpose, mismatched app names, and inability to confirm Google APIs Terms compliance. These findings do not by themselves establish that the app generates prohibited content. The screenshot asks for a clearer explanation of the app's purpose.

## App changes

The public homepage explains Secret Santa's gift-exchange features and links to the room flow instead of embedding sign-in. It remains available to signed-out and signed-in visitors. Room access continues to require a guest profile or Google sign-in. Privacy and terms links appear on the homepage and in the shared footer.

The privacy policy describes the Google permissions (`openid`, `email`, `profile`), received identity fields, account-link and session storage, uses, service providers, sharing, retention, revocation, and removal requests. The current backend creates a room profile using the Google name and stores the Google account link in the auth component; it does not copy Google email or picture into the room profile. No backend permissions or auth behavior changed for this verification fix.

These changes improve the verification submission; Google decides approval.

## Release status

Published on 8 December 2026 from [commit f498dd3](https://github.com/varunteja007006/buildio/commit/f498dd394eca38fc9833abdf1acfc26e668f0143). The shared Convex backend was deployed to production `next-condor-138`, followed by the [Secret Santa frontend](https://secret-santa.buildio.pro). [Netlify deployment logs](https://app.netlify.com/projects/secret-santa-0/deploys/6b181a24d8e67222b96e9e8b). Hosted builds remain stopped.

Validation passed: all 12 workspace builds, Secret Santa lint, Web typecheck, backend typecheck, and the offline guest/Google authorization test. Nine integration tests require a local Convex instance and were skipped. After deployment, the public homepage, privacy policy, terms, and rooms route returned HTTP 200; the homepage and privacy disclosures matched the new content, and the production backend rejected an invalid guest credential. A real Google account sign-in, reload, and sign-out check remains pending, along with the Google console branding settings and re-verification.

## Required account setup

1. In [Search Console](https://search.google.com/search-console), add a **Domain** property for `buildio.pro`. Copy its exact TXT verification value into the domain's DNS provider, then click **Verify**. Keep the TXT record in place. Use a Google account that also has Owner or Editor access to the OAuth project's Cloud Console. A verified parent domain covers its subdomains.
2. In [Google Auth Platform → Branding](https://console.cloud.google.com/auth/branding), select the Secret Santa project. Set the app name to **Secret Santa**, matching the website rather than the current `secret-santa`. Confirm the support and developer contact emails.
3. Set the homepage to `https://secret-santa.buildio.pro/`, privacy policy to `https://secret-santa.buildio.pro/privacy-policy`, and terms to `https://secret-santa.buildio.pro/terms-and-conditions`. Include `buildio.pro` in Authorized domains. Retain the existing Convex OAuth callback configuration; changing callback domains is separate from verifying the homepage.
4. Check **Data Access** against the implemented scopes: `openid`, `email`, and `profile`. Do not add Gmail, Drive, contacts, or calendar permissions for this app.

The callback is hosted by Convex on `next-condor-138.convex.site`; this is a service-provider domain. If Google separately flags that callback's domain ownership, resolve it using Convex's supported custom-domain setup rather than attempting to claim ownership of `convex.site` or changing the callback without matching backend configuration.

## Verify buildio.pro using Cloudflare DNS

The domain's nameservers were checked on 8 December 2026 and point to Cloudflare: `anastasia.ns.cloudflare.com` and `rob.ns.cloudflare.com`. Add the TXT record in Cloudflare's DNS dashboard.

1. Open [Google Search Console](https://search.google.com/search-console) using a Google account with Owner or Editor access to the OAuth project.
2. Select **Add property → Domain**.
3. Enter **`buildio.pro`** without `https://`, a subdomain, or a path, then continue.
4. Select TXT verification and copy Google's complete value, beginning with `google-site-verification=`. Use the exact value supplied for your account; the prefix alone is not sufficient.
5. Open [Cloudflare](https://dash.cloudflare.com), select **buildio.pro → DNS → Records → Add record**, and enter:

| Field   | Value                                                  |
| ------- | ------------------------------------------------------ |
| Type    | `TXT`                                                  |
| Name    | `@`                                                    |
| Content | Google's complete `google-site-verification=...` value |
| TTL     | Auto                                                   |

6. Save the new record. Keep existing DNS records in place.
7. Return to Search Console and click **Verify**. If Google cannot find the record immediately, wait and retry; DNS changes can take time to become visible.

Keep this TXT record after verification succeeds so Google can continue confirming ownership. Verifying `buildio.pro` also covers `secret-santa.buildio.pro` and its other subdomains. No app deployment is needed to add this DNS record.

Optional terminal check:

```sh
dig +short TXT buildio.pro
```

The output should include the exact verification value supplied by Search Console. A visible TXT record is a DNS check; complete the **Verify** step in Search Console to confirm ownership.

### What is needed from the user

Ownership verification is confirmed as of 8 December 2026: the user's Search Console Settings screenshot shows **You are a verified owner** for the `buildio.pro` property. Keep the verification TXT record in Cloudflare. The screenshot does not show the exact verification time; count the required 24-hour wait from when verification succeeded.

### What next

After successful ownership verification, wait the **24 hours specified in Google's error** before retrying OAuth branding verification. Publish the updated frontend and complete the branding settings above before selecting **I have fixed the issues**.

## Publishing and retrying

After authorization to publish, inspect and deploy the frontend from the workspace root:

```sh
pnpm deploy:secret-santa --dry-run
pnpm deploy:secret-santa
```

This branding fix changes only frontend content. It does not require a Convex deployment. Existing unrelated auth changes in the working tree need their own release review.

Before resubmitting, open the live homepage, privacy policy, and terms while signed out. Confirm that the homepage describes the app without requiring login, the CTA opens the room sign-in flow, and both legal pages are readable. Also confirm that returning signed-in users can still read the homepage and enter their rooms.

The supplied Google error specifically asks to **wait 24 hours after ownership verification** before retrying. After that wait and after the updated pages are live, select **I have fixed the issues** to request re-verification. If an active review prevents editing branding, cancel that review first. After successful verification, publish the verified branding as directed by the console.

## References

- [Google brand verification requirements](https://developers.google.com/identity/verification/authentication-verification)
- [Search Console ownership verification and DNS methods](https://support.google.com/webmasters/answer/9008080?hl=en)
