"""Lembar gambar dari Codex menjadi satu berkas per gambar.

  python tools/grafis/potong-ikon.py ikon <folder>       ikon 3x3, ke public/grafis/komik/
  python tools/grafis/potong-ikon.py hidangan <folder>   makanan 2x2, ke public/grafis/hidangan/ dan panduan/

Nama tiap petak dari tools/grafis/codex/manifes-<jenis>.json (kolom "butir", kiri ke kanan, atas ke bawah). Latar putih
dibuang dari tepi, lalu disisakan pinggiran putih tipis seperti stiker supaya garis hitamnya tetap terbaca di latar gelap.
Ikon mendapat versi kecil 128 px di sini. Versi kecil makanan dibuat scripts/buat-varian-gambar.mjs.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

AKAR = Path(__file__).resolve().parents[2]
GRAFIS = AKAR / "public" / "grafis"
# Jumlah kolom lembar, folder hasil, sisi gambar, sisi versi kecil (0 = tidak dibuat).
JENIS = {"ikon": (3, "komik", 360, 128), "hidangan": (2, "hidangan", 720, 0)}


def bidang(petak: Image.Image) -> Image.Image:
    """Topeng gambar: semua yang bukan putih yang tersambung ke tepi petak. Dihitung di separuh ukuran supaya cepat."""
    abu = petak.convert("RGB").reduce(2)
    r, g, b = abu.split()
    tergelap = ImageChops.darker(ImageChops.darker(r, g), b)
    putih = tergelap.point(lambda v: 255 if v >= 236 else 0)
    # Bingkai satu piksel putih supaya isian dari sudut mencapai semua tepi.
    luas = Image.new("L", (putih.width + 2, putih.height + 2), 255)
    luas.paste(putih, (1, 1))
    ImageDraw.floodfill(luas, (0, 0), 128)
    return luas.crop((1, 1, putih.width + 1, putih.height + 1)).point(lambda v: 0 if v == 128 else 255)


def bersihkan(topeng: Image.Image) -> Image.Image:
    """Buang bintik kecil sisa latar dan potongan ikon tetangga yang menyembul di tepi petak."""
    bersih = topeng.filter(ImageFilter.MedianFilter(5))
    w, h = bersih.size
    batas = 0.02 * w * h
    tepi = [(x, y) for x in range(0, w, 3) for y in (0, h - 1)] + [(x, y) for y in range(0, h, 3) for x in (0, w - 1)]
    for titik in tepi:
        if bersih.getpixel(titik) != 255:
            continue
        coba = bersih.copy()
        ImageDraw.floodfill(coba, titik, 100)
        # Ikon yang memang menyentuh tepi ditandai 254 supaya tidak diperiksa berulang.
        sisa = 0 if coba.histogram()[100] < batas else 254
        bersih = coba.point(lambda v: sisa if v == 100 else v)
    return bersih.point(lambda v: 255 if v else 0)


def satu(asal: Path, jenis: str, lembar: dict) -> str:
    kolom, folder, besar, kecil = JENIS[jenis]
    keluar = GRAFIS / lembar.get("folder", folder)
    berkas = asal / f"{lembar['nama']}.png"
    if not berkas.exists():
        return f"belum ada {berkas.name}"
    im = Image.open(berkas).convert("RGB")
    s = im.width / kolom
    for i, nama in enumerate(lembar["butir"]):
        x, y = i % kolom, i // kolom
        petak = im.crop((round(x * s), round(y * s), round((x + 1) * s), round((y + 1) * s)))
        topeng = bersihkan(bidang(petak)).resize(petak.size, Image.BICUBIC).point(lambda v: 255 if v >= 128 else 0)
        kotak = topeng.getbbox()
        if not kotak:
            print("kosong", nama)
            continue
        tepi = 9
        sisi = max(kotak[2] - kotak[0], kotak[3] - kotak[1]) + 2 * tepi
        cx, cy = (kotak[0] + kotak[2]) / 2, (kotak[1] + kotak[3]) / 2
        wadah = (round(cx - sisi / 2), round(cy - sisi / 2), round(cx + sisi / 2), round(cy + sisi / 2))
        isi = Image.new("RGB", petak.size, "white")
        isi.paste(petak, mask=topeng.filter(ImageFilter.MaxFilter(3)))
        gambar = Image.new("RGB", (wadah[2] - wadah[0], wadah[3] - wadah[1]), "white")
        gambar.paste(isi, (-wadah[0], -wadah[1]))
        alfa = Image.new("L", gambar.size, 0)
        alfa.paste(topeng, (-wadah[0], -wadah[1]))
        alfa = alfa.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.1))
        gambar.putalpha(alfa)
        for ukuran, tujuan in [(besar, keluar / f"{nama}.webp"), (kecil, keluar / "kecil" / f"{nama}.webp")]:
            if ukuran:
                gambar.resize((ukuran, ukuran), Image.LANCZOS).save(tujuan, quality=86, method=6)
    return f"{lembar['nama']} selesai"


def main(jenis: str, asal: Path) -> None:
    (GRAFIS / "komik" / "kecil").mkdir(parents=True, exist_ok=True)
    manifes = json.loads((AKAR / f"tools/grafis/codex/manifes-{jenis}.json").read_text(encoding="utf-8"))
    with ProcessPoolExecutor(max_workers=3) as kerja:
        for pesan in kerja.map(satu, [asal] * len(manifes), [jenis] * len(manifes), manifes):
            print(pesan)


if __name__ == "__main__":
    main(sys.argv[1], Path(sys.argv[2]))
