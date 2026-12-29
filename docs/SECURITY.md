# Security model

TradePro is a public, static site that collects nothing from its visitors. Its main risks are third-party content, supply-chain changes and accidental exposure of the maintainer's own data. The latest audit is in [SECURITY_REPORT.md](../SECURITY_REPORT.md).

## Reporting a vulnerability

Please don't open a public issue. Use **Report a vulnerability** on the repository's Security tab to send a private report.

## Threat model (STRIDE)

| Asset | Threat | Control |
| --- | --- | --- |
| Page integrity | Third-party script or injected markup changes the page (Tampering) | No external scripts; TradingView isolated in cross-origin sandboxed iframes; CSP `script-src 'self'`; no `innerHTML` (checked in tests and in the build) |
| Visitors | Clickjacking, framing the site (Spoofing) | `frame-ancestors 'none'` and `X-Frame-Options: DENY` on hosts that support `public/_headers` |
| Visitors' privacy | Tracking or data collection (Information disclosure) | No forms, cookies, analytics or tracking; the portfolio tracker's `localStorage` use is confined to one file and tested (see "Storage exception" below); fonts self-hosted; `Referrer-Policy: strict-origin-when-cross-origin` |
| Maintainer's data | Personal email, keys or tokens in the public repo (Information disclosure) | No secrets needed; Gitleaks on full history; build scan for emails and key patterns; `.gitignore` and `scan_exposed_files.sh` |
| Market data | Compromised, spoofed or malformed response from the volatility API feeds bad numbers into the dashboard (Tampering) | Single allow-listed host (`api.coingecko.com`) in `connect-src`, no key, no wildcard; `fetch`/`XMLHttpRequest`/`sendBeacon`/`WebSocket` confined to one file by a test; response shape must be validated before use, unrecognized or invalid data must show as "no disponible", never a guessed number (see "External data exception" below) |
| Widget URLs | A crafted symbol or widget name breaks out of the URL (Tampering) | Allow-listed widget types, `EXCHANGE:TICKER` regex, config only in the URL hash, URL prefix re-checked at build and at runtime |
| Build pipeline | Malicious dependency or workflow change (Elevation of privilege) | Three runtime dependencies, no install scripts, `npm ci --ignore-scripts`, `npm audit`, actions pinned by SHA, `permissions: contents: read`, Dependabot |
| Availability | Hosting abuse | Static files on a CDN (Cloudflare; GitHub Pages only redirects) |

**Trust boundary:** our origin ↔ `www.tradingview-widget.com`. Everything inside the iframes is TradingView's responsibility and can't reach our DOM.

## Controls and where they live

- **CSP and headers:** `src/lib/security.ts` (meta tag) and `public/_headers` (HTTP headers). A test keeps them identical.
- **Widget allow-list and validation:** `src/lib/tradingview.ts`, `src/components/TvWidget.astro`.
- **Runtime DOM safety:** `src/scripts/app.ts` (no HTML injection, URL prefix check).
- **Build checks:** `scripts/check-dist.mjs` fails on inline scripts or styles, event-handler attributes, `javascript:` URLs, forms, unexpected iframes or links, `target="_blank"` without `rel="noopener noreferrer"`, dangerous DOM APIs, personal emails, key patterns and source maps.
- **Repository hygiene:** `scripts/scan_exposed_files.sh`, Gitleaks in `.github/workflows/security.yml`.
- **Local gate:** `security/gate.py` (run by hand with `--local`, or via `.githooks/pre-push` once `git config core.hooksPath .githooks` is set) runs the same checks as CI — `npm audit`, `npm run verify`, `scan_exposed_files.sh`, Gitleaks — before anything leaves the machine. `.githooks/pre-commit` additionally blocks committing `.env`/`.pem`/`.key` files by name and runs Gitleaks on staged changes. None of this replaces CI: `security/gate.py` is never invoked by CI, and the hooks only apply if a clone has run the `core.hooksPath` command above; CI's own `security-gate` job (required in branch protection) is the actual enforcement point. Known gaps: the pre-push gate checks the working tree, not specifically the commits being pushed; a clone that skips the hooksPath setup step gets no local protection at all.

## Storage exception (approved)

The portfolio tracker needs to remember the visitor's own positions between visits. The only storage used anywhere in the codebase is `localStorage`, confined to `src/lib/portfolio-storage.ts`. `tests/security.test.ts` enforces both the one-file allow-list and a blanket ban on `sessionStorage` and `document.cookie` everywhere else. Nothing stored this way is sent to a server, logged, or shared with anyone — it stays in the visitor's own browser.

Besides the main `tradepro:positions:v1` key, up to 5 backup keys (`tradepro:positions:v1:backup:1..5`) hold an exact, untouched copy of saved text the app would otherwise have overwritten with data loss (an unreadable or partly-invalid save). The app reads them back only to decide where to put the next copy — to avoid writing the same text twice, and to find a free slot — never to restore a position onto the screen; nothing in the codebase does that. They exist only so a corrupted save can be recovered by hand from DevTools instead of being destroyed outright. Only "Borrar todas las posiciones" (`deleteAllPositions` in `portfolio-storage.ts`) removes the backup keys, together with the main one, each with its own `removeItem` call, so a write that is refused partway through can leave some of the 5 removed and others not; removing a single position leaves all of them in place. Covered by `tests/portfolio-delete.test.ts`. Approved by Katherine on 2026-12-27.

## External data exception (approved, built)

Volatility stats need historical price data that TradingView's cross-origin iframes cannot give the page. `src/lib/security.ts` and `public/_headers` allow exactly one external network origin for this: `https://api.coingecko.com`, no key, no account. `tests/security.test.ts` bans `fetch`, `XMLHttpRequest`, `sendBeacon` and `WebSocket` everywhere except one module, `src/lib/market-data.ts`, and requires every `fetch` call inside it to be a literal call to that host, never a variable.

This only covers the two cryptos a position can be (`BITSTAMP:BTCUSD`, `BITSTAMP:ETHUSD` in `src/lib/positions.ts`); other asset types keep the manual-price flow from Round 1 and show no stats instead of a guessed number.

**What the module does, beyond the allow-list:**
- Any request to `api.coingecko.com` necessarily shows CoinGecko the visitor's IP address — that's true of any network call to any host, nothing here hides it. To avoid also revealing *which* asset a visitor holds, `getCryptoStats()` always queries both Bitcoin and Ethereum together, in one `Promise.all`, never a list built from the visitor's own stored positions. It's called once per page load, and only when the portfolio already holds at least one crypto position — a visitor with no crypto position never triggers a request at all.
- Validates the shape of CoinGecko's response (`prices`, an array of at least 10 `[timestamp, price]` finite-number pairs) before using it; on anything unrecognized, invalid, or a failed/rate-limited request, shows "no disponible" in the UI, never a stored number or a silent zero.
- Volatility shown is the annualized historical volatility of daily closes over the last 30 days: simple daily returns, their population standard deviation, annualized by `×√365`, shown as a percentage, rounded to 1 decimal.
- `legal.astro` says plainly that this one feature talks to CoinGecko's servers, unlike the rest of the site, so the IP exposure is disclosed rather than implied away by "private by design".
- `getCryptoStats()` takes no arguments at all — structurally, nothing from `positions` (symbol, quantity, entry price, dates) can reach the request; it always asks for exactly `bitcoin` and `ethereum`.
- `Positions.astro`'s disclaimer paragraph carries the "Powered by CoinGecko" attribution CoinGecko's API Terms require, in the same legible size (~13px) as the rest of the page's fine print, well above their 10px minimum.
- Repeated requests are avoided with an in-memory flag (`cryptoRequested`), good for the life of the page: at most one request per page load, never re-sent on every render or every added position. There's no cache across page reloads — doing that without `localStorage`/`sessionStorage` (both banned outside `portfolio-storage.ts` by the same test that enforces this exception) isn't possible, so a visitor who reloads often re-asks CoinGecko each time; a 429 from that is treated exactly like any other failed request (see above), never retried in a loop.

**Known risk, accepted:** CoinGecko's current documentation pushes registering for a free "Demo" API key even for the public tier, and recommends never putting a key in browser-side code — advice this static, backend-less site can't follow either way. Verified on 2026-12-29 that the unauthenticated, keyless endpoint still works (a real cross-origin `fetch()` from the site's own origin got a 200 with real data, no CORS block). If CoinGecko tightens this further and the keyless tier stops responding, the module's existing failure handling already covers it: every position just shows "no disponible", nothing breaks.

Approved by Katherine on 2026-12-28 (feature) and 2026-12-29 (keeping it keyless despite CoinGecko's current push toward registration).

## Sandbox flags

`allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox`

- `allow-scripts` and `allow-same-origin` let the widget run and use its own storage. Because the iframe is on a different origin, `allow-same-origin` gives it no access to TradePro.
- `allow-popups*` let headlines and "open on TradingView" links open in a new tab.
- Not granted: top-level navigation, forms, modals, downloads, pointer lock.

## Hosting notes

The site is served by Cloudflare Pages, which reads `public/_headers`. GitHub Pages can't send custom headers, so it only publishes a redirect. See [DEPLOYMENT.md](DEPLOYMENT.md).

## If something goes wrong

1. **Contain:** revert the offending commit on `main`; Cloudflare redeploys automatically.
2. **Secrets:** if anything sensitive is ever committed, rotate it first, then remove it from history (with the owner's approval) and record it privately.
3. **Fix and prove:** add a test or build check that reproduces the problem.
