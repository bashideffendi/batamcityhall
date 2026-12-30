"""Salinan kecil gambar beranda, supaya HP tidak mengunduh ukuran penuh. Ubin berwarna dibuat tools/grafis/ubin.py.

Pakai: python tools/grafis/kecil.py
Gambar tulisan 768 px, Peta Hari Ini 768 px (tampil 384 px di layar lebar). Hasil di
public/grafis/kecil/, dibaca lib/gambar-kecil.ts dan features/hari-ini/peta-dasar.ts.
Jalankan lagi bila gambar asalnya diganti.
"""
from pathlib import Path

from PIL import Image

GRAFIS = Path(__file__).resolve().parents[2] / "public" / "grafis"
SAMPUL = [f.stem for f in sorted(GRAFIS.glob("cerita-*.webp"))]
PETA = ["peta-hari-ini-dasar", "peta-hari-ini-garis"]

for nama, lebar, mutu in [(n, 768, 76) for n in SAMPUL] + [(n, 768, 80) for n in PETA]:
    im = Image.open(GRAFIS / f"{nama}.webp")
    kecil = im.resize((lebar, round(im.height * lebar / im.width)), Image.LANCZOS)
    tujuan = GRAFIS / "kecil" / f"{Path(nama).name}.webp"
    if im.mode == "RGBA" and nama.endswith("-garis"):
        # Garis tipis di atas latar tembus: 128 warna tanpa susut lebih kecil daripada WebP biasa (71 KB, bukan 161 KB).
        kecil = kecil.quantize(128, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        kecil.save(tujuan, lossless=True, quality=100, method=6)
    else:
        kecil.save(tujuan, quality=mutu, method=6)
    print(tujuan.name, kecil.size, f"{tujuan.stat().st_size / 1024:.0f} KB")
