"""Ubin berwarna di beranda (PEDOMAN, blok Rancang ulang butir 19): potong lembar ikon Codex menjadi satu gambar per ubin.

Lembarnya dibuat lebih dulu:
  GAYA_FILE=tools/grafis/codex/gaya-ubin.txt node tools/grafis/codex/gambar-codex.mjs \
    tools/grafis/codex/manifes-ubin.json tools/grafis/codex/hasil 1
Lalu: python tools/grafis/ubin.py [folder lembar]
Hasil 320 px di public/grafis/ubin/, dibaca app/page.tsx. Latar tiap ubin disamakan persis dengan
--ubin-* di styles/tokens.css.
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

AKAR = Path(__file__).resolve().parents[2]
LEMBAR = Path(sys.argv[1]) if len(sys.argv) > 1 else AKAR / "tools" / "grafis" / "codex" / "hasil"
TUJUAN = AKAR / "public" / "grafis" / "ubin"
WARNA = dict(re.findall(r"--ubin-(\w+):\s*(#[0-9a-f]{6})", (AKAR / "styles" / "tokens.css").read_text("utf8")))
# (nama berkas, warna) menurut urutan di manifes-ubin.json, kiri ke kanan lalu ke bawah. None = tidak dipakai.
ISI = {
    "ubin-jelajahi": [("radar", "nila"), ("gelombang", "hutan"), ("cctv", "kunyit"), ("transportasi", "pasir"), ("makanan", "bata"), ("kegiatan", "daun"), ("layanan", "arang"), None],
}


def rentang(isi: np.ndarray, minimal: int) -> list[tuple[int, int]]:
    """Awal dan akhir tiap deret True yang cukup panjang."""
    tepi = np.flatnonzero(np.diff(np.concatenate([[0], isi.astype(int), [0]])))
    return [(a, b) for a, b in zip(tepi[::2], tepi[1::2]) if b - a >= minimal]


def ubin(a: np.ndarray, warna: str) -> Image.Image:
    sasaran = np.array([int(warna[i : i + 2], 16) for i in (1, 3, 5)], np.float32)
    latar = np.median(np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3)]), axis=0)
    jarak = np.abs(a - latar).max(-1, keepdims=True)
    # Dekat warna latar: tepat menjadi warna sasaran. Makin jauh (garis dan isian), makin tidak diubah.
    campur = np.clip((jarak - 14) / 50, 0, 1)
    hasil = (a + sasaran - latar) * (1 - campur) + a * campur
    hasil = np.where(jarak < 14, sasaran, hasil)
    return Image.fromarray(np.clip(hasil, 0, 255).round().astype("uint8")).resize((320, 320), Image.LANCZOS)


TUJUAN.mkdir(parents=True, exist_ok=True)
for nama, daftar in ISI.items():
    a = np.asarray(Image.open(LEMBAR / f"{nama}.png").convert("RGB")).astype(np.float32)
    isi = a.min(-1) < 225
    baris = rentang(isi.mean(1) > 0.4, 100)
    # Kolom dibaca dari pita di tepi atas ubin, karena ikonnya sendiri punya bidang krem dan putih.
    petak = [(b, k) for b in baris for k in rentang(isi[b[0] + 6 : b[0] + 24].mean(0) > 0.6, 100)]
    assert len(petak) == len(daftar), f"{nama}: {len(petak)} ubin terbaca, seharusnya {len(daftar)}"
    for ((y0, y1), (x0, x1)), u in zip(petak, daftar):
        if not u:
            continue
        # Dipotong persegi dari tengah, sedikit ke dalam supaya tepinya bersih.
        s = min(y1 - y0, x1 - x0) - 12
        y, x = (y0 + y1 - s) // 2, (x0 + x1 - s) // 2
        f = TUJUAN / f"{u[0]}.webp"
        ubin(a[y : y + s, x : x + s], WARNA[u[1]]).save(f, quality=88, method=6)
        print(f.name, s, f"{f.stat().st_size / 1024:.1f} KB")
