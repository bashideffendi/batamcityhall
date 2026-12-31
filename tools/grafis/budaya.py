# Ilustrasi halaman Budaya Melayu: PNG dari Codex (tidak di-commit) menjadi dua ukuran webp di public/grafis/budaya.
# Pemakaian (dari akar repo): python tools/grafis/budaya.py <folder-png>
import sys
from pathlib import Path
from PIL import Image

keluar = Path(__file__).resolve().parents[2] / "public/grafis/budaya"
keluar.mkdir(parents=True, exist_ok=True)
for png in sorted(Path(sys.argv[1]).glob("*.png")):
    im = Image.open(png).convert("RGB")
    besar = 1100 if png.stem == "busana" else 1400
    for akhiran, lebar in (("", besar), ("-kecil", 640)):
        w = min(lebar, im.width)
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(keluar / f"{png.stem}{akhiran}.webp", quality=82, method=6)
