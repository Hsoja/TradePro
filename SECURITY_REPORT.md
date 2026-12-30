# Security report

Detailed audit results are kept privately. This file is the public summary.

- No review can guarantee that there are no flaws.
- Automated checks on every push and pull request: dependency audit (`npm audit`), the project's test suite and build, a static-file exposure scan, and a full-history secret scan (gitleaks).
- Static code analysis (Semgrep) runs as an advisory, non-blocking check as of 2026-12-30; it does not yet gate merges.
- This is a static site with no backend, accounts or user data. A dynamic security scan (OWASP ZAP) has not been run against it; see `security/exceptions.json` for the tracked status of that and other open exceptions.

## If you find a problem

Please do not post the details in an issue. Contact the repository owner first through her GitHub profile.
