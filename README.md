# GVG Command Centre (Commissioned)

Phase 8A is a local-first, read-only tactical reference for Where Winds Meet (燕云十六声). It includes the interactive Battlefield and five development placeholders: Guild Roster, Combat Knowledge, Strategies, My Briefing, and War Reports.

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

## Vercel (instructions only; not deployed)

After operator authorization, import a Git checkout or upload the confirmed project source to Vercel, select the Next.js preset, and leave the project root at the directory containing `package.json`. Use [a supported Node 22.x or 24.x runtime](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) and the default Next.js build command (`npm run build`). This is a Next.js server application, not a static export. Keep production integration variables unset until an authorized, independent read-only map API is available. Restrict deployment access as appropriate; any file in `public/` is otherwise downloadable by site visitors. Do not add guild records, credentials or player exports there.

The project includes a lockfile and Git ignore rules. If starting from a source archive rather than a checkout, initialize Git locally with `git init`. Do not push a remote or deploy without operator authorization.

See [architecture and asset provenance](docs/architecture.md) and [.env.example](.env.example).
