"""Sumber gambar sampul dengan laut tembus pandang, supaya laut anime di belakangnya (public/grafis/laut) terlihat.

  C:/Users/user/Projects/barelang-iso/.venv/Scripts/python.exe -I tools/peta/sampul_tembus.py <folder versi ubin> sumber.png
  node tools/grafis/sampul.mjs sumber.png barelang-tembus

Sekaligus menulis public/grafis/sampul/barelang-bagikan.webp (laut biru, tidak tembus) untuk kartu bagikan.

Bingkai mengikuti lib/peta-sampul.ts. Cara mengenali laut: tools/peta/laut_anime.py.
"""

import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I tidak menambahkan folder skrip ke sys.path
from laut_anime import LEPAS, PETAK, pisahkan  # noqa: E402

AKAR = Path(__file__).resolve().parents[2]
SKALA = 64  # ubin level 12


def main() -> None:
    versi, keluar = Path(sys.argv[1]), Path(sys.argv[2])
    x0, y0, x1, y1 = (
        int(n) // SKALA
        for n in re.search(r'bingkai: "([\d,]+)"', (AKAR / "lib/peta-sampul.ts").read_text(encoding="utf-8")).group(1).split(",")
    )
    ubin = versi / "barelang_files" / "12"
    im = Image.new("RGB", (x1 - x0, y1 - y0), tuple(int(v) for v in LEPAS))
    for f in ubin.glob("*.webp"):
        k, b = map(int, f.stem.split("_"))
        im.paste(Image.open(f).convert("RGB"), (k * 512 - (1 if k else 0) - x0, b * 512 - (1 if b else 0) - y0))
    darat, air = pisahkan(im)
    tembus = Image.fromarray(np.dstack([darat, (1 - air) * 255]).round().astype(np.uint8), "RGBA")
    tembus.save(keluar)
    kecil = tembus.resize((1280, round(1280 * im.height / im.width)), Image.LANCZOS)
    petak = Image.open(PETAK / "jauh.webp").convert("RGBA")
    kartu = Image.new("RGBA", kecil.size)
    for x in range(0, kecil.width, petak.width):
        for y in range(0, kecil.height, petak.height):
            kartu.paste(petak, (x, y))
    kartu.alpha_composite(kecil)
    kartu.convert("RGB").save(AKAR / "public/grafis/sampul/barelang-bagikan.webp", quality=80, method=6)
    print(keluar, im.size, f"laut {(air > 0.5).mean():.0%}")


if __name__ == "__main__":
    main()
