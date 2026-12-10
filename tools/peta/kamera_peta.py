"""Kamera peta isometrik barelang-iso untuk alat di tools/peta: WGS84 -> piksel gambar peta versi tertentu.

Sama dengan inventaris.kamera() dan poi_wisata.py di barelang-iso: Camera + GroundModel, dikurangi asal_piksel_kamera
dari gcps.json versi peta. Paritasnya diuji terhadap poi_wisata.json (dibuat kamera asli di ruang piksel yang sama);
selisih di atas BATAS_PARITAS menghentikan skrip. barelang-iso hanya dibaca.
"""

from __future__ import annotations

import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np

AKAR = Path(__file__).resolve().parents[2]
BATAS_PARITAS = 0.75  # poi_wisata.json membulatkan x,y ke piksel dan lat,lng ke 6 desimal


@dataclass
class Kamera:
    versi: str
    ke_px: Callable[[object, object], tuple[np.ndarray, np.ndarray]]  # (lon, lat) -> (x, y) piksel gambar
    lebar: int
    tinggi: int
    asal: tuple[float, float]
    paritas: float | None
    folder: Path  # data/derived/fase5/ubin/<versi> di barelang-iso
    ukuran_ubin: int
    tumpang_ubin: int
    format_ubin: str


def versi_bawaan() -> str:
    return re.search(r'const VERSI = "([^"]+)"', (AKAR / "lib" / "peta-sampul.ts").read_text(encoding="utf-8")).group(1)


def baca_dzi(f: Path) -> tuple[int, int, int, int, str]:
    s = f.read_text(encoding="utf-8")
    ambil = lambda pola: re.search(pola, s).group(1)  # noqa: E731
    return (int(ambil(r'TileSize="(\d+)"')), int(ambil(r'Overlap="(\d+)"')), int(ambil(r'Width="(\d+)"')),
            int(ambil(r'Height="(\d+)"')), ambil(r'Format="(\w+)"'))


def siapkan(iso: Path, versi: str) -> Kamera:
    sys.path.insert(0, str(iso))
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

    return Kamera(versi, ke_px, W, H, (px0, py0), paritas, ubin / versi, ts, ov, fmt)
