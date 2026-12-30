"""Regenerates src/data/company-facts.json from each company's latest 10-K on SEC EDGAR.

Uses Quant-lab's ingest and iXBRL parser. A figure is written only if it is tagged in the
filing itself (consolidated context, right period); otherwise it is null. Never 0.

    QUANT_LAB_PATH=../quant-lab EDGAR_CONTACT=you@example.com python scripts/build_company_facts.py
    QUANT_LAB_PATH=../quant-lab python scripts/build_company_facts.py --from-quant-lab   (offline)
"""

import json
import os
import re
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, os.environ["QUANT_LAB_PATH"])
from extract import ixbrl  # noqa: E402
from ingest import edgar  # noqa: E402

TICKERS = {
    "NVDA": "NVIDIA", "SPGI": "S&P Global", "AAPL": "Apple", "COST": "Costco", "UBER": "Uber",
    "MSFT": "Microsoft", "AMZN": "Amazon", "GOOGL": "Alphabet (Google)", "TSLA": "Tesla",
    "JPM": "JPMorgan Chase", "V": "Visa", "WMT": "Walmart", "KO": "Coca-Cola", "JNJ": "Johnson & Johnson",
}

# key: (kind, candidate us-gaap tags in order of preference)
CONCEPTS = {
    "revenue": ("flow", ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax"]),
    "operatingIncome": ("flow", ["OperatingIncomeLoss"]),
    "netIncome": ("flow", ["NetIncomeLoss"]),
    "operatingCashFlow": ("flow", ["NetCashProvidedByUsedInOperatingActivities"]),
    "capex": ("flow", ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets",
                       "PropertyPlantAndEquipmentAdditions"]),
    "epsDiluted": ("flow", ["EarningsPerShareDiluted"]),
    "receivables": ("instant", ["AccountsReceivableNetCurrent"]),
    "debtLongTerm": ("instant", ["LongTermDebtNoncurrent", "LongTermDebtAndCapitalLeaseObligations"]),
    "debtShortTerm": ("instant", ["DebtCurrent", "LongTermDebtCurrent",
                                  "LongTermDebtAndCapitalLeaseObligationsCurrent"]),
    "commercialPaper": ("instant", ["CommercialPaper"]),
}


def contexts(html: str) -> dict:
    """Consolidated contexts only (no segment): id -> (start | None, end)."""
    out = {}
    for cid, body in re.findall(r'<xbrli:context\b[^>]*\bid="([^"]+)"[^>]*>(.*?)</xbrli:context>', html, re.S):
        if "segment>" in body:
            continue
        found = dict(re.findall(r"<xbrli:(startDate|endDate|instant)>\s*([\d-]+)", body))
        end = found.get("endDate") or found.get("instant")
        if end:
            out[cid] = (found.get("startDate"), end)
    return out


def year_values(text, facts, ctx, kind, tags):
    """The two most recent year ends for the first tag the filing reports."""
    for tag in tags:
        by_end = {}
        for fact in facts:
            if fact.name != f"us-gaap:{tag}" or fact.context_ref not in ctx:
                continue
            start, end = ctx[fact.context_ref]
            if kind == "flow":
                if not start or not 350 <= (date.fromisoformat(end) - date.fromisoformat(start)).days <= 380:
                    continue
            elif start:
                continue
            value = ixbrl.to_number(fact.raw_text, fact.sign, fact.scale)
            if value is None or end in by_end:
                continue
            phrase = text[max(0, fact.text_start - 120): fact.text_end].strip()
            by_end[end] = {"value": value, "periodEnd": end, "tag": f"us-gaap:{tag}", "phrase": phrase}
        if by_end:
            return by_end
    return {}


def from_quant_lab():
    """Offline: reuses the figures Quant-lab already extracted and verified (examples/companies.json).

    Only what Quant-lab stored is copied. Everything else stays null.
    """
    source = json.loads((Path(os.environ["QUANT_LAB_PATH"]) / "examples/companies.json").read_text())
    names = {"operatingIncome": "operating_income", "netIncome": "net_income", "capex": "capex"}
    companies = {}
    for ticker, item in source.items():
        cik, accession = re.fullmatch(r"CIK(\d{10})-(.+)", item["filing_doc_id"]).groups()
        end = item["report_date"]
        figures = {k: {"current": None, "prior": None} for k in CONCEPTS}

        def figure(value, period, tag, phrase):
            return {"value": value, "periodEnd": period, "tag": tag, "phrase": " ".join(phrase.split())}

        for key, theirs in names.items():
            found = item["figures"][theirs]
            if found["value"] is not None and found["citation"] and not found["no_verificado"]:
                figures[key]["current"] = figure(found["value"], end, found["label"], found["citation"]["frase_exacta"])
        # Every value in revenue_series passed Quant-lab's citation verifier; the export keeps no phrase for it.
        series = sorted(item["revenue_series"], key=lambda p: p["period_end"], reverse=True)[:2]
        cited = item["figures"]["revenue"]
        for when, point in zip(("current", "prior"), series):
            phrase = cited["citation"]["frase_exacta"] if point["value"] == cited["value"] else ""
            figures["revenue"][when] = figure(point["value"], point["period_end"], "Ingresos", phrase)
        companies[ticker] = {
            "name": TICKERS[ticker], "form": "10-K", "periodEnd": end, "filingDate": None, "accession": accession,
            "url": f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession.replace('-', '')}/",
            "figures": figures,
        }
    write("Quant-lab (extraídas de SEC EDGAR y pasadas por su verificador de citas)", companies)


def write(source, companies):
    out = Path(__file__).resolve().parent.parent / "src/data/company-facts.json"
    body = {"source": source, "built": date.today().isoformat(), "companies": companies}
    out.write_text(json.dumps(body, indent=1, ensure_ascii=False) + "\n")


def main():
    if "--from-quant-lab" in sys.argv:
        return from_quant_lab()
    companies = {}
    for ticker, name in TICKERS.items():
        filing = edgar.list_10k_filings(edgar.get_cik(ticker), limit=1)[0]
        raw = edgar.download_filing(filing)
        html = raw.decode("utf-8", errors="replace")
        text, facts = ixbrl.parse_ixbrl(html)
        ctx = contexts(html)
        series = {k: year_values(text, facts, ctx, *spec) for k, spec in CONCEPTS.items()}
        current = filing.report_date
        prior = max((e for e in series["revenue"] if e < current), default=None)
        figures = {k: {"current": v.get(current), "prior": v.get(prior)} for k, v in series.items()}
        companies[ticker] = {
            "name": name, "form": "10-K", "periodEnd": current, "priorEnd": prior,
            "filingDate": filing.filing_date, "accession": filing.accession_number,
            "url": filing.document_url, "sha256": edgar.sha256_hex(raw), "figures": figures,
        }
        missing = [f"{k}.{p}" for k, v in figures.items() for p, x in v.items() if x is None]
        print(ticker, current, prior, "missing:", missing)
        for k, v in figures.items():
            print("   ", k, *(x and x["value"] for x in v.values()))
    write(f"SEC EDGAR, descargadas el {date.today().isoformat()}", companies)


if __name__ == "__main__":
    main()
