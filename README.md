# GVG Command Centre (Commissioned)

The GVG Command Centre is a read-only tactical reference for Where Winds Meet (燕云十六声). It includes the interactive Battlefield, a live Guild Roster backed by the private PostgreSQL API, and four development placeholders: Combat Knowledge, Strategies, My Briefing, and War Reports.

## Run locally

Requires Node.js 22 or later (24 was used for verification) and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). In the battlefield, toggle any of the five objective layers, or use Show all / Hide all. Select an icon for its ID, type, faction, source coordinate and verification status. The objective list offers the same selection without using the map. At higher zoom, drag the canvas or use the pan buttons. With the map focused, use + / −, arrows and Home. Gold dragons are part of the original image and cannot be toggled off.

The 20 bundled positions are **provisional and unverified**. Blue and Red are faction labels only. Coordinates refer to the image, not the game world.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

In another terminal, install Playwright's Chromium once with `npx playwright install chromium` and then run `npm run test:e2e`. If using an existing Chromium, set `CHROMIUM_PATH` to its executable. `BASE_URL` defaults to `http://127.0.0.1:3000`. To exercise live refresh and failure handling, start Next with `GVG_BATTLEFIELD_REFRESH_SECONDS=5` and run the smoke test with `CHECK_POLL=1`. This uses local intercepted responses, not a live upstream.

## Vercel

The project deploys as a Next.js server application. Configure `GVG_API_URL` and `GVG_API_TOKEN` as server-only Vercel environment variables; never prefix them with `NEXT_PUBLIC_`. The roster server renders only the API's redacted operational view. Discord IDs, in-game account IDs, internal IDs, primary role, gear set, and equipment score are not returned to the browser. Restrict deployment access as appropriate; any file in `public/` remains downloadable to site visitors. Never add credentials or raw player exports there.

The project includes a lockfile and Git ignore rules. If starting from a source archive rather than a checkout, initialize Git locally with `git init`. Do not push a remote or deploy without operator authorization.

See [architecture and asset provenance](docs/architecture.md) and [.env.example](.env.example).
