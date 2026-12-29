#!/usr/bin/env python3
"""Puerta de seguridad local de TradePro.

Corre antes de empujar o abrir un PR: python3 -I security/gate.py --local

No reemplaza el CI (.github/workflows/security.yml) — ese es la fuente de
verdad (gitleaks sobre todo el historial, branch protection). Esto es un
aviso temprano en la máquina de quien está editando.

Detalle de cada regla en docs/SECURITY.md y tests/security.test.ts.
"""
import shutil
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

GREEN = "\033[32m"
RED = "\033[31m"
GRAY = "\033[2m"
RESET = "\033[0m"

results = []  # (nombre, "ok" | "fallo" | "no_verificado", detalle)


def run(nombre, cmd, cwd=REPO_ROOT):
    print(f"\n--- {nombre} ---")
    proc = subprocess.run(cmd, cwd=cwd)
    ok = proc.returncode == 0
    results.append((nombre, "ok" if ok else "fallo", " ".join(cmd)))
    return ok


def requerir_herramienta(nombre, cmd, motivo_si_falta):
    """Como run(), pero si el binario no está instalado cuenta como fallo
    (bloquea el push), no como aviso — de lo contrario basta con no tener
    la herramienta instalada para saltarse el chequeo."""
    herramienta = cmd[0]
    if shutil.which(herramienta) is None:
        print(f"\n--- {nombre} ---")
        print(f"{RED}{herramienta} no está instalado — {motivo_si_falta}{RESET}")
        results.append((nombre, "fallo", motivo_si_falta))
        return
    run(nombre, cmd)


def main():
    if not (REPO_ROOT / "package.json").exists():
        print("No se encontró package.json en la raíz del repo; aborta.", file=sys.stderr)
        sys.exit(2)

    run("npm audit (alto o crítico)", ["npm", "audit", "--audit-level=high"])
    run("npm run verify (test + build + check:dist)", ["npm", "run", "verify"])

    scan = REPO_ROOT / "scripts" / "scan_exposed_files.sh"
    if scan.exists():
        run("scan_exposed_files.sh", ["bash", str(scan)])
    else:
        print("\n--- scan_exposed_files.sh ---")
        print(f"{GRAY}no existe en scripts/ — no se pudo correr{RESET}")
        results.append(("scan_exposed_files.sh", "no_verificado", "archivo ausente"))

    requerir_herramienta(
        "gitleaks (historial local)",
        ["gitleaks", "detect", "--source", str(REPO_ROOT), "--redact", "--no-banner"],
        "instálalo con 'brew install gitleaks'; sin él, un secreto podría salir de "
        "esta máquina sin que nada local lo detecte antes del push",
    )

    print("\n=== Resumen ===")
    fallos = 0
    no_verificados = 0
    for nombre, estado, _ in results:
        if estado == "ok":
            print(f"{GREEN}🟢 {nombre}{RESET}")
        elif estado == "fallo":
            print(f"{RED}🔴 {nombre}{RESET}")
            fallos += 1
        else:
            print(f"⚪ {nombre} — no verificado")
            no_verificados += 1

    if fallos:
        print(f"\n{RED}Bloqueado: {fallos} hallazgo(s) alto(s)/crítico(s). No empujes ni abras PR hasta corregirlos.{RESET}")
        sys.exit(1)
    if no_verificados:
        print(f"\n{GRAY}Aprobado con riesgos: {no_verificados} punto(s) no verificado(s) localmente (ver arriba). El CI los cubre antes de fusionar.{RESET}")
        sys.exit(0)
    print(f"\n{GREEN}Aprobado.{RESET}")
    sys.exit(0)


if __name__ == "__main__":
    main()
