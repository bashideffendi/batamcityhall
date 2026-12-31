"""Salinan kecil gambar beranda, supaya HP tidak mengunduh ukuran penuh. Ubin berwarna dibuat tools/grafis/ubin.py.

Pakai: python tools/grafis/kecil.py
Gambar tulisan 768 px dan 384 px (kartu Baca Juga dan daftar bergambar kecil), Peta Hari Ini 1152 px (tampil sekitar 600 px di beranda), infografik 540 px. Hasil di
public/grafis/kecil/, public/grafis/mini/, dan public/grafis/infografik/kecil/, dibaca lib/gambar-kecil.ts dan features/hari-ini/peta-dasar.ts.
Jalankan lagi bila gambar asalnya diganti.
"""
from pathlib import Path

from PIL import Image

GRAFIS = Path(__file__).resolve().parents[2] / "public" / "grafis"
SAMPUL = [f.stem for f in sorted(GRAFIS.glob("cerita-*.webp"))]
PETA = ["peta-hari-ini-dasar", "peta-hari-ini-garis"]

for nama, lebar, mutu in [(n, 768, 76) for n in SAMPUL] + [(n, 1152, 80) for n in PETA]:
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

# Salinan mini: semua gambar tulisan, sampul komik, dan dua ilustrasi budaya yang mewakili halamannya.
(GRAFIS / "mini").mkdir(exist_ok=True)
for f in (
    [GRAFIS / f"{n}.webp" for n in SAMPUL]
    + sorted((GRAFIS / "sampul-komik").glob("*.webp"))
    + [GRAFIS / "budaya" / f"{n}.webp" for n in ("zapin", "rumah-limas-potong")]
):
    im = Image.open(f).convert("RGB")
    tujuan = GRAFIS / "mini" / f.name
    im.resize((384, round(im.height * 384 / im.width)), Image.LANCZOS).save(tujuan, quality=74, method=6)
print("mini:", len(list((GRAFIS / "mini").glob("*.webp"))), "gambar")

# Infografik utuh untuk deretan di beranda, halaman Infografik, dan menu.
(GRAFIS / "infografik" / "kecil").mkdir(exist_ok=True)
for f in sorted((GRAFIS / "infografik").glob("*.webp")):
    if f.stem.endswith("-sampul"):
        continue
    im = Image.open(f).convert("RGB")
    tujuan = f.parent / "kecil" / f.name
    im.resize((540, round(im.height * 540 / im.width)), Image.LANCZOS).save(tujuan, quality=70, method=6)
    print(tujuan.name, f"{tujuan.stat().st_size / 1024:.0f} KB")
