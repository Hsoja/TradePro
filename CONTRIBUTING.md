# Contributing

## Setup

Node.js 22.12 or newer.

```bash
npm ci --ignore-scripts
npm run dev
```

## Checks before a pull request

```bash
python3 -I security/gate.py --local
```

Runs `npm audit`, `npm run verify` (tests, build, `check:dist`), `scripts/scan_exposed_files.sh` and a local `gitleaks` scan together.

## Workflow

1. Never commit to `main`. Create a branch: `feat/…`, `fix/…`, `docs/…`, `chore/…` or `security/…`.
2. Use [Conventional Commits](https://www.conventionalcommits.org/) in English, one logical change per commit.
3. Open a pull request explaining **what**, **why**, **how it was tested** and **risks**.
4. Merge only when CI is green and the owner approves.

## Security rules

- Never commit secrets, `.env` files, keys, databases or real personal data.
- Use your GitHub `noreply` email as commit author.
- If a secret leaks: rotate it first, then tell the owner. Do not rewrite history without approval.
- Document accepted risks and findings in `SECURITY_REPORT.md`.

## Troubleshooting

- **`check:dist` fails:** the build contains inline code, an unexpected third party or something that looks like a secret. Fix the source, do not relax the check without review.
- **Wrong links on GitHub Pages:** build with `BASE_PATH=/TradePro/`.
