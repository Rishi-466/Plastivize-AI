"""Build the globe's plastic data from published open datasets (no estimates of our own).

Sources (downloaded fresh each run, SHA-256 of every download recorded in the output):
  OECD Global Plastics Outlook, OECD Data Explorer (CC BY 4.0):
    DF_PW       plastic waste by end-of-life fate and region, 2010-2019 (Mt)
    DF_PW_2019  plastic waste by polymer and region, 2019 (Mt)
  Our World in Data grapher (CC BY 4.0), country level:
    plastic-waste-per-capita              Jambeck et al. (2015), Science 347:768, data year 2010 (kg/person/day)
    mismanaged-plastic-waste-per-capita   Meijer et al. (2021), Science Advances 7:eaaz5803, data year 2019 (kg/person/year)
    share-of-global-plastic-waste-emitted-to-the-ocean   Meijer et al. (2021), 2019 (%)
  Natural Earth 1:110m admin-0 countries v5.1.2 (public domain), for "which country is this point in".

Output: public/data/plastic-geo.json (regions, countries, sources) and public/data/countries-110m.json
(country outlines, coordinates rounded to 0.01 degrees).
The country -> OECD region table below is our own mapping to the region names used in the OECD data.
Usage: ml/.venv/bin/python ml/build_geo.py
"""
import csv
import hashlib
import io
import json
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data"
UA = {"User-Agent": "plastivize-data/1.0"}
OECD = "https://sdmx.oecd.org/public/rest/data/OECD.ENV.EEI,{flow},1.0/all?dimensionAtObservation=AllDimensions&format=csvfilewithlabels"
OWID = "https://ourworldindata.org/grapher/{slug}.csv?v=1&csvType=full&useColumnShortNames=false"
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson"

REGIONS = {
    "USA": "United States", "CAN": "Canada", "CHN": "China", "IND": "India",
    "OECDA_O": "Other OECD America", "A8": "Latin America", "EUOECD": "EU countries in the OECD",
    "OECDEXEU": "OECD Europe outside the EU", "OECDS": "OECD Asia", "O6": "Australia and New Zealand",
    "EUXOECD": "EU countries outside the OECD", "ESXOECD_O": "Other Eurasia", "F98": "Middle East and North Africa",
    "F_O": "Other Africa", "S_O": "Other Asia",
}
# A word that must appear in OECD's own label for each code, so a mixed-up code fails the build.
LABEL_CHECK = {"A8": "Latin America", "O6": "Australia", "S_O": "Other Asia", "F_O": "Other Africa", "F98": "Middle East", "OECDS": "OECD Asia",
               "ESXOECD_O": "Eurasia", "OECDA_O": "Other OECD America", "IND": "India", "CHN": "China", "USA": "United States", "CAN": "Canada",
               "EUOECD": "countries in OECD", "EUXOECD": "non-OECD", "OECDEXEU": "Non-European Union"}
# ISO 3166-1 alpha-3 -> OECD Global Plastics Outlook region. Countries not listed fall back by continent (see region_for).
MEMBERS = {
    "OECDA_O": "CHL COL CRI MEX",
    "EUOECD": "AUT BEL CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX NLD POL PRT SVK SVN ESP SWE",
    "OECDEXEU": "GBR NOR CHE ISL TUR ISR",
    "OECDS": "JPN KOR",
    "O6": "AUS NZL",
    "EUXOECD": "BGR HRV CYP MLT ROU",
    "ESXOECD_O": "RUS UKR BLR MDA GEO ARM AZE KAZ KGZ TJK TKM UZB SRB BIH MNE MKD ALB XKX",
    "F98": "DZA EGY LBY MAR TUN ESH IRN IRQ JOR KWT LBN OMN QAT SAU SYR ARE YEM BHR PSE",
}
CONTINENT_REGION = {"Africa": "F_O", "Asia": "S_O", "Oceania": "S_O", "South America": "A8", "North America": "A8", "Europe": "ESXOECD_O"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read()


def main():
    sources, raw = [], {}
    for key, url in [("pw", OECD.format(flow="DSD_PW@DF_PW")), ("pw2019", OECD.format(flow="DSD_PW_2019@DF_PW_2019")),
                     ("percap", OWID.format(slug="plastic-waste-per-capita")),
                     ("mis", OWID.format(slug="mismanaged-plastic-waste-per-capita")),
                     ("ocean", OWID.format(slug="share-of-global-plastic-waste-emitted-to-the-ocean")), ("ne", NE)]:
        raw[key] = get(url)
        sources.append({"key": key, "url": url, "sha256": hashlib.sha256(raw[key]).hexdigest(), "bytes": len(raw[key])})
    rows = lambda k: list(csv.DictReader(io.StringIO(raw[k].decode("utf-8"))))

    regions = {code: {"name": name, "fate2019": {}, "trend": {}, "polymers2019": {}} for code, name in REGIONS.items()}
    for r in rows("pw"):
        if r["REF_AREA"] in regions:
            assert LABEL_CHECK[r["REF_AREA"]] in r["Reference area"], (r["REF_AREA"], r["Reference area"])
        if r["MEASURE"] != "PW_EL_REGION" or r["REF_AREA"] not in regions or not r["OBS_VALUE"]:
            continue
        v, reg = float(r["OBS_VALUE"]), regions[r["REF_AREA"]]
        if r["PLASTIC_END_LIFE"] == "TOTAL":
            reg["trend"][r["TIME_PERIOD"]] = round(v, 3)
        elif r["TIME_PERIOD"] == "2019":
            reg["fate2019"][r["PLASTIC_END_LIFE"]] = round(v, 3)
    for r in rows("pw2019"):
        if r["REF_AREA"] in regions and r["PLASTIC_APP"] == "TOTAL" and r["OBS_VALUE"]:
            regions[r["REF_AREA"]]["polymers2019"][r["PLASTIC_POLYMER"]] = round(float(r["OBS_VALUE"]), 3)
    for code, reg in regions.items():
        reg["trend"] = dict(sorted(reg["trend"].items()))
        assert reg["fate2019"] and reg["polymers2019"] and len(reg["trend"]) >= 5, code

    countries = {}
    member_of = {iso: reg for reg, isos in MEMBERS.items() for iso in isos.split()} | {c: c for c in ("USA", "CAN", "CHN", "IND")}
    ne = json.loads(raw["ne"])
    outlines = []
    for f in ne["features"]:
        p = f["properties"]
        iso = p["ISO_A3"] if p["ISO_A3"] != "-99" else p["ADM0_A3"]
        region = member_of.get(iso) or CONTINENT_REGION.get(p["CONTINENT"])
        if not region:
            continue
        countries[iso] = {"name": p["NAME"], "iso2": p["ISO_A2_EH"] if p["ISO_A2_EH"] != "-99" else "", "region": region}
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        outlines.append({"iso": iso, "p": [[[[round(x, 2), round(y, 2)] for x, y in ring] for ring in poly] for poly in polys]})
    for iso, reg in member_of.items():  # members too small for the 1:110m map (Malta, Bahrain, ...) still get a region
        countries.setdefault(iso, {"name": iso, "iso2": "", "region": reg})
    for key, field, scale in [("percap", "Per capita plastic waste", 365), ("mis", "Mismanaged plastic waste per capita", 1),
                              ("ocean", "Share of global plastic waste emitted to the ocean", 1)]:
        for r in rows(key):
            if r["Code"] in countries and r[field]:
                countries[r["Code"]][key] = round(float(r[field]) * scale, 3)
                countries[r["Code"]][key + "Year"] = int(r["Year"])

    data = {"built": date.today().isoformat(), "regions": regions, "countries": countries, "sources": sources}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "plastic-geo.json").write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    (OUT / "countries-110m.json").write_text(json.dumps(outlines, separators=(",", ":")) + "\n")
    print(len(regions), "regions,", len(countries), "countries,", sum("mis" in c for c in countries.values()), "with mismanaged data")


if __name__ == "__main__":
    main()
