import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CSP } from "../src/lib/security";

const headers = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

describe("security configuration", () => {
  it("serves the same CSP in _headers as in the meta tag (plus header-only directives)", () => {
    expect(headers).toContain(`Content-Security-Policy: ${CSP.header}`);
    expect(CSP.header.startsWith(CSP.meta)).toBe(true);
  });

  it("never allows inline or eval'd code", () => {
    expect(CSP.header).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    expect(CSP.header).toContain("frame-ancestors 'none'");
    expect(CSP.header).toContain("object-src 'none'");
  });

  it.each(["Strict-Transport-Security", "X-Content-Type-Options: nosniff", "X-Frame-Options: DENY", "Referrer-Policy", "Permissions-Policy"])(
    "sets %s",
    (header) => expect(headers).toContain(header),
  );

  it("keeps dangerous DOM APIs and secrets out of the source", () => {
    const source = files("src").filter((f) => /\.(ts|astro|css|mjs|js)$/.test(f));
    // Katherine approved this exception: only the portfolio's own storage module
    // may use localStorage, to remember the visitor's own positions in their
    // browser — never sent to a server. sessionStorage and cookies stay banned
    // everywhere, no exceptions. See docs/SECURITY.md "Storage exception".
    const STORAGE_EXCEPTION = "src/lib/portfolio-storage.ts";
    // Katherine approved this exception too: only this module may talk to the
    // network, and only to CoinGecko's public API (api.coingecko.com), to
    // compute volatility and risk/reward stats for crypto positions. No other
    // network call exists anywhere in the source. See docs/SECURITY.md
    // "External data exception".
    const NETWORK_EXCEPTION = "src/lib/market-data.ts";
    const NETWORK_APIS = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|\bWebSocket\s*\(/;
    for (const file of source) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/\.innerHTML\s*(\+?=)|\.outerHTML\s*(\+?=)|insertAdjacentHTML|document\.write|\beval\(|new Function\(|set:html/);
      expect(text, file).not.toMatch(/[A-Za-z0-9._%+-]+@(gmail|hotmail|outlook|yahoo)\.[a-z]+/i);
      expect(text, file).not.toMatch(/(api[_-]?key|secret|token)\s*[:=]\s*["'][^"']{12,}/i);
      expect(text, file).not.toMatch(/sessionStorage|document\.cookie/);
      if (file !== STORAGE_EXCEPTION) {
        expect(text, file).not.toMatch(/localStorage/);
      }
      if (file !== NETWORK_EXCEPTION) {
        expect(text, file).not.toMatch(NETWORK_APIS);
      }
    }
    if (source.includes(NETWORK_EXCEPTION)) {
      const text = readFileSync(NETWORK_EXCEPTION, "utf8");
      expect(text, NETWORK_EXCEPTION).not.toMatch(/XMLHttpRequest|sendBeacon|\bWebSocket\s*\(/);
      const calls = [...text.matchAll(/\bfetch\s*\(\s*([^)]*)\)/g)];
      expect(calls.length, NETWORK_EXCEPTION).toBeGreaterThan(0);
      for (const [, arg] of calls) {
        // Every fetch() call must be a literal string/template starting with
        // the allowed host — a variable argument (fetch(url)) would slip past
        // this check otherwise, so it's rejected outright.
        expect(arg, NETWORK_EXCEPTION).toMatch(/^[`"']https:\/\/api\.coingecko\.com\//);
      }
    }
  });

  it("pins connect-src to exactly 'self' and CoinGecko", () => {
    expect(CSP.header).toMatch(/connect-src 'self' https:\/\/api\.coingecko\.com;/);
  });
});

describe("GitHub Pages mirror", () => {
  it.each(["index.html", "404.html"])("%s only redirects to the site with security headers", (name) => {
    const page = readFileSync(new URL(`../mirror/${name}`, import.meta.url), "utf8");
    expect(page).toContain('content="0; url=https://hsoja-tradepro.pages.dev/"');
    expect(page).toContain("default-src 'none'");
    expect(page).not.toMatch(/<script|<iframe|<form/i);
  });
});
