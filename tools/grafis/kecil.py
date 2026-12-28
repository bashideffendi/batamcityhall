"""Salinan kecil gambar beranda, supaya HP tidak mengunduh ukuran penuh untuk ikon selebar 84 px.

Pakai: python tools/grafis/kecil.py
Ikon Jelajahi Batam 256 px, gambar tulisan utama 768 px. Hasil di public/grafis/kecil/, dibaca app/page.tsx.
Jalankan lagi bila gambar asalnya diganti.
"""
from pathlib import Path

from PIL import Image

GRAFIS = Path(__file__).resolve().parents[2] / "public" / "grafis"
IKON = ["sub-radar", "jelajahi-gelombang", "bagian/cctv", "loket-transportasi", "loket-makan", "bagian/agenda", "loket-informasi"]
SAMPUL = ["cerita-nongsa"]

for nama, lebar, mutu in [(n, 256, 82) for n in IKON] + [(n, 768, 76) for n in SAMPUL]:
    im = Image.open(GRAFIS / f"{nama}.webp")
    kecil = im.resize((lebar, round(im.height * lebar / im.width)), Image.LANCZOS)
    tujuan = GRAFIS / "kecil" / f"{Path(nama).name}.webp"
    kecil.save(tujuan, quality=mutu, method=6)
    print(tujuan.name, kecil.size, f"{tujuan.stat().st_size / 1024:.0f} KB")
