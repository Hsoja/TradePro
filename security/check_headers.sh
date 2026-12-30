#!/usr/bin/env bash
# Verifica que el sitio en producción siga mandando las cabeceras de
# seguridad esperadas. Una verificación manual con curl es solo una foto del
# momento; esto la vuelve continua (ver .github/workflows/headers-check.yml).
set -euo pipefail

URL="${1:-https://hsoja-tradepro.pages.dev/}"
HEADERS="$(curl -sI "$URL")"

fail=0
check() {
  local header="$1"
  if ! grep -qi "^${header}:" <<<"$HEADERS"; then
    echo "FALTA: $header"
    fail=1
  fi
}

check "strict-transport-security"
check "content-security-policy"
check "x-content-type-options"
check "x-frame-options"
check "permissions-policy"

if [ "$fail" -eq 1 ]; then
  echo "Cabeceras de seguridad incompletas en $URL" >&2
  exit 1
fi
echo "OK: todas las cabeceras de seguridad esperadas están presentes en $URL"
