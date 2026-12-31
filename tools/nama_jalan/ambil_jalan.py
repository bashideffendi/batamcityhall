#!/usr/bin/env python3
"""Ambil garis jalan bernama tokoh dari OpenStreetMap (ODbL) lewat Overpass, lalu tulis data/tokoh/jalan.json.

Dipakai peta di /cerita/nama-jalan. Hanya ruas yang namanya cocok dengan daftar OSM di bawah; tidak ada garis yang
digambar tangan. Jalan yang tidak ada di OSM tidak masuk peta dan tetap ada di tabel Daftar Nama Tempat.

Pakai: python -I tools/nama_jalan/ambil_jalan.py [berkas_overpass.json]
       Tanpa berkas, data diambil dari overpass-api.de.
"""
import json
import math
import os
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KELUARAN = os.path.join(ROOT, "data", "tokoh", "jalan.json")
KOTAK = "0.55,103.85,1.25,104.35"
TOLERANSI = 0.00003  # sekitar 3 m

# id penamaan.json: (nama di OSM, warna tema terang, warna tema gelap). Jalan yang berdekatan warnanya berjauhan.
JALAN = {
    "p02": (["Jalan Hang Nadim"], "#986900", "#cfa508"),
    "p08": (["Jalan Raja Isa"], "#645200", "#a08d00"),
    "p11": (["Jalan Engku Putri"], "#009dd3", "#82d7ff"),
    "p13": (["Jalan Engku Putri Utara"], "#667e00", "#9fb83c"),
    "p15": (["Jalan Raja Haji Fisabilillah"], "#bb3a6d", "#f57fa7"),
    "p18": (["Jalan Raja Ali Haji"], "#00a7b1", "#72dee4"),
    "p24": (["Jalan Sultan Abdurrahman"], "#e0218a", "#ff6fbe"),
    "p28": (["Jalan Engku Haji Tua"], "#5da34d", "#a8db9d"),
    "p29": (["Jalan Tengku Sulung"], "#006083", "#009ec6"),
    "p30": (["Jalan Laksamana Bintan"], "#d7686b", "#ffb0b0"),
    "p31": (["Jalan Hang Tuah"], "#8254c4", "#ba93fb"),
    "p32": (["Jalan Hang Jebat"], "#5a8ee4", "#a4ccff"),
    "p33": (["Jalan Hang Kesturi"], "#d17236", "#ffb88f"),
    "p35": (["Jalan Hang Lekiu"], "#c13e2e", "#fb8371"),
    "p36": (["Jalan Dang Merdu"], "#006762", "#00a69f"),
    "p38": (["Jalan Batin Limat"], "#8b2b42", "#d26479"),
    "p40": (["Jalan Ibnu Sutowo"], "#474698", "#7d80df"),
    "pt05": (["Jalan Brigjen Katamso"], "#959609", "#ced183"),
    "pt06": (["Jalan Letjen Suprapto", "Jalan Soeprapto"], "#395f00", "#6f9c37"),
    "pt07": (["Jalan S. Parman", "Jalan S.Parman"], "#8b320b", "#d26b46"),
    "pt08": (["Jalan Jenderal Ahmad Yani", "Jalan Jendral Ahmad Yani"], "#0088a8", "#00c3df"),
    "pt09": (["Jalan Jenderal Sudirman", "Jalan Jendral Sudirman", "Jalan Jend.Sudirman"], "#00aa82", "#83e0c1"),
    "pt10": (["Jalan Gajah Mada"], "#4c66d3", "#86a4ff"),
    "pt11": (["Jalan Imam Bonjol"], "#7f2f69", "#c367a7"),
    "pt12": (["Jalan Teuku Umar"], "#005496", "#3f90dd"),
    "pt13": (["Jalan Raden Patah"], "#7e4100", "#c17a00"),
    "pt14": (["Jalan Yos Sudarso"], "#008b35", "#5ac576"),
    "pt15": (["Jalan Pangeran Diponegoro"], "#b55100", "#ee9138"),
    "pt16": (["Jalan R.A. Kartini", "Jalan Kartini"], "#0079c9", "#39b5ff"),
    "pt17": (["Jalan Doktor Cipto Mangunkusumo"], "#a644a0", "#df86d7"),
    "pt18": (["Jalan Kh.Ahmad Dahlan", "Jalan Kyai Haji Ahmad Dahlan"], "#006738", "#16a56e"),
    "pt19": (["Jalan R.E. Martadinata"], "#bb8300", "#edc47d"),
    "pt20": (["Jalan Sultan Hasanuddin"], "#008f75", "#00c9ae"),
    "pt21": (["Jalan Patimura"], "#683987", "#a672cb"),
}


def unduh():
    q = f'[out:json][timeout:80];way["highway"]["name"~"^Jalan "]({KOTAK});out geom tags;'
    r = urllib.request.Request(
        "https://overpass-api.de/api/interpreter",
        data=urllib.parse.urlencode({"data": q}).encode(),
        headers={"User-Agent": "peta-nama-jalan/1.0", "Accept": "*/*", "Content-Type": "application/x-www-form-urlencoded"},
    )
    return json.load(urllib.request.urlopen(r, timeout=100))


def di_bintan(garis):
    """Bintan ikut masuk kotak; nama jalannya sering sama."""
    x, y = garis[0]
    return x > 104.19 and y > 0.98


def sambung(ruas):
    """Gabungkan ruas yang ujungnya bertemu supaya garis menerus dan tidak bersambungan di layar."""
    ruas = [r[:] for r in ruas]
    berubah = True
    while berubah:
        berubah = False
        for i, a in enumerate(ruas):
            for j, b in enumerate(ruas):
                if i != j and a[-1] == b[0] and a[0] != a[-1]:
                    ruas[i] = a + b[1:]
                    del ruas[j]
                    berubah = True
                    break
            if berubah:
                break
    return ruas


def ringkas(g):
    """Douglas-Peucker."""
    if len(g) < 3:
        return g
    (x1, y1), (x2, y2) = g[0], g[-1]
    p = math.hypot(x2 - x1, y2 - y1)
    jauh, di = 0, 0
    for i in range(1, len(g) - 1):
        x, y = g[i]
        d = abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / p if p else math.hypot(x - x1, y - y1)
        if d > jauh:
            jauh, di = d, i
    if jauh <= TOLERANSI:
        return [g[0], g[-1]]
    return ringkas(g[: di + 1])[:-1] + ringkas(g[di:])


def panjang(g):
    return sum(math.hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(g, g[1:]))


def tengah(g):
    sisa = panjang(g) / 2
    for a, b in zip(g, g[1:]):
        d = math.hypot(a[0] - b[0], a[1] - b[1])
        if d >= sisa and d:
            return [round(a[0] + (b[0] - a[0]) * sisa / d, 5), round(a[1] + (b[1] - a[1]) * sisa / d, 5)]
        sisa -= d
    return g[-1]


def main():
    doc = json.load(open(sys.argv[1], encoding="utf-8")) if len(sys.argv) > 1 else unduh()
    per_nama = {}
    for e in doc["elements"]:
        g = [[round(p["lon"], 5), round(p["lat"], 5)] for p in e["geometry"]]
        if not di_bintan(g):
            per_nama.setdefault(e["tags"]["name"], []).append(g)
    keluar = []
    for ident, (nama, terang, gelap) in JALAN.items():
        ruas = [g for n in nama for g in per_nama.get(n, [])]
        if not ruas:
            print("tidak ada di OSM:", ident, nama)
            continue
        garis = sorted((ringkas(g) for g in sambung(ruas)), key=panjang, reverse=True)
        keluar.append({"id": ident, "terang": terang, "gelap": gelap, "tengah": tengah(garis[0]), "garis": garis})
        print(ident, nama[0], len(ruas), "ruas,", round(sum(map(panjang, garis)) * 111.3, 1), "km")
    ditarik = doc.get("osm3s", {}).get("timestamp_osm_base", "")[:10]
    baris = ",\n".join("  " + json.dumps(j, ensure_ascii=False, separators=(",", ":")) for j in keluar)
    with open(KELUARAN, "w", encoding="utf-8", newline="\n") as f:
        f.write('{\n "sumber": "OpenStreetMap, ODbL",\n "ditarik": "' + ditarik + '",\n "jalan": [\n' + baris + "\n ]\n}\n")
    print(len(keluar), "jalan,", os.path.getsize(KELUARAN) // 1024, "KB")


if __name__ == "__main__":
    main()
