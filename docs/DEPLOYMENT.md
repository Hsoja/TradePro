# Deployment

`npm run build` produces a fully static site in `dist/`. Any static host works; these are the three tested setups.

## GitHub Pages (redirect only)

The live site is https://hsoja-tradepro.pages.dev/ (Cloudflare Pages, built from `main`). GitHub Pages can't send custom headers, so `.github/workflows/deploy-pages.yml` publishes only the two static files in `mirror/`, which redirect https://hsoja.github.io/TradePro/ to the live site. It installs and builds nothing.

## Cloudflare Pages or Netlify (full security headers)

| Setting | Value |
| --- | --- |
| Build command | `npm ci --ignore-scripts && npm run build` |
| Output directory | `dist` |
| Node version | `22` (from `.nvmrc`) |
| Environment variables | none needed (leave `BASE_PATH` unset to serve from the domain root) |

Both hosts read `dist/_headers` and send the full policy, including `frame-ancestors 'none'`, HSTS and `X-Frame-Options`.

## Checks after deploying

- [ ] The home page shows the ticker, top stories and market snapshot.
- [ ] Browser devtools show no Content Security Policy violations in the console.
- [ ] Response headers include `Content-Security-Policy` (Cloudflare/Netlify).
- [ ] `/.git/config` and `/.env` return 404.
