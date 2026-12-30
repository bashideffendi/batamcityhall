"""Laut anime untuk gambar diam yang dipotong dari ubin peta (sampul beranda, gambar kecil Tempat untuk Dilihat).

Peta interaktif menggambar laut yang sama di layar lewat components/site/lautAnime.ts. Aturan mengenali warna laut di
sini harus sama dengan yang di sana; petak airnya public/grafis/laut.
"""

from pathlib import Path

import numpy as np
from PIL import Image

PETAK = Path(__file__).resolve().parents[2] / "public" / "grafis" / "laut"
LEPAS, PANTAI = np.array([39, 89, 100.0]), np.array([60, 122, 128.0])


def pisahkan(im: Image.Image) -> tuple[np.ndarray, np.ndarray]:
    """Warna daratan tanpa campuran laut di tepinya, dan bagian laut 0..1 per piksel."""
    a = np.asarray(im.convert("RGB")).astype(float)
    q = PANTAI - LEPAS
    laut = LEPAS + np.clip(((a - LEPAS) @ q) / (q @ q), 0, 1)[..., None] * q
    air = np.clip(1 - (np.linalg.norm(a - laut, axis=2) - 10) / 26, 0, 1)[..., None]
    return np.clip((a - laut * air) / np.maximum(1 - air, 0.05), 0, 255), air


def ganti(im: Image.Image, jarak: str) -> Image.Image:
    """Ganti laut ubin dengan petak air "dekat", "sedang", atau "jauh"."""
    darat, air = pisahkan(im)
    p = np.asarray(Image.open(PETAK / f"{jarak}.webp").convert("RGB")).astype(float)
    h, w = air.shape[:2]
    p = p[np.arange(h) % len(p)][:, np.arange(w) % p.shape[1]]
    return Image.fromarray((darat * (1 - air) + p * air).round().astype(np.uint8))
