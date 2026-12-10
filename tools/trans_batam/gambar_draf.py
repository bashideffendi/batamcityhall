# Langkah 4 draf rute Trans Batam: gambar peta draf per arah untuk dicek pemilik (tidak dipakai situs).
# Ubin OpenStreetMap standar (dicache di folder sementara) + garis dan titik dari data/trans_batam/draf/draf-rute.geojson.json.
# Pemakaian (dari akar repo): python -X utf8 tools/trans_batam/gambar_draf.py <folder-keluaran> [pola ...]
# Gambar jangan di-commit.
import json, math, os, sys, tempfile, time, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

R = Path(__file__).resolve().parents[2]
KELUAR = Path(sys.argv[1])
UBIN = os.path.join(tempfile.gettempdir(), "ubin-osm-trans-batam") + "/"
os.makedirs(UBIN, exist_ok=True)
KELUAR.mkdir(parents=True, exist_ok=True)
data = json.load(open(R / "data/trans_batam/draf/draf-rute.geojson.json", encoding="utf-8"))
kor = {k["id"]: k for k in json.load(open(R / "data/trans_batam/urutan-rute.json", encoding="utf-8"))["koridor"]}
F = "C:/Windows/Fonts/"
huruf = lambda n, b=False: ImageFont.truetype(F + ("segoeuib.ttf" if b else "segoeui.ttf"), n)


def px(lon, lat, z):
    n = 256 * 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def ubin(z, x, y):
    f = f"{UBIN}{z}_{x}_{y}.png"
    if not os.path.exists(f):
        url = f"https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        b = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "batamcityhall-data-check/1.0 (draf peta non-komersial)"}), timeout=30).read()
        open(f, "wb").write(b)
        time.sleep(0.2)
    return Image.open(f).convert("RGB")


def garis_putus(d, pts, warna, lebar, panjang=14, celah=9):
    sisa, gambar = panjang, True
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        L = math.hypot(x2 - x1, y2 - y1)
        t = 0.0
        while t < L:
            s = min(sisa, L - t)
            if gambar:
                a, b = t / L, (t + s) / L
                d.line([(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a), (x1 + (x2 - x1) * b, y1 + (y2 - y1) * b)], fill=warna, width=lebar)
            t += s
            sisa -= s
            if sisa <= 0:
                gambar = not gambar
                sisa = panjang if gambar else celah


for pola in sys.argv[2:] or list(data["ringkas"]):
    fs = [f for f in data["features"] if f["properties"]["pola"] == pola]
    semua = [c for f in fs for c in (f["geometry"]["coordinates"] if f["geometry"]["type"] == "LineString" else [f["geometry"]["coordinates"]])]
    lo = [c[0] for c in semua]; la = [c[1] for c in semua]
    W, H, PAD, ATAS = 1200, 1500, 70, 150
    for z in range(16, 9, -1):
        x0, y1 = px(min(lo), min(la), z); x1, y0 = px(max(lo), max(la), z)
        if (x1 - x0) <= W - 2 * PAD and (y1 - y0) <= H - ATAS - 2 * PAD:
            break
    S = 1
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    kiri, atas = cx - W / S / 2, cy - (H - ATAS) / S / 2 - ATAS / S / 2
    peta = Image.new("RGB", (W, H), "white")
    for tx in range(int(kiri // 256), int((kiri + W / S) // 256) + 1):
        for ty in range(int(atas // 256), int((atas + H / S) // 256) + 1):
            t = ubin(z, tx, ty)
            peta.paste(t, (round((tx * 256 - kiri) * S), round((ty * 256 - atas) * S)))
    peta = Image.blend(peta, Image.new("RGB", peta.size, "white"), 0.35)
    d = ImageDraw.Draw(peta)
    ke = lambda c: ((px(c[0], c[1], z)[0] - kiri) * S, (px(c[0], c[1], z)[1] - atas) * S)
    k = kor[pola.split("_")[0]]
    for f in fs:
        p = f["properties"]
        if p["jenis"] != "potong":
            continue
        pts = [ke(c) for c in f["geometry"]["coordinates"]]
        if p["memutar"]:
            garis_putus(d, pts, "#D7261E", 9)
        elif p["pasti"]:
            d.line(pts, fill=k["warna"], width=9, joint="curve")
        else:
            garis_putus(d, pts, "#E38B00", 9)
    nomor = 0
    daftar = []
    for f in fs:
        p = f["properties"]
        if p["jenis"] != "titik":
            continue
        x, y = ke(f["geometry"]["coordinates"])
        if p["ujung"]:
            d.ellipse([x - 24, y - 24, x + 24, y + 24], fill="white", outline="#B3261E", width=6)
            d.text((x, y), p["ujung"], font=huruf(28, True), fill="#B3261E", anchor="mm")
            lebar = d.textlength(p["nama"], font=huruf(24, True)) / 2 + 12
            d.text((min(max(x, lebar), W - lebar), y + 30), p["nama"], font=huruf(24, True), fill="#111", anchor="ma", stroke_width=4, stroke_fill="white")
        elif p["sumber"] != "perkiraan":
            d.ellipse([x - 7, y - 7, x + 7, y + 7], fill="white", outline="#1F7A3A", width=4)
        else:
            nomor += 1
            daftar.append(f"{nomor}. {p['nama']}")
            d.ellipse([x - 15, y - 15, x + 15, y + 15], fill="#E38B00", outline="white", width=3)
            d.text((x, y), str(nomor), font=huruf(18, True), fill="white", anchor="mm")
    r = data["ringkas"][pola]
    d.rectangle([0, 0, W, ATAS], fill="white")
    d.text((30, 18), f"Koridor {k['nomor']} · {k['nama']}", font=huruf(40, True), fill="#111")
    d.text((30, 72), f"Draf, belum dicek · {r['km']} km · {r['pasti']} dari {r['titik']} titik bukan perkiraan", font=huruf(26), fill="#333")
    lx = 30
    d.line([(lx, 125), (lx + 50, 125)], fill=k["warna"], width=9); d.text((lx + 60, 125), "antarhalte pasti", font=huruf(22), fill="#333", anchor="lm")
    lx += 260
    garis_putus(d, [(lx, 125), (lx + 50, 125)], "#E38B00", 9); d.text((lx + 60, 125), "jalan dugaan, perlu dicek", font=huruf(22), fill="#333", anchor="lm")
    lx += 330
    garis_putus(d, [(lx, 125), (lx + 50, 125)], "#D7261E", 9); d.text((lx + 60, 125), "memutar, pasti salah", font=huruf(22), fill="#333", anchor="lm")
    d.text((W - 12, H - 10), "Peta dasar © kontributor OpenStreetMap", font=huruf(18), fill="#555", anchor="rd")
    peta.save(KELUAR / f"{pola}.png")
    print(pola, "z", z, "titik perkiraan:", "; ".join(daftar) if daftar else "-")
