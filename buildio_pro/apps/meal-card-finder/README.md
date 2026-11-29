# Meal Card Finder

Search the Pluxee Meal Card outlet directory by city, outlet name, or PIN code.
The Next.js API routes fetch directory data, so local searches and the smoke
test require network access to the upstream directory.

## Run locally

From `buildio_pro/`, install workspace dependencies with `pnpm install` and run:

```sh
pnpm --filter meal-card-finder exec next dev -p 3027
```

Open [http://localhost:3027](http://localhost:3027). In a second terminal, run
the smoke test against that server:

```sh
node apps/meal-card-finder/tests/smoke.mjs http://localhost:3027
```

Use `pnpm --filter meal-card-finder build` for a production build and
`pnpm --filter meal-card-finder start --port 3027` to serve it locally. See the
[manual Netlify guide](../../docs/knowledge-base/netlify-manual-deploys-29-11-2026.md)
to publish the app.
