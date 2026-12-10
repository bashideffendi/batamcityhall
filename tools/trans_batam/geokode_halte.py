# Langkah 2 draf rute Trans Batam: cari letak halte yang tidak ada di OSM lewat Nominatim, dibatasi ke Pulau Batam.
# Hasil di-cache di data/trans_batam/draf/geokode.json (ditarik 11 Des 2026). Ini letak nama tempat, bukan letak halte:
# hanya dipakai sebagai titik perkiraan yang ditandai di draf dan wajib dicek pemilik.
# Pemakaian (dari akar repo): python -X utf8 tools/trans_batam/geokode_halte.py
import json, os, time, urllib.parse, urllib.request
from pathlib import Path
D = str(Path(__file__).resolve().parents[2]) + "/data/trans_batam/draf/"
cocok = json.load(open(D + "cocok.json", encoding="utf-8"))
cache = json.load(open(D + "geokode.json", encoding="utf-8")) if os.path.exists(D + "geokode.json") else {}
nama = []
for pola, baris in cocok.items():
    if pola.startswith("K1_") or "moovit" in pola: continue
    for b in baris:
        if not b.get("celah") and not b["osm"] and b["nama"] not in nama: nama.append(b["nama"])
print(len(nama), "nama dicari,", sum(1 for n in nama if n in cache), "sudah di cache")
for n in nama:
    if n in cache: continue
    q = n.replace("Transferpoint ", "").replace("TP ", "")
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
        {"q": q + ", Batam", "format": "jsonv2", "limit": 3, "viewbox": "103.85,1.25,104.20,0.95", "bounded": 1})
    try:
        r = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "batamcityhall-data-check/1.0"}), timeout=30))
    except Exception as e:
        r = []; print("galat", n, e)
    cache[n] = [{"osm": f"{x['osm_type']}/{x['osm_id']}", "jenis": f"{x['category']}/{x['type']}", "xy": [float(x["lon"]), float(x["lat"])], "nama": x["display_name"][:120]} for x in r]
    json.dump(cache, open(D + "geokode.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    time.sleep(1.2)
ada = sum(1 for n in nama if cache.get(n))
print(f"ketemu {ada}/{len(nama)}")
