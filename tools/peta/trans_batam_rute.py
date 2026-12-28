"""Garis rute dan halte Trans Batam di peta isometrik Jelajahi Peta, dalam piksel gambar peta.

Tidak ada koordinat yang diketik. Masukan: data/trans_batam/lapisan-rute.geojson.json (WGS84; Koridor 1 dari relasi
OSM, koridor lain draf dari tools/trans_batam/tarik_draf_jalan_besar.py) dan data/trans_batam/urutan-rute.json (nama dan warna
koridor). Proyeksi lewat kamera barelang-iso yang sama dengan Tempat untuk Dilihat (tools/peta/kamera_peta.py, diuji
paritas). barelang-iso hanya dibaca.

  "<barelang-iso>/.venv/Scripts/python.exe" -I tools/peta/trans_batam_rute.py "<barelang-iso>" [versi]

Keluaran data/peta/trans-batam-rute.json (dibaca components/site/lapisanTempat.ts):
  koridor  urutan tombol: id, nomor, rute, warna, draf
  garis    [koridor, jenis, kotak, titik datar x,y,...]; jenis 0 = OSM, 1 = draf pasti, 2 = draf belum pasti
           (digambar putus-putus); urutan gambar: draf dulu, Koridor 1 (OSM) paling atas
  garis_dibuang  jumlah potong yang lebih pendek dari satu piksel (tidak digambar)
  ruas     teks ruas draf "dari → ke" sejajar garis (kosong untuk garis OSM)
  halte    [koridor, x, y, nama, ujung, perkiraan]; ujung 0 = tidak, 1 = awal, 2 = akhir; satu baris per halte per
           koridor (arah pergi dan balik digabung bila namanya sama dan letaknya < 3 m)
Jalankan ulang setiap kali lapisan-rute.geojson.json berubah; tests/unit/trans-batam-rute.test.ts mencocokkan sidik
SHA-256 sumbernya.
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I tidak menambahkan folder skrip ke sys.path
from kamera_peta import AKAR, siapkan, versi_bawaan  # noqa: E402

SUMBER = AKAR / "data" / "trans_batam" / "lapisan-rute.geojson.json"
URUTAN = AKAR / "data" / "trans_batam" / "urutan-rute.json"
KELUAR = AKAR / "data" / "peta" / "trans-batam-rute.json"
JARAK_GABUNG_PX = 12  # ±3 m di peta penuh: halte arah pergi dan balik yang sama


def tulis_atomik(path: Path, isi: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(isi)
    os.replace(tmp, path)


def main() -> None:
    iso = Path(sys.argv[1]).resolve()
    k = siapkan(iso, sys.argv[2] if len(sys.argv) > 2 else versi_bawaan())
    W, H = k.lebar, k.tinggi

    mentah = SUMBER.read_bytes()
    gj = json.loads(mentah)
    urutan = json.loads(URUTAN.read_text(encoding="utf-8"))
    per_koridor = {c["id"]: c for c in urutan["koridor"]}
    rute = [f for f in gj["features"] if f["properties"]["jenis"] == "rute"]
    halte = [f for f in gj["features"] if f["properties"]["jenis"] == "halte"]

    dipakai = sorted({f["properties"]["koridor"] for f in rute}, key=lambda x: int(x[1:]))
    koridor = []
    for kid in dipakai:
        c = per_koridor.get(kid)
        if c is None:
            sys.exit(f"{kid} ada di lapisan-rute tetapi tidak ada di urutan-rute.json")
        warna = {f["properties"]["warna"] for f in rute if f["properties"]["koridor"] == kid}
        if warna != {c["warna"]}:
            sys.exit(f"{kid}: warna garis {sorted(warna)} tidak sama dengan urutan-rute.json {c['warna']}")
        draf = any(f["properties"]["status"] == "draf" for f in rute if f["properties"]["koridor"] == kid)
        if draf != bool(c["draf"]):
            sys.exit(f"{kid}: status draf garis ({draf}) tidak sama dengan urutan-rute.json ({c['draf']})")
        koridor.append({"id": kid, "nomor": c["nomor"], "rute": c["nama"], "warna": c["warna"], "draf": draf})

    def ke_piksel(koord: list[list[float]]) -> list[list[int]]:
        xy = np.asarray(koord, float)
        xs, ys = k.ke_px(xy[:, 0], xy[:, 1])
        hasil: list[list[int]] = []
        for x, y in zip(xs, ys):
            p = [round(float(x)), round(float(y))]
            if not (0 <= p[0] < W and 0 <= p[1] < H):
                sys.exit(f"titik {koord[0]} di luar gambar peta {W} x {H}")
            if not hasil or hasil[-1] != p:
                hasil.append(p)
        return hasil

    garis, ruas, dibuang = [], [], 0
    # Draf dulu, garis OSM terakhir supaya tergambar paling atas.
    for f in sorted(rute, key=lambda f: f["properties"]["status"] == "osm"):
        p = f["properties"]
        if f["geometry"]["type"] != "LineString":
            sys.exit(f"{p['pola']} bagian {p['bagian']}: geometri {f['geometry']['type']}, bukan LineString")
        titik = ke_piksel(f["geometry"]["coordinates"])
        if len(titik) < 2:  # potong yang lebih pendek dari satu piksel peta
            dibuang += 1
            continue
        jenis = 0 if p["status"] == "osm" else (1 if p.get("pasti") else 2)
        xs, ys = [q[0] for q in titik], [q[1] for q in titik]
        garis.append([p["koridor"], jenis, [min(xs), min(ys), max(xs), max(ys)], [v for q in titik for v in q]])
        ruas.append(f"{p['dari']} → {p['ke']}" if p.get("dari") and p.get("ke") else "")

    hasil_halte: list[list] = []
    for f in sorted(halte, key=lambda f: (int(f["properties"]["koridor"][1:]), f["properties"]["pola"],
                                          f["properties"]["urut"])):
        p = f["properties"]
        if p["koridor"] not in per_koridor or p["koridor"] not in dipakai:
            continue
        (x, y), = ke_piksel([f["geometry"]["coordinates"]])
        ujung = {"awal": 1, "akhir": 2}.get(p.get("ujung"), 0)
        perkiraan = 1 if p.get("sumber") == "perkiraan" else 0
        sama = next((h for h in hasil_halte if h[0] == p["koridor"] and h[3] == p["nama"]
                     and abs(h[1] - x) <= JARAK_GABUNG_PX and abs(h[2] - y) <= JARAK_GABUNG_PX), None)
        if sama:
            sama[4] = sama[4] or ujung
            continue
        hasil_halte.append([p["koridor"], x, y, p["nama"], ujung, perkiraan])

    data = {
        "catatan": "Dibuat tools/peta/trans_batam_rute.py dari data/trans_batam/lapisan-rute.geojson.json dan "
                   "urutan-rute.json. Jangan diubah tangan; jalankan ulang bila sumbernya berubah.",
        "versi_peta": k.versi,
        "ukuran_gambar": [W, H],
        "paritas_px": None if k.paritas is None else round(k.paritas, 3),
        "sumber_sha256": hashlib.sha256(mentah).hexdigest(),
        "ditarik": gj.get("ditarik"),
        "draf_ditarik": (gj.get("draf") or {}).get("ditarik"),
        "koridor": koridor,
        "garis": garis,
        "garis_dibuang": dibuang,
        "ruas": ruas,
        "halte": hasil_halte,
    }
    tulis_atomik(KELUAR, (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))
    print(f"{len(koridor)} koridor, {len(garis)} garis ({sum(len(g[3]) // 2 for g in garis)} titik), "
          f"{len(hasil_halte)} halte -> {KELUAR.relative_to(AKAR)} {KELUAR.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
