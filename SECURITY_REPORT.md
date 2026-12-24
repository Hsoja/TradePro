# Security report

## 2026-12-23: endurecimiento (rama `fix/security-hardening`)

MODO A. **Veredicto: 🟡 aprobado con riesgos.** Sin hallazgos altos abiertos. Sin fusionar: falta la aprobación de la dueña.

Cambios: GitHub Pages solo redirige a Cloudflare (no instala ni construye nada); gitleaks se descarga con SHA-256 fijo; dirección canónica; dependencias y acciones al día.

| Comprobación | Resultado |
|---|---|
| `npm test` | 69 pruebas, todas pasan |
| `npm run build` + `check:dist` | Correcto, 42 páginas, 1 script |
| `npm audit` | 0 vulnerabilidades |
| gitleaks 8.28.0, historial completo | Sin filtraciones |
| `scripts/scan_exposed_files.sh` | Correcto |
| Semgrep (JavaScript, TypeScript, GitHub Actions) | 0 hallazgos |
| OWASP ZAP 2.16.1, vista previa local | 0 altos; 1 medio y 1 bajo por cabeceras que la vista local no envía |
| axe-core WCAG 2.1 A y AA | 0 infracciones |
| Revisión del diff | Sin red, almacenamiento ni permisos nuevos; el despliegue de Pages ya no ejecuta `npm` |

### Checklist de 27 puntos

- [x] 02 Llaves fuera del navegador (C) | SÍ | `check:dist`, gitleaks
- [x] 04 HTTPS (A) | SÍ | `http://` redirige a `https://`
- [x] 06 Validación (A) | SÍ | `tests/rebalance.test.ts`; Chromium rechaza `-3` y símbolos inválidos
- [x] 07 XSS (A) | SÍ | Chromium: HTML escrito en los campos no se ejecuta
- [x] 11 Variables de entorno (C) | SÍ | sin variables `PUBLIC_*` ni secretos
- [ ] 14 Cabeceras (M) | NO hasta fusionar | Cloudflare cumple; la copia de GitHub Pages aún sirve el sitio. Al fusionar solo servirá la redirección
- [x] 21 Dependencias (M) | SÍ | `npm audit`: 0
- [x] 22 Paquetes sin uso (M) | SÍ | las tres dependencias se usan
- [x] 23 Archivos expuestos (A) | SÍ | en Cloudflare `/.env`, `/.env.backup`, `/db.sql`, `/.git/config` dan 404
- [x] 24 Historial de Git (C) | SÍ | gitleaks sin hallazgos
- [x] 25 Llave comprometida (C) | SÍ | no hay llaves que revocar
- [x] 26 Revisión a fondo (A) | SÍ | diff, Semgrep, ZAP
- [x] 27 Pruebas e informe (A) | SÍ | esta sección
- N/A (MODO A): 01, 03, 05, 08, 09, 10, 12, 13, 15, 16, 17, 18, 19, 20

**Conteo:** Probado SÍ: 12 · NO: 1 · NO VERIFICADO: 0 · N/A: 14 (total 27).

Riesgos que quedan: verificación en dos pasos de las cuentas (no verificada); `main` no exige revisión de otra persona; datos y feriados escritos a mano; widgets de TradingView (terceros, aislados); correo antiguo en cachés de GitHub (R1).

## 2026-12-23: datos del día y feriados de bolsas (PR #20 y #21)

MODO A. Probado sobre los dos PR combinados (hora de Toronto, noche del 23).

**Veredicto: 🟡 aprobado con riesgos.** Sin hallazgos altos. La dueña pidió publicar si cumplía.

| Comprobación | Resultado |
|---|---|
| `npm test` | 67 pruebas, todas pasan |
| `npm run build` + `check:dist` | Correcto, 42 páginas, 1 script |
| `npm audit` | 0 vulnerabilidades |
| gitleaks 8.28.0 (checksum verificado), historial completo | Sin filtraciones |
| `scripts/scan_exposed_files.sh` | Correcto |
| Semgrep (reglas JavaScript y TypeScript) | 0 hallazgos |
| OWASP ZAP 2.16.1 sobre la vista previa local | 0 altos. 1 medio y 1 bajo por cabeceras que la vista previa local no envía (Cloudflare sí) |
| axe-core WCAG 2.1 A y AA (portada, `analyze`, `legal`; 390 y 1280 px) | 0 infracciones |
| Revisión del diff | Sin dependencias, red, almacenamiento ni cambios de CI nuevos |

### Checklist de 27 puntos

- [x] 02 Llaves fuera del navegador (C) | SÍ | `check:dist`, gitleaks
- [x] 04 HTTPS (A) | SÍ | en `dist/` solo el espacio de nombres SVG usa `http://`; `http://` redirige a `https://` en Cloudflare
- [x] 06 Validación (A) | SÍ | `tests/rebalance.test.ts`; en Chromium, `-3` y símbolos inválidos se rechazan
- [x] 07 XSS (A) | SÍ | Chromium: etiquetas HTML escritas en los campos no se ejecutan
- [x] 11 Variables de entorno (C) | SÍ | sin variables `PUBLIC_*` ni secretos
- [ ] 14 Cabeceras (M) | NO | Cloudflare cumple (`curl -I`); la copia de GitHub Pages no puede (excepción aceptada el 2026-12-22)
- [x] 21 Dependencias (M) | SÍ | `npm audit`: 0
- [x] 22 Paquetes sin uso (M) | SÍ | las tres dependencias se usan
- [x] 23 Archivos expuestos (A) | SÍ | `/.env`, `/.env.backup`, `/db.sql`, `/.git/config` dan 404 en Cloudflare y GitHub Pages
- [x] 24 Historial de Git (C) | SÍ | gitleaks sin hallazgos
- [x] 25 Llave comprometida (C) | SÍ | no hay llaves que revocar
- [x] 26 Revisión a fondo (A) | SÍ | diff revisado, Semgrep
- [x] 27 Pruebas e informe (A) | SÍ | esta sección
- N/A (MODO A): 01, 03, 05, 08, 09, 10, 12, 13, 15, 16, 17, 18, 19, 20

**Conteo:** Probado SÍ: 12 · NO: 1 · NO VERIFICADO: 0 · N/A: 14 (total 27).

Riesgo residual: datos y feriados se escriben a mano; los feriados cubren hasta el 2027-12-31.

## 2026-12-22: página diaria en español (rama `feat/pagina-diaria`)

MODO A (solo sitio estático). Datos que toca: textos y cifras públicas escritas a mano (`src/data/daily.ts`) y lo que la persona escribe en portafolio, evaluador y lista (no sale del navegador). Riesgos: texto del usuario pintado como HTML, enlaces externos nuevos, cifras viejas presentadas como actuales.

Actualización: a pedido de la dueña se restauró el diseño oscuro original; las funciones nuevas usan ese mismo estilo. Se repitieron pruebas, build, `check:dist`, `npm audit`, navegador y axe.

**Veredicto: 🟡 aprobado con riesgos.** Sin hallazgos altos abiertos. No se fusiona a `main` sin la aprobación de la dueña.

| Comprobación | Resultado |
|---|---|
| `npm test` | 61 pruebas, todas pasan |
| `npm run build` + `check:dist` | Correcto, 42 páginas, 1 script |
| `npm audit --audit-level=high` | 0 vulnerabilidades (ver S1) |
| gitleaks 8.21.2, historial completo | Sin filtraciones |
| `scripts/scan_exposed_files.sh` | Correcto |
| Chromium 360, 390 y 1280 px | Sin errores de script, sin desplazamiento horizontal, nada en `localStorage`, `sessionStorage` ni cookies |
| axe-core WCAG 2.1 A y AA (portada, `analyze/aapl`, `legal`; 390 y 1280 px; sin el interior de los iframes) | 0 infracciones |
| Recuadros de TradingView en vivo (índices, divisas, oro, bitcoin) | Cargan |
| OWASP ZAP, Semgrep | **No verificado** |

| ID | Severidad | Hallazgo | Estado |
|---|---|---|---|
| S1 | Alta (solo al construir) | `domutils` y `css-what` vulnerables, traídos por `astro` > `svgo` (ya estaban en `main`; no llegan al navegador) | Corregido con `overrides` en `package.json` (`css-select` 7, `css-what` 8). Quitar cuando `svgo` los actualice |

Cambios de control: `check-dist` permite enlaces (no cargas) a las fuentes citadas: federalreserve.gov, bankofcanada.ca, banxico.org.mx, bls.gov, bea.gov, census.gov, statcan.gc.ca, inegi.org.mx, finance.yahoo.com, fool.com, nationthailand.com e investing.com. Sin APIs, claves, backend, formularios ni scripts de dominios nuevos; la CSP no cambia.

Riesgos abiertos: los datos de `src/data/daily.ts` se actualizan a mano (la página marca "No verificado todavía" cuando vencen); algunas fuentes son de prensa y no oficiales (AP vía Yahoo, The Motley Fool, The Nation, Investing.com); el reloj del visitante decide cuándo vencen.

### Checklist de 27 puntos (MODO A)

- [x] 02 Llaves fuera del navegador (C) | SÍ | `tests/security.test.ts`, `check:dist`
- [x] 04 HTTPS (A) | SÍ | ningún `http://` en los enlaces de `dist/`; fuentes `https` en `tests/daily.test.ts`; el sitio en vivo envía HSTS
- [x] 06 Validación (A) | SÍ | `tests/rebalance.test.ts`; en Chromium, `-3`, vacío y meta `150` muestran mensaje claro y ocultan la tabla
- [x] 07 XSS (A) | SÍ | Chromium: `<script>` e `<img onerror>` en el resumen del evaluador salen como texto, sin diálogos ni nodos nuevos
- [x] 11 Variables de entorno (C) | SÍ | no hay secretos ni variables `PUBLIC_*`
- [ ] 14 Cabeceras (M) | NO | en vivo (`curl -I`, 2026-12-22): hay HSTS; faltan `X-Frame-Options` y `nosniff` (GitHub Pages no permite configurarlas). CSP por `<meta>` sí
- [x] 21 Dependencias (M) | SÍ | `npm audit`: 0
- [x] 22 Paquetes sin uso (M) | SÍ | no se agregó ninguno
- [x] 23 Archivos expuestos (A) | SÍ | sitio en vivo: `/.env`, `/.env.backup`, `/db.sql`, `/.git/config` dan 404 (`db.sql` dio un 503 aislado y luego 404 tres veces)
- [x] 24 Historial de Git (C) | SÍ | gitleaks sin hallazgos
- [x] 25 Llave comprometida (C) | SÍ | no hay ninguna llave que revocar: gitleaks sobre todo el historial sin hallazgos
- [x] 26 Revisión a fondo (A) | SÍ | diff: sin `innerHTML`, `eval`, `fetch`, almacenamiento, formularios ni red nueva
- [x] 27 Pruebas e informe (A) | SÍ | esta sección
- N/A (MODO A): 01, 03, 05, 08, 09, 10, 12, 13, 15, 16, 17, 18, 19, 20

**Excepción aceptada (2026-12-22):** la dueña aceptó el punto 14 y aprobó fusionar el PR #17 y publicarlo.

**Conteo:** Probado SÍ: 12 · NO: 1 · NO VERIFICADO: 0 · N/A: 14 (total 27). El punto en NO es de severidad media (límite de GitHub Pages) y no bloquea.

---

**Cloudflare Pages (2026-12-22):** en https://hsoja-tradepro.pages.dev (commit 86910a0) el punto 14 sí se cumple: `curl -I` muestra CSP, HSTS, `X-Frame-Options: DENY` y `nosniff`; `/.env`, `/.env.backup`, `/db.sql` y `/.git/config` dan 404. La copia de GitHub Pages sigue sin esas cabeceras.

## Informes anteriores

**Date:** 2026-11-05 · **Branch:** `feat/news-portal` · **Scope:** full rebuild of the site, dependencies, CI and the Git history of the public repository.

**Verdict: 🟢 Approved.** No high or medium findings are open. Residual risks are low and documented below.

## Tool results

| Check | Result | Notes |
| --- | --- | --- |
| `npm test` (Vitest, 40 tests) | ✅ Pass | Widget URL allow-list and symbol validation, market data, exchange sessions, CSP/header parity, banned DOM APIs and secrets in source |
| `npm run check:dist` | ✅ Pass | 14 pages, 1 script: no inline scripts or styles, no event handlers, no forms, only sandboxed TradingView iframes, safe external links, no emails or key patterns, no source maps. A negative test confirmed it fails on injected code |
| `npm audit` | ✅ 0 vulnerabilities | |
| Install scripts | ✅ None | `npm query` found no `preinstall`/`install`/`postinstall` in the dependency tree; CI installs with `--ignore-scripts` |
| `gitleaks` (full history, all branches) | ✅ No leaks | After the history rewrite below |
| `scripts/scan_exposed_files.sh` | ✅ Pass | |
| Live check (Chrome, GitHub Pages) | ✅ Pass | Ticker, news, overview, heatmaps, chart and calendar load inside sandboxed iframes; no CSP violations |
| OWASP ZAP (DAST) | ⚪ Not verified | Low value for a static site with no inputs; recommended before adding any server feature |

## Findings in the previous version

| ID | Severity | File | Issue | Fix | Status |
| --- | --- | --- | --- | --- | --- |
| T1 | High (privacy) | `src/pages/index.astro`, `registro.astro` | The maintainer's personal email address was hard-coded in client-side code and in the Git history of a public repository, as the FormSubmit destination | Forms removed; email replaced in **every commit** with `git filter-repo` and `main` force-pushed with the owner's approval | Fixed (see residual risk R1) |
| T2 | Medium | `registro.astro` | Sign-up form sent visitors' names, emails and plan to a third-party form service, with no consent record or privacy basis | Accounts and forms removed: the site now collects no personal data | Fixed |
| T3 | Medium | `src/scripts/tv.js` | TradingView loader scripts injected into the page with `innerHTML` and run on our origin, without SRI | Widgets rebuilt as cross-origin sandboxed iframes from an allow-listed URL builder | Fixed |
| T4 | Medium | `src/layouts/Base.astro` | No Content Security Policy or security headers; Google Fonts loaded from a third party | Strict CSP (meta + `_headers`), HSTS, framing protection, self-hosted fonts | Fixed |
| T5 | Low | `src/pages/login.astro` | Log-in page that did nothing and claimed "two-factor authentication and encryption" for accounts that didn't exist | Removed; copy no longer makes security or trading claims | Fixed |
| T6 | Low | `index.astro` | Marketing claims for a trading platform (0.14 ms execution, AI signals, paid plans) on a demo | Site repositioned as an information-only news portal with a clear disclaimer | Fixed |
| T7 | Low | `package.json` | Three.js (large dependency) only for a background effect; 8 Dependabot alerts on `main` from the old lockfile | Replaced by a 2D canvas; new lockfile with 0 known vulnerabilities | Fixed on merge |

## Controls in place

- [x] No secrets required; none in code or history
- [x] No third-party JavaScript on our origin; TradingView isolated in sandboxed cross-origin iframes
- [x] Widget types allow-listed, symbols validated, iframe URLs re-checked at build and runtime
- [x] CSP `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `frame-src` TradingView only, `form-action 'none'`, `object-src 'none'`, `base-uri 'none'`
- [x] `_headers`: HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, Referrer and Permissions policies
- [x] No forms, cookies, analytics or storage of personal data
- [x] External links `rel="noopener noreferrer"`
- [x] Accessibility: keyboard tabs, visible focus, titled iframes, `prefers-reduced-motion`
- [x] CI with `permissions: contents: read`, actions pinned by SHA, Dependabot

## Residual risks

| ID | Risk | Severity | Note |
| --- | --- | --- | --- |
| R1 | The old email may still be reachable through cached copies, forks or GitHub's stored pull-request refs (`refs/pull/1/head` from a closed Dependabot PR) | Low | Only GitHub Support can purge PR refs and cached views. The address should be treated as public: watch it for spam and phishing |
| R2 | GitHub Pages can't send custom headers, so `frame-ancestors` and `X-Frame-Options` don't apply there | Low | The site has no actions to hijack; use Cloudflare Pages or Netlify for full headers |
| R3 | TradingView may set its own cookies inside the iframes | Low | Disclosed in the privacy section; blocking third-party cookies doesn't break the site |
| R4 | Market data availability depends on TradingView's free widget licensing | Info | A test blocks symbols known to be unavailable |
| R5 | Per-market news filtering would need TradingView's web-component script on our origin | Info | Declined on purpose to keep `script-src 'self'`; the site shows TradingView's top stories instead |

## 2026-12-08: company analyzer, portfolio rebalancer and home redesign

| Check | Result |
|---|---|
| `npm test` | 52 passed |
| `npm run build` + `check:dist` | OK, 42 pages |
| `npm audit` | 0 vulnerabilities (astro 7.4.5 to 7.4.14 fixes the moderate advisory; lockfile review: new packages come from the Astro team, no install scripts) |
| gitleaks 8.28.0 (checksum verified): working tree and git history | No leaks |
| `scripts/scan_exposed_files.sh` | OK |
| Diff review (no `innerHTML`, `eval`, storage, `fetch`, cookies, forms, new network hosts) | Clean |
| Browser (Chromium, 1280px and 390px) | No script errors, no horizontal scroll, markup typed into fields stays text |
| axe-core WCAG 2.1 A and AA | 0 violations on the home page |
| Semgrep, Bandit, OWASP ZAP | **Not verified** (not run in this environment) |
| Live site headers (`frame-ancestors`) | Not verified; GitHub Pages ignores custom headers, same as before |

Notes
- The analyzer and the portfolio run in the browser with no network requests and store nothing.
- External links added to the allowed list of `check-dist`: `www.sec.gov` and `hsoja.github.io` (links only).
- Company figures come from Quant-lab's verified export (SPGI, COST, AAPL, UBER). SEC refused automated downloads from the build environment, so deuda, efectivo, EPS and NVDA are "no verificado" until `scripts/build_company_facts.py` is run from a normal machine.
- Thresholds (margin 10%, debt 3x operating income, cash 80% of profit, P/E 30) are simple teaching rules without an authoritative source; the page says so.

Verdict: 🟡 approved with risks (no high findings; unverified items above).
