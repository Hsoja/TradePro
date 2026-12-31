# Security report

Detailed audit results are kept privately. This file is the public summary.

- No review can guarantee that there are no flaws.
- Automated checks on every push and pull request: dependency audit (`npm audit`), the project's test suite and build, a static-file exposure scan, a full-history secret scan (gitleaks), and static code analysis (Semgrep).
- Semgrep gates merges only on `ERROR`-severity findings; `WARNING`/`INFO` findings are listed but do not block (policy set 2026-12-30, see `security/semgrep_severity_ci.py`).
- A scheduled weekly check confirms the live site still sends its expected security headers (HSTS, CSP, X-Frame-Options, nosniff, Permissions-Policy); see `.github/workflows/headers-check.yml`.
- This is a static site with no backend, accounts or user data. A dynamic security scan (OWASP ZAP) has not been run against it; see `security/exceptions.json` for the tracked status of that and other open exceptions.

## If you find a problem

Please do not post the details in an issue. Contact the repository owner first through her GitHub profile.
