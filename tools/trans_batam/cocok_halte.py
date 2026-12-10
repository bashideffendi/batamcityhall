# Langkah 1 draf rute Trans Batam: cocokkan urutan halte kurasi tiap arah dengan halte bernama di OSM
# (lapisan halte OSM + anggota platform relasi K1). Hasil: data/trans_batam/draf/cocok.json.
# Pemakaian (dari akar repo): python -X utf8 tools/trans_batam/cocok_halte.py
import json, re, sys
from pathlib import Path
R = str(Path(__file__).resolve().parents[2]) + "/"
def norma(s):
    s = s.lower().replace("transferpoint", "tp").replace("tranferpoint", "tp").replace("transfer point", "tp")
    s = re.sub(r"^halte\s+", "", s)
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+(a|b|a b|a 2)$", "", s)
    s = s.replace("centre", "center")
    return ALIAS.get(s, s)
ALIAS = {"jodoh bus terminal": "tp terminal jodoh", "tp tg uncang": "tp tanjung uncang"}
osm = []
for f in json.load(open(R+"data/osm/lapisan/halte.geojson.json", encoding="utf-8"))["features"]:
    osm.append((f["properties"]["nama"], f["properties"]["osm"], f["geometry"]["coordinates"]))
for f in json.load(open(R+"data/trans_batam/lapisan-rute.geojson.json", encoding="utf-8"))["features"]:
    if f["properties"]["jenis"] == "halte" and f["properties"].get("status") != "draf": osm.append((f["properties"]["nama"], f["properties"]["osm"], f["geometry"]["coordinates"]))
idx = {}
for nama, oid, xy in osm:
    if not nama or nama == "Halte tanpa nama": continue
    alt = [nama] + re.findall(r"\(([^)]+)\)", nama)
    for a in alt:
        n = norma(re.sub(r"\([^)]*\)", "", a) if a == nama else a)
        if n: idx.setdefault(n, {})[oid] = (nama, xy)
halte = {h["id"]: h for h in json.load(open(R+"data/trans_batam/halte.json", encoding="utf-8"))["halte"]}
kel = {}
for h in halte.values(): kel.setdefault(h["kelompok"], []).append(h)
u = json.load(open(R+"data/trans_batam/urutan-rute.json", encoding="utf-8"))
hasil = {}
for k in u["koridor"]:
    for a in k["arah"]:
        baris = []
        for h in a["halte"]:
            if h.get("celah"): baris.append({"celah": True}); continue
            nama_calon = {h["nama"]} | {x for m in kel.get(h["kelompok"], []) for x in [m["nama"], *m.get("nama_di_sumber", [])]}
            cocok = {}
            for n in nama_calon:
                cocok.update(idx.get(norma(n), {}))
            baris.append({"nama": h["nama"], "kelompok": h["kelompok"], "osm": [{"osm": o, "nama": v[0], "xy": v[1]} for o, v in cocok.items()]})
        hasil[a["id"]] = baris
        n = sum(1 for b in baris if not b.get("celah"))
        c = sum(1 for b in baris if b.get("osm"))
        if k["id"] != "K1": print(f"{a['id']:34s} {c:2d}/{n:2d} cocok | awal: {baris[0].get('nama')} {'OK' if baris[0].get('osm') else '--'} | akhir: {baris[-1].get('nama')} {'OK' if baris[-1].get('osm') else '--'}")
json.dump(hasil, open(R + "data/trans_batam/draf/cocok.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
