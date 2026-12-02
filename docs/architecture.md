# Phase 8A architecture

| Layer | Responsibility |
| --- | --- |
| `src/app` | Next.js App Router layout, placeholder routes, initial request-time snapshot and read-only GET endpoint |
| `src/components` | Responsive navigation, SVG controls, overlay toggles, inspector, objective directory and client polling |
| `src/lib/battlefield-data.ts` | Normalized coordinate contract, untrusted-input validation and response projection |
| `src/lib/icons.ts` | Allowlisted URLs from the original icon manifest |
| `src/lib/map-layout.ts` | Pure camera, aspect-preserving projection, artwork clearance and badge collision handling |
| `src/lib/battlefield-provider.ts` | Provider interface and local/remote selection |
| `src/lib/remote-battlefield.ts` | Optional server-side HTTPS authenticated fetch for an independent read-only source |

## Asset provenance and projection

The original `map.png` from the GVG work was copied byte-for-byte from Library to `public/assets/maps/battlefield.png` (1122 × 1402). The original tactical pack was extracted without editing it. `battlefield.json` is the objective document copied from the user's previously shared VPS output. The existing checkout was not accessible in this workspace; the VPS was not queried for changes. The JSON includes the original provenance and reference point. The map plots the 20 objectives only; the central crossing is a reference point, not an objective.

The top-left is (0, 0); x grows right and y grows down to (1000, 1000). Projection uses independent image proportions on a single aspect-preserving plane. The SVG keeps badge sizes in screen pixels, resizes them modestly for crowded layouts, then prefers nearby placements. Displaced badges receive a leader line and a dot at their true anchor; layout never mutates source coordinates. Collision avoidance is best-effort for unusually dense future data. The measured gold-dragon footprints are reserved independently of the objective records, including when the Boss layer is hidden. The two nearby Boss badges use the original neutral boss icon; they identify spawn positions, not a specific boss.

## Request and refresh

The server loads a snapshot via `BattlefieldProvider.read(signal)`, then the browser checks same-origin `GET /api/battlefield` every 30 seconds by default while the page is visible. A failed refresh retains the last valid snapshot with a visible stale notice; malformed data is never substituted for valid data. The client validates the response again. Only the map version, the fixed image URL, normalized coordinates, objective IDs, faction, type and verification are returned. Unknown verification labels are never promoted to confirmed. The supplied JSON and original art are versioned static assets; editing that bundled source requires a new build.

For updates without a frontend rebuild, point the server-side provider at an **authorized independent map-data service**, never the OpenClaw gateway. Configure both `GVG_MAP_API_URL` and `GVG_MAP_API_TOKEN` server-side as shown in `.env.example`. The backend emits the same coordinate and objective schema as the local JSON. [Vercel applies new environment variable settings to new deployments only](https://vercel.com/docs/environment-variables). After configuration, changing upstream objective data does not require a new deployment. Browser and endpoint use no-store responses; the upstream call has a five-second timeout, rejects redirects, and caps decoded response bytes at 256 KiB. Asset paths are resolved locally from an allowlist, not fetched from payload-controlled destinations. Incomplete configuration or rejected data fails closed, rather than silently swapping sources.

For a future authenticated guild application, add browser-user authentication and server-side role checks before exposing private endpoints. Provider bearer auth protects the upstream connection only; it does **not** make this map endpoint a private-member endpoint. Keep all private guild data behind those later access controls, outside `public/`. No OpenClaw access, strategy generation, player records, or write endpoints exist in Phase 8A.
