"""Data Tempat untuk Dilihat di Jelajahi Peta: posisi dari OpenStreetMap lewat kamera peta isometrik barelang-iso.

Tidak ada koordinat yang diketik. Masukan (tools/peta/tempat-pilihan.masukan.json) hanya berisi teks dan rujukan objek
OSM; skrip ini mengambil geometrinya dari snapshot OSM barelang-iso (data/derived/fase6/osm_bernama.json) dan
memproyeksikannya dengan kamera yang sama dengan inventaris.kamera() dan poi_wisata.py di barelang-iso
(Camera + GroundModel + asal_piksel_kamera dari gcps.json versi peta). barelang-iso hanya dibaca.

Pakai Python barelang-iso (numpy, shapely, Pillow sudah ada):
  "<barelang-iso>/.venv/Scripts/python.exe" -I tools/peta/tempat_pilihan.py "<barelang-iso>" [versi]
Versi bawaan = VERSI di lib/peta-sampul.ts.

Keluaran:
  data/peta/tempat-pilihan.json                 posisi, kotak, dan bentuk dalam piksel gambar peta + teks
  public/grafis/tempat-pilihan/<id>.webp        gambar kecil kartu: potongan peta isometrik itu sendiri (248 x 160)
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

AKAR = Path(__file__).resolve().parents[2]
MASUKAN = AKAR / "tools" / "peta" / "tempat-pilihan.masukan.json"
KELUAR = AKAR / "data" / "peta" / "tempat-pilihan.json"
GAMBAR = AKAR / "public" / "grafis" / "tempat-pilihan"
LEBAR_KECIL, TINGGI_KECIL = 248, 160   # dua kali ukuran tampil 124 x 80
BATAS_PARITAS = 0.75                   # poi_wisata.json membulatkan x,y ke piksel dan lat,lng ke 6 desimal


def tulis_atomik(path: Path, isi: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(isi)
    os.replace(tmp, path)


def baca_dzi(f: Path) -> tuple[int, int, int, int, str]:
    s = f.read_text(encoding="utf-8")
    ambil = lambda pola: re.search(pola, s).group(1)  # noqa: E731
    return (int(ambil(r'TileSize="(\d+)"')), int(ambil(r'Overlap="(\d+)"')), int(ambil(r'Width="(\d+)"')),
            int(ambil(r'Height="(\d+)"')), ambil(r'Format="(\w+)"'))


def main() -> None:
    iso = Path(sys.argv[1]).resolve()
    versi = sys.argv[2] if len(sys.argv) > 2 else re.search(
        r'const VERSI = "([^"]+)"', (AKAR / "lib" / "peta-sampul.ts").read_text(encoding="utf-8")).group(1)
    sys.path.insert(0, str(iso))
    from shapely.geometry import LineString, MultiPolygon, shape

    from pipeline.geo.ground import GroundModel
    from pipeline.geo.projection import Camera

    ubin = iso / "data" / "derived" / "fase5" / "ubin"
    cam = Camera.from_json(iso / "config" / "camera.json")
    g = json.loads((ubin / versi / "gcps.json").read_text(encoding="utf-8"))
    b = g["bingkai"]
    ground = GroundModel(cam, [b["selatan"] - 0.05, b["barat"] - 0.05, b["utara"] + 0.05, b["timur"] + 0.05], n=15)
    px0, py0 = g["asal_piksel_kamera"]

    def ke_px(lon, lat):
        lon, lat = np.asarray(lon, float), np.asarray(lat, float)
        e, n, _ = cam.geo_to_enu(lat, lon, 0.0)
        px, py, _ = cam.enu_to_px(e, n, ground.u(e, n))
        return px - px0, py - py0

    ts, ov, W, H, fmt = baca_dzi(ubin / versi / "barelang.dzi")
    assert [W, H] == [g["lebar"], g["tinggi"]], "ukuran DZI tidak sama dengan gcps.json"

    # Paritas dengan kamera() asli: poi_wisata.json dibuat inventaris.kamera() di ruang piksel yang sama.
    paritas = None
    f_poi = ubin / "poi_wisata.json"
    if f_poi.exists():
        poi = json.loads(f_poi.read_text(encoding="utf-8"))
        if poi.get("ukuran_gambar") == [W, H]:
            p = poi["poi"]
            xs, ys = ke_px([q[8] for q in p], [q[7] for q in p])
            paritas = float(np.hypot(xs - np.array([q[0] for q in p]), ys - np.array([q[1] for q in p])).max())
            print(f"paritas terhadap poi_wisata.json ({len(p)} titik): maks {paritas:.3f} px")
            if paritas > BATAS_PARITAS:
                sys.exit(f"paritas {paritas:.3f} px melebihi {BATAS_PARITAS} px: kamera berbeda, berhenti")
    if paritas is None:
        print("peringatan: poi_wisata.json tidak ada atau ukurannya lain, paritas tidak diuji")

    osm = json.loads((iso / "data" / "derived" / "fase6" / "osm_bernama.json").read_text(encoding="utf-8"))
    per = {f"{o['tipe']}/{o['id']}": o for o in osm["objek"]}
    masukan = json.loads(MASUKAN.read_text(encoding="utf-8"))
    kelompok = json.loads((AKAR / "tools" / "grafis" / "ikon.json").read_text(encoding="utf-8"))["kelompok_peta"]

    maks_lv = math.ceil(math.log2(max(W, H)))
    folder_ubin = ubin / versi / "barelang_files"

    def potong(cx: float, cy: float, lv: int) -> Image.Image:
        """Potongan LEBAR_KECIL x TINGGI_KECIL berpusat di (cx, cy) piksel gambar penuh, dari ubin level lv."""
        s = 2.0 ** (lv - maks_lv)
        lw, lh = math.ceil(W * s), math.ceil(H * s)
        x0 = min(max(0, round(cx * s - LEBAR_KECIL / 2)), lw - LEBAR_KECIL)
        y0 = min(max(0, round(cy * s - TINGGI_KECIL / 2)), lh - TINGGI_KECIL)
        hasil = Image.new("RGB", (LEBAR_KECIL, TINGGI_KECIL))
        for c in range(x0 // ts, (x0 + LEBAR_KECIL - 1) // ts + 1):
            for r in range(y0 // ts, (y0 + TINGGI_KECIL - 1) // ts + 1):
                f = folder_ubin / str(lv) / f"{c}_{r}.{fmt}"
                with Image.open(f) as t:
                    hasil.paste(t.convert("RGB"), (c * ts - (ov if c else 0) - x0, r * ts - (ov if r else 0) - y0))
        return hasil

    keluar = []
    for t in masukan["tempat"]:
        o = per.get(t["osm"])
        if o is None:
            sys.exit(f"{t['id']}: objek {t['osm']} tidak ada di snapshot OSM. Jangan ditebak; tanyakan pemilik.")
        if t["kelompok"] not in kelompok:
            sys.exit(f"{t['id']}: kelompok {t['kelompok']} tidak ada di tools/grafis/ikon.json")
        gm = shape(o["geom"])
        if isinstance(gm, MultiPolygon):
            gm = max(gm.geoms, key=lambda q: q.area)
        c = gm.interpolate(0.5, normalized=True) if isinstance(gm, LineString) else gm.representative_point()
        x, y = ke_px([c.x], [c.y])
        titik = [round(float(x[0])), round(float(y[0]))]
        bentuk = []
        if gm.geom_type in ("Polygon", "LineString"):
            xy = np.asarray(gm.exterior.coords if gm.geom_type == "Polygon" else gm.coords)
            bx, by = ke_px(xy[:, 0], xy[:, 1])
            bentuk = [[round(float(a)), round(float(b_))] for a, b_ in zip(bx, by)]
        xs = [q[0] for q in bentuk] or [titik[0]]
        ys = [q[1] for q in bentuk] or [titik[1]]
        kotak = [min(xs), min(ys), max(xs), max(ys)]
        if not (0 <= titik[0] < W and 0 <= titik[1] < H):
            sys.exit(f"{t['id']}: titik {titik} di luar gambar peta {W} x {H}")
        # Gambar kecil: skala 1/8 (±500 m selebar kartu); objek yang lebih lebar dari kartu memakai 1/16.
        lv = maks_lv - 3
        if (kotak[2] - kotak[0]) / 8 > LEBAR_KECIL * 0.9 or (kotak[3] - kotak[1]) / 8 > TINGGI_KECIL * 0.9:
            lv = maks_lv - 4
        buf = GAMBAR / f"{t['id']}.webp"
        GAMBAR.mkdir(parents=True, exist_ok=True)
        tmp = buf.with_suffix(".tmp.webp")
        potong((kotak[0] + kotak[2]) / 2, (kotak[1] + kotak[3]) / 2, lv).save(tmp, "WEBP", quality=82, method=6)
        os.replace(tmp, buf)
        keluar.append({
            "id": t["id"], "nama": t["nama"], "jenis": t["jenis"], "kelompok": t["kelompok"],
            "warna": kelompok[t["kelompok"]]["warna"], "ringkasan": t["ringkasan"], "sumber": t["sumber"],
            "osm": t["osm"], "nama_titik": o["tags"].get("name"), "inventaris": t.get("inventaris"),
            "lat": round(c.y, 6), "lng": round(c.x, 6), "px": titik, "kotak": kotak, "bentuk": bentuk,
            "gambar": f"/grafis/tempat-pilihan/{t['id']}.webp",
        })
        print(f"{t['id']:20s} {t['osm']:22s} px {titik} kotak {kotak} bentuk {len(bentuk)} titik, "
              f"gambar level {lv} {buf.stat().st_size // 1024} KB")

    data = {
        "catatan": "Dibuat tools/peta/tempat_pilihan.py dari tools/peta/tempat-pilihan.masukan.json. Jangan diubah tangan.",
        "versi_peta": versi,
        "ukuran_gambar": [W, H],
        "asal_piksel_kamera": [px0, py0],
        "snapshot_osm": osm.get("sumber"),
        "paritas_px": None if paritas is None else round(paritas, 3),
        "tempat": keluar,
    }
    tulis_atomik(KELUAR, (json.dumps(data, ensure_ascii=False, indent=1) + "\n").encode("utf-8"))
    print(f"{len(keluar)} tempat -> {KELUAR.relative_to(AKAR)}")


if __name__ == "__main__":
    main()
