"""Peta dan bentuk pulau untuk gambar di halaman Sejarah Batam, dari ubin peta situs sendiri (OpenStreetMap).

Masukan (folder pertama): gambar air, putih = laut, berproyeksi Mercator, dari dasar.mjs di folder Konten Barelang/peta:
  dasar.mjs singgah  2800 1740 103.74  1.40   3100 10
  dasar.mjs barelang 2560 3180 103.93  1.105  6600 14
  dasar.mjs dekat    2760 2200 104.012 1.006 30000 15
serta barelang-jalan.json, garis Jalan Trans Barelang dari ubin yang sama (j = potongan jembatan).
Keluaran: public/grafis/sejarah/*.svg. Tidak ada letak yang ditebak; sungai sempit dan waduk ditutup supaya pulaunya utuh.

  python -X utf8 tools/peta/peta_sejarah.py <folder masukan>
"""
import json
import math
import sys

import cv2
import numpy as np

MASUK, KELUAR = sys.argv[1], "public/grafis/sejarah"
KRIM, KUNING, MERAH, HITAM = "#FFF6E0", "#FFD12E", "#F2684A", "#111"
SAMBUNG = 'stroke-linejoin="round" stroke-linecap="round"'


def merc(lat):
    return math.degrees(math.asinh(math.tan(math.radians(lat))))


class Peta:
    def __init__(self, nama, lon0, lat0, ppd, jendela, lebar, luas, teliti, tutup):
        kiri, kanan, bawah, self.atas = jendela
        self.kiri, self.skala = kiri, lebar / (kanan - kiri)
        air = cv2.imread(f"{MASUK}/{nama}.png", cv2.IMREAD_GRAYSCALE)
        x1, x2 = round((kiri - lon0) * ppd), round((kanan - lon0) * ppd)
        y1, y2 = round((merc(lat0) - merc(self.atas)) * ppd), round((merc(lat0) - merc(bawah)) * ppd)
        assert x1 >= 0 and y1 >= 0 and x2 <= air.shape[1] and y2 <= air.shape[0], (nama, x1, y1, x2, y2, air.shape)
        darat = (air[y1:y2, x1:x2] < 128).astype(np.uint8) * 255
        darat = cv2.morphologyEx(darat, cv2.MORPH_CLOSE, np.ones((tutup, tutup), np.uint8))
        k = self.k = lebar / (x2 - x1)
        self.lebar, self.tinggi, self.pulau = lebar, round((y2 - y1) * k), []
        # Bingkai dilebihkan supaya garis tepi potongan peta jatuh di luar gambar.
        darat = cv2.copyMakeBorder(darat, 12, 12, 12, 12, cv2.BORDER_REPLICATE)
        garis, _ = cv2.findContours(darat, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        for g in sorted(garis, key=cv2.contourArea, reverse=True):
            if cv2.contourArea(g) * k * k < luas:
                continue
            t = (cv2.approxPolyDP(g, teliti / k, True).reshape(-1, 2) - 12) * k
            if len(t) > 3:
                self.pulau.append(t)

    def titik(self, lon, lat):
        return (lon - self.kiri) * self.skala, (merc(self.atas) - merc(lat)) * self.skala

    def di(self, lon, lat):
        """Pulau yang memuat titik ini."""
        for i, p in enumerate(self.pulau):
            if cv2.pointPolygonTest(p.astype(np.float32).reshape(-1, 1, 2), self.titik(lon, lat), False) >= 0:
                return i
        raise ValueError(f"tidak ada pulau di {lon}, {lat}")


def angka(v):
    return f"{v:.1f}".removesuffix(".0")


def jalur(p, tutup=True):
    return "M" + "L".join(f"{angka(x)} {angka(y)}" for x, y in p) + ("Z" if tutup else "")


def tulis(nama, lebar, tinggi, isi):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lebar} {tinggi}" width="{lebar}" height="{tinggi}">{isi}</svg>\n'
    with open(f"{KELUAR}/{nama}.svg", "w", encoding="utf-8", newline="\n") as f:
        f.write(svg)
    print(nama, lebar, tinggi, len(svg), "huruf")


def persen(p, lon, lat):
    x, y = p.titik(lon, lat)
    return f"{x / p.lebar * 100:.1f}% {y / p.tinggi * 100:.1f}%"


# 1. Nongsa di antara Singapura dan Bintan. Warnanya memudar karena batas "rantau sekitarnya" tidak dijelaskan.
p = Peta("singgah", 103.74, 1.40, 3100, (103.78, 104.46, 0.93, 1.335), 640, 6, 0.7, 5)
nongsa = (104.0858, 1.1952)
nx, ny = p.titik(*nongsa)
batam = p.pulau[p.di(104.05, 1.09)]
tulis(
    "nongsa", p.lebar, p.tinggi,
    f'<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="{angka(nx)}" cy="{angka(ny)}" r="78"><stop offset=".3" stop-color="{MERAH}"/>'
    f'<stop offset="1" stop-color="{MERAH}" stop-opacity="0"/></radialGradient></defs>'
    f'<g fill="{KRIM}" stroke="{HITAM}" stroke-width="2" {SAMBUNG}><path d="{"".join(jalur(q) for q in p.pulau if q is not batam)}"/>'
    f'<path d="{jalur(batam)}"/><path d="{jalur(batam)}" fill="url(#g)"/></g>',
)
print("  nongsa di", persen(p, *nongsa), "| batam", persen(p, 104.03, 1.08), "| singapura", persen(p, 103.86, 1.33), "| bintan", persen(p, 104.4, 1.1))

# 3. Pulau Batam tiga kali: 1969 kosong, 1971 diarsir tanpa batas, 1973 penuh.
b = batam - batam.min(axis=0)
s = 200 / b[:, 0].max()
b = b * s + 5
bl, bt = 210, round(b[:, 1].max() + 5)
garis = f'stroke="{HITAM}" stroke-width="3" {SAMBUNG}'
tulis("batam-1969", bl, bt, f'<path d="{jalur(b)}" fill="{KRIM}" {garis}/>')
tulis(
    "batam-1971", bl, bt,
    f'<defs><pattern id="a" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V11" stroke="{MERAH}" stroke-width="9"/></pattern>'
    f'<radialGradient id="p" cx=".5" cy=".42" r=".5"><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    f'<mask id="m"><rect width="{bl}" height="{bt}" fill="url(#p)"/></mask></defs>'
    f'<path d="{jalur(b)}" fill="{KRIM}" {garis}/><g mask="url(#m)"><path d="{jalur(b)}" fill="url(#a)"/></g>',
)
tulis("batam-1973", bl, bt, f'<path d="{jalur(b)}" fill="{MERAH}" {garis}/>')

# 7. Tujuh pulau dan enam jembatan: seluruh jalan, lalu dari dekat di empat jembatan pertama.
jalan = [x for x in json.load(open(f"{MASUK}/barelang-jalan.json", encoding="utf-8")) if x["n"] in ("Jalan Trans Barelang", "Tuanku Tambusai")]
PULAU = {
    "Batam": (104.035, 0.995), "Tonton": (104.0462, 0.9775), "Nipah": (104.053, 0.973), "Setokok": (104.066, 0.957),
    "Rempang": (104.12, 0.90), "Galang": (104.19, 0.765), "Galang Baru": (104.22, 0.70),
}
JEMBATAN = [(104.0416, 0.9815), (104.0492, 0.9765), (104.0555, 0.9676), (104.0782, 0.9465), (104.1759, 0.7830), (104.2119, 0.7192)]
for nama, asal, jendela, lebar, luas, teliti, tutup, tebal, pakai in (
    ("barelang", ("barelang", 103.93, 1.105, 6600), (103.948, 104.292, 0.650, 1.100), 320, 3, 0.5, 1, 1.6, PULAU),
    ("barelang-dekat", ("dekat", 104.012, 1.006, 30000), (104.0185, 104.1010, 0.9375, 1.0005), 320, 8, 0.7, 7, 2.2, {**{n: PULAU[n] for n in ("Batam", "Tonton", "Nipah", "Setokok")}, "Rempang": (104.0865, 0.9435)}),
):
    p = Peta(*asal, jendela, lebar, luas, teliti, tutup)
    tujuh = {n: p.di(*t) for n, t in pakai.items()}
    assert len(set(tujuh.values())) == len(tujuh), tujuh
    lain = "".join(jalur(q) for i, q in enumerate(p.pulau) if i not in tujuh.values())
    utama = "".join(jalur(p.pulau[i]) for i in tujuh.values())
    ruas = lambda j: "".join(jalur([p.titik(*c) for c in x["c"]], False) for x in jalan if x["j"] == j)
    pulau = f'<g stroke="{HITAM}" stroke-width="{tebal}" {SAMBUNG}><path d="{lain}" fill="{KRIM}"/><path d="{utama}" fill="{KUNING}"/></g>'
    if nama == "barelang":
        tulis("barelang-sebelum", p.lebar, p.tinggi, pulau)
    tulis(
        nama, p.lebar, p.tinggi,
        pulau + f'<g fill="none" {SAMBUNG}><path d="{ruas(False) + ruas(True)}" stroke="{HITAM}" stroke-width="{tebal * 3.4:.1f}"/>'
        f'<path d="{ruas(False)}" stroke="#fff" stroke-width="{tebal * 1.6:.1f}"/><path d="{ruas(True)}" stroke="{MERAH}" stroke-width="{tebal * 2.2:.1f}"/></g>',
    )
    for n, t in pakai.items():
        print("  ", n, persen(p, *t))
    for i, t in enumerate(JEMBATAN):
        print("   jembatan", i + 1, persen(p, *t))
