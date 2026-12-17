#!/usr/bin/env python3
"""
fetch_rei_cfe.py — Télécharge, valide et compile les données CFE officielles
DGFiP REI 2025 (Licence Ouverte 2.0 Etalab, ~35 000 communes françaises).

Source data.gouv.fr :
  Dataset 6aa94b9e5ddd8c00a2b4ab15 (extrait normalisé du REI 2025 DGFiP 6657c57abbefc8869c7c6364)
  CSV direct : https://emetexpertise.fr/observatoire/cotisation-fonciere-des-entreprises.csv
"""

from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import io
import json
import math
import re
import statistics
import unicodedata
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

CSV_URL = "https://emetexpertise.fr/observatoire/cotisation-fonciere-des-entreprises.csv"
ROOT = Path(__file__).resolve().parent.parent
RAW_CSV_PATH = ROOT / "data" / "raw" / "rei-2025-cfe.csv"
PUBLIC_DATA_DIR = ROOT / "public" / "data"
DEPT_SHARDS_DIR = PUBLIC_DATA_DIR / "dept"
SRC_DATA_DIR = ROOT / "src" / "data"
PUBLIC_API_DIR = ROOT / "public" / "api"

TOP_COMMUNES_LIMIT = 5000

DEPT_NAMES: dict[str, tuple[str, str]] = {
    "01": ("Ain", "Auvergne-Rhône-Alpes"),
    "02": ("Aisne", "Hauts-de-France"),
    "03": ("Allier", "Auvergne-Rhône-Alpes"),
    "04": ("Alpes-de-Haute-Provence", "Provence-Alpes-Côte d'Azur"),
    "05": ("Hautes-Alpes", "Provence-Alpes-Côte d'Azur"),
    "06": ("Alpes-Maritimes", "Provence-Alpes-Côte d'Azur"),
    "07": ("Ardèche", "Auvergne-Rhône-Alpes"),
    "08": ("Ardennes", "Grand Est"),
    "09": ("Ariège", "Occitanie"),
    "10": ("Aube", "Grand Est"),
    "11": ("Aude", "Occitanie"),
    "12": ("Aveyron", "Occitanie"),
    "13": ("Bouches-du-Rhône", "Provence-Alpes-Côte d'Azur"),
    "14": ("Calvados", "Normandie"),
    "15": ("Cantal", "Auvergne-Rhône-Alpes"),
    "16": ("Charente", "Nouvelle-Aquitaine"),
    "17": ("Charente-Maritime", "Nouvelle-Aquitaine"),
    "18": ("Cher", "Centre-Val de Loire"),
    "19": ("Corrèze", "Nouvelle-Aquitaine"),
    "2A": ("Corse-du-Sud", "Corse"),
    "2B": ("Haute-Corse", "Corse"),
    "21": ("Côte-d'Or", "Bourgogne-Franche-Comté"),
    "22": ("Côtes-d'Armor", "Bretagne"),
    "23": ("Creuse", "Nouvelle-Aquitaine"),
    "24": ("Dordogne", "Nouvelle-Aquitaine"),
    "25": ("Doubs", "Bourgogne-Franche-Comté"),
    "26": ("Drôme", "Auvergne-Rhône-Alpes"),
    "27": ("Eure", "Normandie"),
    "28": ("Eure-et-Loir", "Centre-Val de Loire"),
    "29": ("Finistère", "Bretagne"),
    "30": ("Gard", "Occitanie"),
    "31": ("Haute-Garonne", "Occitanie"),
    "32": ("Gers", "Occitanie"),
    "33": ("Gironde", "Nouvelle-Aquitaine"),
    "34": ("Hérault", "Occitanie"),
    "35": ("Ille-et-Vilaine", "Bretagne"),
    "36": ("Indre", "Centre-Val de Loire"),
    "37": ("Indre-et-Loire", "Centre-Val de Loire"),
    "38": ("Isère", "Auvergne-Rhône-Alpes"),
    "39": ("Jura", "Bourgogne-Franche-Comté"),
    "40": ("Landes", "Nouvelle-Aquitaine"),
    "41": ("Loir-et-Cher", "Centre-Val de Loire"),
    "42": ("Loire", "Auvergne-Rhône-Alpes"),
    "43": ("Haute-Loire", "Auvergne-Rhône-Alpes"),
    "44": ("Loire-Atlantique", "Pays de la Loire"),
    "45": ("Loiret", "Centre-Val de Loire"),
    "46": ("Lot", "Occitanie"),
    "47": ("Lot-et-Garonne", "Nouvelle-Aquitaine"),
    "48": ("Lozère", "Occitanie"),
    "49": ("Maine-et-Loire", "Pays de la Loire"),
    "50": ("Manche", "Normandie"),
    "51": ("Marne", "Grand Est"),
    "52": ("Haute-Marne", "Grand Est"),
    "53": ("Mayenne", "Pays de la Loire"),
    "54": ("Meurthe-et-Moselle", "Grand Est"),
    "55": ("Meuse", "Grand Est"),
    "56": ("Morbihan", "Bretagne"),
    "57": ("Moselle", "Grand Est"),
    "58": ("Nièvre", "Bourgogne-Franche-Comté"),
    "59": ("Nord", "Hauts-de-France"),
    "60": ("Oise", "Hauts-de-France"),
    "61": ("Orne", "Normandie"),
    "62": ("Pas-de-Calais", "Hauts-de-France"),
    "63": ("Puy-de-Dôme", "Auvergne-Rhône-Alpes"),
    "64": ("Pyrénées-Atlantiques", "Nouvelle-Aquitaine"),
    "65": ("Hautes-Pyrénées", "Occitanie"),
    "66": ("Pyrénées-Orientales", "Occitanie"),
    "67": ("Bas-Rhin", "Grand Est"),
    "68": ("Haut-Rhin", "Grand Est"),
    "69": ("Rhône", "Auvergne-Rhône-Alpes"),
    "70": ("Haute-Saône", "Bourgogne-Franche-Comté"),
    "71": ("Saône-et-Loire", "Bourgogne-Franche-Comté"),
    "72": ("Sarthe", "Pays de la Loire"),
    "73": ("Savoie", "Auvergne-Rhône-Alpes"),
    "74": ("Haute-Savoie", "Auvergne-Rhône-Alpes"),
    "75": ("Paris", "Île-de-France"),
    "76": ("Seine-Maritime", "Normandie"),
    "77": ("Seine-et-Marne", "Île-de-France"),
    "78": ("Yvelines", "Île-de-France"),
    "79": ("Deux-Sèvres", "Nouvelle-Aquitaine"),
    "80": ("Somme", "Hauts-de-France"),
    "81": ("Tarn", "Occitanie"),
    "82": ("Tarn-et-Garonne", "Occitanie"),
    "83": ("Var", "Provence-Alpes-Côte d'Azur"),
    "84": ("Vaucluse", "Provence-Alpes-Côte d'Azur"),
    "85": ("Vendée", "Pays de la Loire"),
    "86": ("Vienne", "Nouvelle-Aquitaine"),
    "87": ("Haute-Vienne", "Nouvelle-Aquitaine"),
    "88": ("Vosges", "Grand Est"),
    "89": ("Yonne", "Bourgogne-Franche-Comté"),
    "90": ("Territoire de Belfort", "Bourgogne-Franche-Comté"),
    "91": ("Essonne", "Île-de-France"),
    "92": ("Hauts-de-Seine", "Île-de-France"),
    "93": ("Seine-Saint-Denis", "Île-de-France"),
    "94": ("Val-de-Marne", "Île-de-France"),
    "95": ("Val-d'Oise", "Île-de-France"),
    "971": ("Guadeloupe", "Outre-mer"),
    "972": ("Martinique", "Outre-mer"),
    "973": ("Guyane", "Outre-mer"),
    "974": ("La Réunion", "Outre-mer"),
    "976": ("Mayotte", "Outre-mer"),
}

REQUIRED_COLUMNS = [
    "code_insee",
    "commune",
    "code_departement",
    "codes_postaux",
    "population",
    "epci",
    "regime",
    "taux_global_hors_zone_activite_pct",
    "base_minimum_tranche_1",
    "base_minimum_tranche_2",
    "base_minimum_tranche_3",
    "base_minimum_tranche_4",
    "base_minimum_tranche_5",
    "base_minimum_tranche_6",
]


def slugify(text: str) -> str:
    text = text.replace("œ", "oe").replace("Œ", "oe").replace("æ", "ae").replace("Æ", "ae")
    norm = unicodedata.normalize("NFKD", text)
    ascii_str = "".join(ch for ch in norm if not unicodedata.combining(ch))
    ascii_str = ascii_str.lower()
    ascii_str = re.sub(r"[^a-z0-9]+", "-", ascii_str)
    ascii_str = re.sub(r"-{2,}", "-", ascii_str).strip("-")
    return ascii_str or "commune"


def parse_float(val: str) -> float | None:
    s = (val or "").strip().replace(",", ".")
    if not s:
        return None
    try:
        v = float(s)
        return v if math.isfinite(v) else None
    except ValueError:
        return None


def parse_int(val: str) -> int | None:
    s = (val or "").strip().replace(" ", "").replace("\u202f", "")
    if not s:
        return None
    try:
        return int(round(float(s.replace(",", "."))))
    except ValueError:
        return None


def compact_postal_codes(raw_cp: str) -> list[str]:
    if not raw_cp:
        return []
    seen: list[str] = []
    for part in raw_cp.split(","):
        cp = part.strip()
        if cp and cp not in seen:
            seen.append(cp)
    return seen


def download_csv(force: bool = False) -> bytes:
    RAW_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    if RAW_CSV_PATH.exists() and not force:
        return RAW_CSV_PATH.read_bytes()
    req = urllib.request.Request(
        CSV_URL,
        headers={"User-Agent": "BarometreCFE/1.0 (+https://barometre-cfe.com)"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        if resp.status != 200:
            raise RuntimeError(f"HTTP {resp.status} while downloading {CSV_URL}")
        data = resp.read()
    RAW_CSV_PATH.write_bytes(data)
    return data


def validate_ground_truth(by_insee: dict[str, dict[str, Any]]) -> None:
    """Assertions strictes de vérité terrain REI 2025 DGFiP."""
    paris = by_insee["75056"]
    assert paris["taux"] == 16.52, f"Paris taux mismatch: {paris['taux']}"
    assert paris["bases"] == [416, 416, 416, 2432, 2432, 2432], f"Paris bases mismatch: {paris['bases']}"
    assert round(paris["bases"][2] * paris["taux"] / 100) == 69, "Paris T3 CFE mismatch"

    bordeaux = by_insee["33063"]
    assert bordeaux["taux"] == 35.06, f"Bordeaux taux mismatch: {bordeaux['taux']}"
    assert bordeaux["bases"][2] == 2353, f"Bordeaux base T3 mismatch: {bordeaux['bases']}"
    assert round(bordeaux["bases"][2] * bordeaux["taux"] / 100) == 825, "Bordeaux T3 CFE mismatch"

    toulouse = by_insee["31555"]
    assert toulouse["taux"] == 36.58, f"Toulouse taux mismatch: {toulouse['taux']}"
    assert toulouse["bases"][2] == 1906, f"Toulouse base T3 mismatch: {toulouse['bases']}"
    assert round(toulouse["bases"][2] * toulouse["taux"] / 100) == 697, "Toulouse T3 CFE mismatch"

    marseille = by_insee["13055"]
    assert marseille["taux"] == 33.03, f"Marseille taux mismatch: {marseille['taux']}"
    assert marseille["bases"][2] == 2068, f"Marseille base T3 mismatch: {marseille['bases']}"
    assert round(marseille["bases"][2] * marseille["taux"] / 100) == 683, "Marseille T3 CFE mismatch"

    lyon = by_insee["69123"]
    assert lyon["taux"] == 30.34, f"Lyon taux mismatch: {lyon['taux']}"
    assert lyon["bases"][2] == 2123, f"Lyon base T3 mismatch: {lyon['bases']}"
    assert round(lyon["bases"][2] * lyon["taux"] / 100) == 644, "Lyon T3 CFE mismatch"

    puteaux = by_insee["92062"]
    assert puteaux["taux"] == 20.54, f"Puteaux taux mismatch: {puteaux['taux']}"
    assert puteaux["bases"][2] == 2281, f"Puteaux base T3 mismatch: {puteaux['bases']}"
    puteaux_t3 = puteaux["bases"][2] * puteaux["taux"] / 100
    assert 468.0 <= puteaux_t3 <= 469.0, f"Puteaux T3 CFE mismatch: {puteaux_t3}"


def build_datasets(force_refresh: bool = False) -> None:
    raw_bytes = download_csv(force=force_refresh)
    sha256 = hashlib.sha256(raw_bytes).hexdigest()
    text = raw_bytes.decode("utf-8-sig")

    reader = csv.DictReader(io.StringIO(text), delimiter=";")
    assert reader.fieldnames is not None, "CSV header missing"
    for col in REQUIRED_COLUMNS:
        assert col in reader.fieldnames, f"Missing required CSV column: {col}"

    communes: list[dict[str, Any]] = []
    by_insee: dict[str, dict[str, Any]] = {}

    for row in reader:
        insee = (row["code_insee"] or "").strip().upper()
        name = (row["commune"] or "").strip()
        dept = (row["code_departement"] or "").strip().upper()
        if not insee or not name or not dept:
            continue

        cps = compact_postal_codes(row.get("codes_postaux", ""))
        pop = parse_int(row.get("population", "")) or 0
        epci = (row.get("epci") or "").strip()
        regime = (row.get("regime") or "").strip().upper()

        taux = parse_float(row.get("taux_global_hors_zone_activite_pct", ""))
        taux_fallback = False
        if taux is None or taux <= 0:
            p12 = parse_float(row.get("taux_communal_p12", "")) or 0.0
            p32_1 = parse_float(row.get("taux_intercommunal_hors_zone_p32_1", "")) or 0.0
            p32 = parse_float(row.get("taux_intercommunal_p32", "")) or 0.0
            p22 = parse_float(row.get("taux_part_syndicale_p22", "")) or 0.0
            calc = round(p12 + (p32_1 if p32_1 > 0 else p32) + p22, 2)
            if calc > 0:
                taux = calc
                taux_fallback = True
            else:
                taux = None
        else:
            taux = round(taux, 2)

        raw_bases = [parse_int(row.get(f"base_minimum_tranche_{i}", "")) for i in range(1, 7)]
        bases: list[int] | None = raw_bases if all(b is not None and b > 0 for b in raw_bases) else None

        etat_raw = (row.get("etat") or "").strip()
        if taux is None:
            etat = "aucun_taux"
        elif bases is None:
            etat = "base_non_diffusee"
        else:
            etat = etat_raw if etat_raw in ("ok", "base_non_diffusee", "aucun_taux") else "ok"

        cfe_t3 = round(bases[2] * taux / 100.0) if (bases is not None and taux is not None) else None

        record = {
            "code_insee": insee,
            "commune": name,
            "slug": slugify(name),
            "dept": dept,
            "cps": cps,
            "pop": pop,
            "epci": epci,
            "regime": regime,
            "taux": taux,
            "taux_fallback": taux_fallback,
            "bases": bases,
            "etat": etat,
            "cfe_t3": cfe_t3,
        }
        communes.append(record)
        by_insee[insee] = record

    assert len(communes) >= 34000, f"Expected >= 34000 communes, got {len(communes)}"
    validate_ground_truth(by_insee)

    # Sort descending by population for Top 1,000 static pre-rendering
    sorted_by_pop = sorted(communes, key=lambda c: (-c["pop"], c["code_insee"]))
    top_communes = sorted_by_pop[:TOP_COMMUNES_LIMIT]
    top_insee_set = {c["code_insee"] for c in top_communes}

    for must_have in ("75056", "33063", "31555", "13055", "69123", "92062"):
        assert must_have in top_insee_set, f"{must_have} missing from top 1000"

    # Prepare directories
    DEPT_SHARDS_DIR.mkdir(parents=True, exist_ok=True)
    SRC_DATA_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_API_DIR.mkdir(parents=True, exist_ok=True)

    # Group by department
    by_dept: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for c in communes:
        by_dept[c["dept"]].append(c)

    paris_cfe_t3 = by_insee["75056"]["cfe_t3"]
    assert paris_cfe_t3 == 69

    # Write department JSON shards (public/data/dept/[code].json)
    departements_summary: list[dict[str, Any]] = []
    dept_order = sorted(by_dept.keys(), key=lambda d: (len(d), d))

    for dept_code in dept_order:
        dept_rows = sorted(by_dept[dept_code], key=lambda c: (-c["pop"], c["commune"]))
        dept_name, region_name = DEPT_NAMES.get(dept_code, (f"Département {dept_code}", "France"))
        dept_slug = slugify(dept_name)

        shard_communes: dict[str, Any] = {}
        for c in dept_rows:
            shard_communes[c["code_insee"]] = {
                "i": c["code_insee"],
                "n": c["commune"],
                "s": c["slug"],
                "d": c["dept"],
                "cp": ",".join(c["cps"]),
                "p": c["pop"],
                "e": c["epci"],
                "r": c["regime"],
                "t": c["taux"],
                "b": c["bases"],
                "st": "ok" if c["etat"] == "ok" else ("bnd" if c["etat"] == "base_non_diffusee" else "at"),
                "top": 1 if c["code_insee"] in top_insee_set else 0,
            }

        shard_payload = {
            "dept": dept_code,
            "name": dept_name,
            "slug": dept_slug,
            "region": region_name,
            "count": len(dept_rows),
            "communes": shard_communes,
        }
        shard_path = DEPT_SHARDS_DIR / f"{dept_code}.json"
        shard_path.write_text(json.dumps(shard_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

        valid_t3 = [c for c in dept_rows if c["cfe_t3"] is not None]
        valid_taux = [c["taux"] for c in dept_rows if c["taux"] is not None]
        avg_taux = round(sum(valid_taux) / len(valid_taux), 2) if valid_taux else None
        avg_t3 = round(sum(c["cfe_t3"] for c in valid_t3) / len(valid_t3)) if valid_t3 else None
        med_t3 = round(statistics.median([c["cfe_t3"] for c in valid_t3])) if valid_t3 else None
        max_c = max(valid_t3, key=lambda c: (c["cfe_t3"], c["pop"])) if valid_t3 else None
        min_c = min(valid_t3, key=lambda c: (c["cfe_t3"], -c["pop"])) if valid_t3 else None

        departements_summary.append(
            {
                "code": dept_code,
                "name": dept_name,
                "slug": dept_slug,
                "region": region_name,
                "communesCount": len(dept_rows),
                "population": sum(c["pop"] for c in dept_rows),
                "avgTaux": avg_taux,
                "avgCfeT3": avg_t3,
                "medianCfeT3": med_t3,
                "maxCfeCommune": (
                    {
                        "code_insee": max_c["code_insee"],
                        "commune": max_c["commune"],
                        "slug": max_c["slug"],
                        "cfe_t3": max_c["cfe_t3"],
                        "taux": max_c["taux"],
                    }
                    if max_c
                    else None
                ),
                "minCfeCommune": (
                    {
                        "code_insee": min_c["code_insee"],
                        "commune": min_c["commune"],
                        "slug": min_c["slug"],
                        "cfe_t3": min_c["cfe_t3"],
                        "taux": min_c["taux"],
                    }
                    if min_c
                    else None
                ),
                "topCommunes": [
                    {
                        "code_insee": c["code_insee"],
                        "commune": c["commune"],
                        "slug": c["slug"],
                        "pop": c["pop"],
                        "taux": c["taux"],
                        "cfe_t3": c["cfe_t3"],
                        "etat": c["etat"],
                    }
                    for c in dept_rows[:12]
                ],
            }
        )

    assert len(departements_summary) == 101, f"Expected 101 departments, got {len(departements_summary)}"

    # Write ultra-compact department-grouped search index (public/data/search-index.txt)
    # Sorting by dept/insee gives massive gzip prefix compression (< 300 KB gzip for all 35k communes!)
    # Format:
    #   @<dept>
    #   <insee_suffix>|<commune>|<cp_compact>|<pop_tier>
    # Where:
    #   insee_suffix = code_insee without leading dept (2-3 chars)
    #   cp_compact   = comma-separated postal codes; if a CP starts with dept (2 chars) omit the 2-char prefix, else prefix with '='
    #   pop_tier     = single hex digit 0..9 encoding population magnitude for instant autocomplete ranking
    def pop_tier(pop: int) -> str:
        if pop >= 200_000:
            return "9"
        if pop >= 100_000:
            return "8"
        if pop >= 50_000:
            return "7"
        if pop >= 20_000:
            return "6"
        if pop >= 10_000:
            return "5"
        if pop >= 5_000:
            return "4"
        if pop >= 2_000:
            return "3"
        if pop >= 1_000:
            return "2"
        if pop >= 300:
            return "1"
        return "0"

    search_lines: list[str] = []
    for dept_code in dept_order:
        search_lines.append(f"@{dept_code}")
        cp_prefix = dept_code if len(dept_code) == 2 and dept_code.isdigit() else (
            "20" if dept_code in ("2A", "2B") else dept_code[:2]
        )
        for c in sorted(by_dept[dept_code], key=lambda x: x["code_insee"]):
            insee_suf = c["code_insee"][len(dept_code):] if c["code_insee"].startswith(dept_code) else "=" + c["code_insee"]
            comp_cps = []
            for cp in c["cps"]:
                if len(cp) == 5 and cp.startswith(cp_prefix):
                    comp_cps.append(cp[2:])
                else:
                    comp_cps.append("=" + cp)
            search_lines.append(f"{insee_suf}|{c['commune']}|{','.join(comp_cps)}|{pop_tier(c['pop'])}")

    search_txt = "\n".join(search_lines)
    search_txt_bytes = search_txt.encode("utf-8")
    search_gz_bytes = gzip.compress(search_txt_bytes, compresslevel=9)
    print(f"search-index.txt: raw={len(search_txt_bytes):,} B | gzip={len(search_gz_bytes):,} B")
    assert len(search_gz_bytes) < 350_000, f"Search index too large gzipped: {len(search_gz_bytes)} B"
    (PUBLIC_DATA_DIR / "search-index.txt").write_bytes(search_txt_bytes)

    # Write Paris reference JSON (for edge function & client fast access)
    paris_ref = by_insee["75056"]
    (PUBLIC_DATA_DIR / "paris-ref.json").write_text(
        json.dumps(paris_ref, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    # Write src/data/top-communes.json (Top 1000 static pages)
    (SRC_DATA_DIR / "top-communes.json").write_text(
        json.dumps(top_communes, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    # Write src/data/departements.json
    (SRC_DATA_DIR / "departements.json").write_text(
        json.dumps(departements_summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Write src/data/sitemap-communes.json (strict crawl-budget whitelist: valid communes >= 20,000 hab)
    sitemap_all = [
        [c["slug"], c["code_insee"]]
        for c in top_communes
        if c["etat"] == "ok" and c["cfe_t3"] is not None and c["pop"] >= 20_000
    ]
    (SRC_DATA_DIR / "sitemap-communes.json").write_text(
        json.dumps(sitemap_all, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    # Compute rich national statistics for /analyses/* & Open Data API
    valid_all = [c for c in communes if c["etat"] == "ok" and c["cfe_t3"] is not None and c["taux"] is not None]
    all_t3_vals = sorted(c["cfe_t3"] for c in valid_all)
    all_taux_vals = sorted(c["taux"] for c in valid_all)

    # Large cities (> 50 000 hab) & Top 50 largest cities in France
    large_cities_50k = [c for c in valid_all if c["pop"] >= 50_000]
    top50_by_pop = sorted(valid_all, key=lambda c: -c["pop"])[:50]
    top50_expensive = sorted(top50_by_pop, key=lambda c: (-c["cfe_t3"], -c["taux"]))
    top50_cheapest = sorted(top50_by_pop, key=lambda c: (c["cfe_t3"], c["taux"]))

    # Top 50 cities >= 30k hab with highest CFE T3
    cities_30k = [c for c in valid_all if c["pop"] >= 30_000]
    most_expensive_30k = sorted(cities_30k, key=lambda c: (-c["cfe_t3"], -c["pop"]))[:50]
    cheapest_30k = sorted(cities_30k, key=lambda c: (c["cfe_t3"], -c["pop"]))[:50]

    # Distribution buckets for T3 CFE across all valid communes
    pct_above_300 = round(100 * sum(1 for v in all_t3_vals if v >= 300) / len(all_t3_vals), 1)
    pct_above_500 = round(100 * sum(1 for v in all_t3_vals if v >= 500) / len(all_t3_vals), 1)
    pct_above_700 = round(100 * sum(1 for v in all_t3_vals if v >= 700) / len(all_t3_vals), 1)
    pct_cheaper_than_paris = round(100 * sum(1 for v in all_t3_vals if v <= paris_cfe_t3) / len(all_t3_vals), 2)

    # Population weighted average CFE T3
    pop_weighted_num = sum(c["cfe_t3"] * c["pop"] for c in valid_all)
    pop_weighted_den = sum(c["pop"] for c in valid_all)
    pop_weighted_avg_t3 = round(pop_weighted_num / pop_weighted_den) if pop_weighted_den else 0

    # Top 1000 population share
    total_pop = sum(c["pop"] for c in communes)
    top1000_pop = sum(c["pop"] for c in top_communes)
    top1000_pop_pct = round(100 * top1000_pop / total_pop, 1) if total_pop else 0.0

    # Department rankings (exclude Paris 75 when ranking most expensive avg)
    depts_with_avg = [d for d in departements_summary if d["avgCfeT3"] is not None]
    most_expensive_depts = sorted(depts_with_avg, key=lambda d: -d["avgCfeT3"])[:15]
    cheapest_depts = sorted(depts_with_avg, key=lambda d: d["avgCfeT3"])[:15]

    national_stats = {
        "millesime": 2025,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "source": "DGFiP — REI 2025 (Licence Ouverte 2.0 Etalab, data.gouv.fr)",
        "datasetId": "6aa94b9e5ddd8c00a2b4ab15",
        "reiDatasetId": "6657c57abbefc8869c7c6364",
        "csvSha256": sha256,
        "totalCommunes": len(communes),
        "validCommunes": len(valid_all),
        "baseNonDiffuseeCount": sum(1 for c in communes if c["etat"] == "base_non_diffusee"),
        "aucunTauxCount": sum(1 for c in communes if c["etat"] == "aucun_taux"),
        "totalDepartments": len(departements_summary),
        "totalPopulation": total_pop,
        "top1000PopulationSharePct": top1000_pop_pct,
        "searchIndexGzipBytes": len(search_gz_bytes),
        "parisRef": {
            "code_insee": paris_ref["code_insee"],
            "commune": paris_ref["commune"],
            "taux": paris_ref["taux"],
            "bases": paris_ref["bases"],
            "cfe_t3": paris_ref["cfe_t3"],
        },
        "national": {
            "medianTaux": round(statistics.median(all_taux_vals), 2),
            "avgTaux": round(sum(all_taux_vals) / len(all_taux_vals), 2),
            "medianCfeT3": round(statistics.median(all_t3_vals)),
            "avgCfeT3": round(sum(all_t3_vals) / len(all_t3_vals)),
            "popWeightedAvgCfeT3": pop_weighted_avg_t3,
            "minCfeT3": all_t3_vals[0],
            "maxCfeT3": all_t3_vals[-1],
            "pctAbove300": pct_above_300,
            "pctAbove500": pct_above_500,
            "pctAbove700": pct_above_700,
            "pctCheaperOrEqualParis": pct_cheaper_than_paris,
        },
        "top50LargeCitiesByCfeDesc": [
            {
                "code_insee": c["code_insee"],
                "commune": c["commune"],
                "slug": c["slug"],
                "dept": c["dept"],
                "pop": c["pop"],
                "taux": c["taux"],
                "base_t3": c["bases"][2],
                "cfe_t3": c["cfe_t3"],
                "diff_paris_t3": c["cfe_t3"] - paris_cfe_t3,
            }
            for c in top50_expensive
        ],
        "top50LargeCitiesByCfeAsc": [
            {
                "code_insee": c["code_insee"],
                "commune": c["commune"],
                "slug": c["slug"],
                "dept": c["dept"],
                "pop": c["pop"],
                "taux": c["taux"],
                "base_t3": c["bases"][2],
                "cfe_t3": c["cfe_t3"],
                "diff_paris_t3": c["cfe_t3"] - paris_cfe_t3,
            }
            for c in top50_cheapest[:15]
        ],
        "mostExpensiveCities30k": [
            {
                "code_insee": c["code_insee"],
                "commune": c["commune"],
                "slug": c["slug"],
                "dept": c["dept"],
                "pop": c["pop"],
                "taux": c["taux"],
                "base_t3": c["bases"][2],
                "cfe_t3": c["cfe_t3"],
                "diff_paris_t3": c["cfe_t3"] - paris_cfe_t3,
            }
            for c in most_expensive_30k[:25]
        ],
        "cheapestCities30k": [
            {
                "code_insee": c["code_insee"],
                "commune": c["commune"],
                "slug": c["slug"],
                "dept": c["dept"],
                "pop": c["pop"],
                "taux": c["taux"],
                "base_t3": c["bases"][2],
                "cfe_t3": c["cfe_t3"],
                "diff_paris_t3": c["cfe_t3"] - paris_cfe_t3,
            }
            for c in cheapest_30k[:25]
        ],
        "largeCities50kCount": len(large_cities_50k),
        "mostExpensiveDepts": [
            {
                "code": d["code"],
                "name": d["name"],
                "slug": d["slug"],
                "avgCfeT3": d["avgCfeT3"],
                "avgTaux": d["avgTaux"],
            }
            for d in most_expensive_depts
        ],
        "cheapestDepts": [
            {
                "code": d["code"],
                "name": d["name"],
                "slug": d["slug"],
                "avgCfeT3": d["avgCfeT3"],
                "avgTaux": d["avgTaux"],
            }
            for d in cheapest_depts
        ],
    }

    (SRC_DATA_DIR / "national-stats.json").write_text(
        json.dumps(national_stats, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Open Data JSON API endpoint for journalists / AI citations
    api_payload = {
        "name": "Baromètre CFE & Domiciliation — Top 50 grandes villes françaises (REI 2025 DGFiP)",
        "url": "https://barometre-cfe.com/api/cfe-top-villes.json",
        "license": "Licence Ouverte 2.0 (Etalab) — Données sources DGFiP REI 2025",
        "millesime": 2025,
        "generated_at": national_stats["generatedAt"],
        "paris_reference": national_stats["parisRef"],
        "national_summary": national_stats["national"],
        "top_50_grandes_villes_par_cfe_t3": national_stats["top50LargeCitiesByCfeDesc"],
    }
    (PUBLIC_API_DIR / "cfe-top-villes.json").write_text(
        json.dumps(api_payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print(
        f"OK: {len(communes)} communes ({len(valid_all)} ok, "
        f"{national_stats['baseNonDiffuseeCount']} base_non_diffusee, "
        f"{national_stats['aucunTauxCount']} aucun_taux), "
        f"{len(departements_summary)} depts, top1000 pop share={top1000_pop_pct}%, "
        f"median CFE T3={national_stats['national']['medianCfeT3']} EUR, "
        f"pop-weighted avg CFE T3={pop_weighted_avg_t3} EUR"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Compile official DGFiP REI 2025 CFE dataset")
    parser.add_argument("--refresh", action="store_true", help="Force re-download from source URL")
    args = parser.parse_args()
    build_datasets(force_refresh=args.refresh)


if __name__ == "__main__":
    main()
