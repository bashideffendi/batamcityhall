# Merapikan garis Koridor 1 (29 Des 2026, pemilik: "ga rapi, ngapain masuk masuk").
# Ruas di relasi OSM terpotong-potong: bundaran masuk sebagai lingkaran utuh, ada cabang yang tidak dilewati. Di sini
# ruas relasi yang sama disusun jadi satu garis dari halte pertama ke halte terakhir menurut urutan halte relasi dan arah
# lalu lintas. Jalan di luar relasi dibuat mahal, jadi hanya dipakai untuk menyambung celah.
# Pemakaian (dari akar repo): python -X utf8 tools/trans_batam/rapikan_k1.py <jalan.json> data/osm/2026-12-11
# Hasil: draf/k1-rapi.json, dibaca scripts/lapisan-trans-batam.ts.
import json, sys
from pathlib import Path
import tarik_draf_jalan_besar as T

folder, hasil = Path(sys.argv[2]), {}
SEMULA = list(T.E)
way = {}
for id_, _, _, _, c in json.load(open(sys.argv[1])):
    for a, b in zip(c, c[1:]):
        way[a[0], b[0]] = way[b[0], a[0]] = id_
for rel, pola in ((15418654, "K1_pergi"), (15418810, "K1_balik")):
    el = json.load(open(folder / f"relasi-{rel}.json", encoding="utf-8"))["elements"]
    node = {e["id"]: e for e in el if e["type"] == "node"}
    m = next(e for e in el if e["type"] == "relation" and e["id"] == rel)["members"]
    milik = {x["ref"] for x in m if x["type"] == "way" and x["role"] == ""}
    T.E[:] = [(u, v, L, L if way.get((u, v)) in milik else 6 * L, h, k, n) for u, v, L, _, h, k, n in SEMULA]
    halte = [{"kelompok": "", "k": [{"xy": (node[x["ref"]]["lon"], node[x["ref"]]["lat"]), "sumber": "osm"}]}
             for x in m if x["type"] == "node" and x["role"].startswith(("platform", "stop"))]
    ruas = T.cari(halte, 6000, True)
    P = [T.simpul[T.E[ruas[0]][0]]] + [T.simpul[T.E[i][1]] for i in ruas]
    luar = sum(T.E[i][2] for i in ruas if way.get(T.E[i][:2]) not in milik)
    jauh = [round(min(T.jarak(T.xy(h["k"][0]["xy"]), T.xy(a), T.xy(b))[0] for a, b in zip(P, P[1:]))) for h in halte]
    print(f"{pola}: {len(halte)} halte, {sum(T.E[i][2] for i in ruas) / 1000:.1f} km, di luar relasi {luar:.0f} m, "
          f"halte terjauh dari garis {max(jauh)} m")
    hasil[pola] = [[round(c, 6) for c in p] for p in P]
json.dump(hasil, open(T.D / "k1-rapi.json", "w", encoding="utf-8", newline="\n"))
