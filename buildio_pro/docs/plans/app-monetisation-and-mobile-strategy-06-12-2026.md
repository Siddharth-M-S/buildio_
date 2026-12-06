---
model: gpt-6.2-sol
last-updated: 06-12-2026
user: varunteja
---

# App monetisation and mobile strategy

Sell **E2E PMS** first if you can reach procurement teams. Start with **Billezy** if your audience is mostly consumers. Try **Cortex AI** when you have a buyer with a specific document workflow. Improve **Billezy’s mobile web experience** first. **Expense Tracker** is the strongest candidate for a dedicated app once repeat use is proven.

The plan assumes an India-first launch. Prices are offers to test, based on the current apps and comparable products. Usage and sales data still need to be collected before committing to pricing or native development.

## Monetisation and mobile decisions

| App | What to sell | Mobile decision |
| --- | --- | --- |
| **E2E PMS** | Offer a **₹15,000, 30-day pilot** to a manufacturing procurement team. Take one live RFQ through supplier quotes, comparison and approval. Agree on how to measure time saved. Scope production data storage and team access into the pilot because the current app is a seeded demo. [Buildio demo notes](../../apps/e2e-pms/README.md) · [Precoro pricing](https://precoro.com/pricing) | Desktop first. Support supplier quote submission and approvals on phones when the pilot calls for them. |
| **Billezy** | Keep splitting, repayments and HTML export free. Test a **₹199 one-time Trip Pass** paid by the organiser for a private, cross-device archive beyond the current six-month expiry. Test receipt scanning if demand for the archive is weak. [Billezy README](../../apps/billezy/README.md) · [Tricount](https://www.tricount.com/) · [Splitwise Pro](https://www.splitwise.com/pro) | Highest mobile priority. Make it quick to join from an invite, add an expense and check balances. Test home-screen installation with the existing web manifest. Consider a native app if repeat users need offline entry or receipt capture and mobile web falls short. |
| **Cortex AI** | Offer a **₹10,000 pilot** to an operations team that rekeys supplier quotes from PDFs into Excel. Use extraction templates and the review flow to deliver a checked spreadsheet. If the team renews, charge per workspace with an included document allowance. Measure processing cost and review time before pricing overages. [Extraction workflow](../../apps/cortex-ai/docs/plans/done/document-extraction-2026-09-10.md) · [Nanonets pricing](https://nanonets.com/pricing) | Desktop first. Add phone upload or review if customers ask for it. |
| **Poker Planner** | If teams already use it weekly, test **₹499 per team per month** for reusable rooms, session history and one integration. Choose Jira or Linear based on the first paying team. Keep joining and voting free. [PlanningPoker.live pricing](https://planningpoker.live/pricing) | Responsive web. Make joining and voting easy on a phone. |
| **Expense Tracker** | Check whether people return each month to import bank and card statements without linking accounts. If they do, test paid import allowances and reconciliation reports. [Statement import](../../apps/expense-tracker/lib/trpc/routers/statement.process.ts) · [Fold](https://fold.money/faq) | Start with mobile web for quick entry and statement upload. Consider a native app if repeat users regularly need offline entry, receipt capture or direct file sharing. |
| **Housie, Secret Santa, Scribble** | Keep casual play free. If you can reach event organisers, test a paid company event package with a branded room and hands-on setup. Pitch Housie first. [Play Tambola](https://www.playtambola.co.in/) · [Elfster](https://www.elfster.com/content/about) · [skribbl.io](https://skribbl.io/?language=en) | Phone-friendly web. Make invites easy to open, tickets and wishlists easy to read, and drawing usable by touch. |
| **Meal Card Finder** | Keep it free. Revisit monetisation if you can offer better coverage across providers with reliable data access. [Pluxee merchant search](https://www.pluxee.in/helpcenter/consumer/search-pluxee-affiliated-merchants/) | Prioritise PIN-code search and directions on mobile web. |
| **Book, Eggsy, Buildio.pro, Portfolio** | Keep them free for now. Check whether Book has a recurring reading or note-taking workflow. Use Buildio.pro and the portfolio to bring people to the products and pilots above. | Make Book easy to read and capture notes on a phone. Eggsy already has a native app. Keep both sites responsive. |

## What next

- [ ] Put one paid offer in front of five prospective buyers. Lead with E2E PMS if you can reach procurement leads and ask one to pay for a pilot around a live RFQ. Lead with Cortex AI if your strongest contacts are operations teams with repetitive PDF work. Start with Billezy if your audience is mostly consumers.
- [ ] Test Billezy on real group trips. Observe whether guests add their first expense from a phone and whether organisers come back to settle. Offer the Trip Pass at settlement and use the results to decide whether to invest in checkout or a native app.

## What I need from you

When revisiting the plan, share the last 30 days of active users and repeat groups or teams if available, plus which buyers you can reach directly. Use buyer access to choose the first sales experiment and repeat phone usage to set the mobile build order.
