#!/usr/bin/env python3
"""Política de severidad de Semgrep para TradePro (acordada 2026-12-30, tras
revisión técnica externa): bloquea solo hallazgos ERROR; WARNING/INFO se
listan como aviso, sin bloquear el merge.

Usado por el job `semgrep` del CI (.github/workflows/security.yml), sobre el
JSON que produce `semgrep scan --json`. El chequeo local equivalente vive en
security/gate.py (correr_semgrep) — si cambia una regla, cambia la otra.
"""
import json
import sys


def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else "semgrep-results.json"
    with open(ruta) as f:
        datos = json.load(f)
    resultados = datos.get("results", [])
    altos = [r for r in resultados if r.get("extra", {}).get("severity") == "ERROR"]
    otros = [r for r in resultados if r not in altos]
    for r in resultados:
        sev = r.get("extra", {}).get("severity", "?")
        print(f"{sev} {r.get('check_id')} {r.get('path')}:{r.get('start', {}).get('line')}")
    if altos:
        print(f"\n{len(altos)} hallazgo(s) de severidad ERROR — corrígelos antes de fusionar.")
        sys.exit(1)
    if otros:
        print(f"\n{len(otros)} hallazgo(s) WARNING/INFO — revísalos, no bloquean.")
    sys.exit(0)


if __name__ == "__main__":
    main()
