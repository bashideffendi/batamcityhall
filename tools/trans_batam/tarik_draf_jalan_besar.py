# Draf rute Trans Batam di jalan besar (28 Des 2026, pemilik: "biasanya cuma jalan jalan besar", "cuma masuk bandara").
# Mencocokkan urutan halte ke jaringan jalan OSM sendiri, bukan OSRM: gang, perumahan, dan parkiran dibuat mahal, titik
# halte boleh menempel ke jalan besar di dekatnya, putar balik didenda. Halte tampil bila paling jauh 130 m dari garis.
# Titik halte: draf/halte-google.json (penanda Google Maps + titik pemilik), lalu OSM di draf/cocok.json.
# Pemakaian (dari akar repo): python -X utf8 tools/trans_batam/tarik_draf_jalan_besar.py <jalan.json> [pola ...]
# Urutan per arah: draf/urutan-peta-bus.json (Peta Bus Batam, Farhan S. Fadhillah, CC BY 4.0); arah yang tidak ada di
# situ memakai urutan kurasi, dibalik untuk arah pulang. Entri bertanda `pemandu` hanya menuntun garis lewat jalan yang
# dikenal (halte rute lama K4 yang tidak disebut di pengumuman rute baru), tidak ikut jadi titik atau potong.
# jalan.json: [[id way OSM, kelas, oneway, nama, [[node, lon, lat], ...]], ...] dari snapshot OSM setempat.
# Hasil: draf/draf-rute.geojson.json (arah pergi) dan draf/draf-rute-balik.geojson.json (arah pulang).
import heapq, json, math, sys, time
from collections import defaultdict
from pathlib import Path

D = Path(__file__).resolve().parents[2] / "data/trans_batam/draf"
cocok = json.load(open(D / "cocok.json", encoding="utf-8"))
google = json.load(open(D / "halte-google.json", encoding="utf-8"))["halte"]
peta_bus = json.load(open(D / "urutan-peta-bus.json", encoding="utf-8"))["urutan"]
osm_halte = {b["kelompok"]: b["osm"] for v in cocok.values() for b in v if b.get("osm")}
FAKTOR = {"motorway": 1, "trunk": 1, "primary": 1, "secondary": 1, "tertiary": 1.15, "unclassified": 2, "residential": 4,
          "living_street": 5, "road": 4, "service": 5}
LEKAT = {"tertiary": 10, "unclassified": 120, "residential": 250, "living_street": 300, "road": 250, "service": 350}
DIMASUKI = ("tp-", "bandara-", "pelabuhan-")
KX, KY = 111320 * math.cos(math.radians(1.1)), 110574
RADIUS, DEKAT, LEWAT = 130, 60, 1500
KETAT = ("K3_", "K5_")                                                  # putar balik di Jodoh: jangan berbalik sebelum haltenya


def xy(p):
    return p[0] * KX, p[1] * KY


def jarak(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay
    q = dx * dx + dy * dy
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / q)) if q else 0
    return math.hypot(px - ax - t * dx, py - ay - t * dy), t, dx * (py - ay) - dy * (px - ax)


E, keluar, grid, simpul = [], defaultdict(list), defaultdict(list), {}
for _, kelas, ow, nama, c in json.load(open(sys.argv[1])):
    for n, x, y in c:
        simpul[n] = (x, y)
    for a, b in zip(c, c[1:]):
        for u, v, boleh in ((a[0], b[0], ow >= 0), (b[0], a[0], ow <= 0)):
            if not boleh or u == v:
                continue
            p, q = xy(simpul[u]), xy(simpul[v])
            L = math.dist(p, q)
            i = len(E)
            E.append((u, v, L, L * FAKTOR[kelas], math.atan2(q[1] - p[1], q[0] - p[0]), kelas, nama))
            keluar[u].append(i)
            for k in range(int(L // 60) + 2):
                t = min(1, k * 60 / L) if L else 0
                grid[(int((p[0] + (q[0] - p[0]) * t) // 150), int((p[1] + (q[1] - p[1]) * t) // 150))].append(i)


def lekat(titik, ketat):
    out, jauh = {}, {}
    for t in titik:
        p = xy(t)
        gx, gy = int(p[0] // 150), int(p[1] // 150)
        for i in {i for a in (-1, 0, 1) for b in (-1, 0, 1) for i in grid[(gx + a, gy + b)]}:
            u, v, _, _, _, kelas, _ = E[i]
            d, _, sisi = jarak(p, xy(simpul[u]), xy(simpul[v]))
            if d <= RADIUS:
                jauh[i] = min(d, jauh.get(i, 1e9))
                w = 2 * d + LEKAT.get(kelas, 0) + (15 if sisi < 0 else 0)     # titik di kanan arah jalan: sisi seberang
                if w < out.get(i, 1e9):
                    out[i] = w
    if not out:
        return {}
    if ketat and min(jauh.values()) <= DEKAT - 10:                          # ada jalan di depan halte: harus benar-benar sampai
        out = {i: w for i, w in out.items() if jauh[i] <= DEKAT - 5}
    m = min(out.values())
    return {i: w for i, w in out.items() if w < m + 260}


def belok(i, j):
    if E[j][1] == E[i][0]:
        return 2500
    d = abs((E[j][4] - E[i][4] + math.pi) % (2 * math.pi) - math.pi)
    return 600 if d > 2.6 else 25 if d > .8 else 0


def cari(halte, lewat_biasa, ketat):
    ujung = (0, len(halte) - 1)
    lapis = [lekat([k["xy"] for k in b["k"]], ketat or n in ujung) for n, b in enumerate(halte)]   # ujung rute selalu sampai
    kini = {i: (w, None) for i, w in lapis[0].items()}                       # ruas -> (biaya, jejak)
    jejak = lambda i, s: (i, s)
    kini = {i: (w, (i, None)) for i, (w, _) in kini.items()}
    for n in range(1, len(halte)):
        tuju = lapis[n]
        if not tuju:
            continue
        akhir = n == len(halte) - 1
        lewat = 9000 if halte[n]["kelompok"].startswith(DIMASUKI) else lewat_biasa
        if halte[n]["k"][0]["sumber"] == "perkiraan" and not akhir:
            lewat = 300                                                     # letaknya dugaan: jangan sampai menarik garis
        J, asal, Q, sisa = {}, {}, [], set(tuju)
        for i, (w, s) in kini.items():
            J[i] = w
            asal[i] = s
            Q.append((w, i))
        heapq.heapify(Q)
        selesai, batas = set(), 1e12
        while Q and sisa:
            w, i = heapq.heappop(Q)
            if i in selesai:
                continue
            if w > batas:
                break
            selesai.add(i)
            if i in sisa:
                sisa.discard(i)
                batas = min(batas, w + 2500 + lewat_biasa)
            for j in keluar[E[i][1]]:
                b = w + E[j][3] + belok(i, j)
                if b < J.get(j, 1e12):
                    J[j] = b
                    asal[j] = (j, asal[i])
                    heapq.heappush(Q, (b, j))
        baru = {i: (J[i] + t, asal[i]) for i, t in tuju.items() if i in selesai}
        if not akhir:
            for i, (w, s) in kini.items():
                if w + lewat < baru.get(i, (1e12,))[0]:
                    baru[i] = (w + lewat, s)
        m = min(w for w, _ in baru.values())
        kini = {i: v for i, v in baru.items() if v[0] < m + 9000 + lewat_biasa}
    s = min(kini.values(), key=lambda v: v[0])[1]
    ruas = []
    while s:
        ruas.append(s[0])
        s = s[1]
    return ruas[::-1]


def tarik(pola, baris):
    semua = peta_bus.get(pola) or [b for b in baris if not b.get("celah")]
    halte = [{**b, "k": google.get(b["kelompok"]) or [{"xy": o["xy"], "sumber": "osm", "nama": o["osm"]} for o in osm_halte.get(b["kelompok"], [])]}
             for b in semua]
    tak = [b["nama"] for b in halte if not b["k"] and not b.get("pemandu")]
    halte = [b for b in halte if b["k"]]
    ruas = cari(halte, 6000 if pola in peta_bus else LEWAT, pola.startswith(KETAT))                  # urutan dari peta bus: halte wajib dilewati
    halte = [b for b in halte if not b.get("pemandu")]
    P = [simpul[E[ruas[0]][0]]] + [simpul[E[i][1]] for i in ruas]
    X = [xy(p) for p in P]
    cum = [0]
    for i in ruas:
        cum.append(cum[-1] + E[i][2])
    # tempatkan halte berurutan di sepanjang garis (urutan naik terpanjang dari posisi yang mungkin)
    C = []
    for n, b in enumerate(halte):
        for k in b["k"]:
            p, dekat = xy(k["xy"]), []
            for s in range(len(X) - 1):
                d, t, sisi = jarak(p, X[s], X[s + 1])
                if d <= (150 if n in (0, len(halte) - 1) or b["kelompok"].startswith(DIMASUKI) else RADIUS):   # sampai jalur lambat di samping jalan besar
                    dekat.append((cum[s] + t * (cum[s + 1] - cum[s]), d + (15 if sisi < 0 else 0), s, t))
            while dekat:                                                     # satu calon per lintasan
                m = min(dekat, key=lambda q: q[1])
                C.append((n, *m, k))
                dekat = [q for q in dekat if abs(q[0] - m[0]) > 250]
    C.sort(key=lambda c: (c[0], c[1]))
    N = [(1 - c[2] / 1000, None) for c in C]
    for a, c in enumerate(C):
        for z in range(a):
            if C[z][0] < c[0] and C[z][1] <= c[1] and N[z][0] + 1 - c[2] / 1000 > N[a][0]:
                N[a] = (N[z][0] + 1 - c[2] / 1000, z)
    a = max(range(len(C)), key=lambda i: N[i][0])
    via = []
    while a is not None:
        via.append(C[a])
        a = N[a][1]
    via.reverse()
    ada = {v[0] for v in via}
    titik = lambda v: [P[v[3]][d] + (P[v[3] + 1][d] - P[v[3]][d]) * v[4] for d in (0, 1)]
    fitur = []
    for i, (a, b) in enumerate(zip(via, via[1:])):
        koord = [titik(a), *[p for s, p in enumerate(P) if a[3] < s <= b[3]], titik(b)]
        d, lurus = b[1] - a[1], math.dist(xy(titik(a)), xy(titik(b)))
        fitur.append({"type": "Feature", "geometry": {"type": "LineString", "coordinates": [[round(c, 6) for c in p] for p in koord]},
                      "properties": {"jenis": "potong", "pola": pola, "urut": i + 1, "dari": halte[a[0]]["nama"],
                                     "ke": halte[b[0]]["nama"], "m": round(d), "memutar": d > 1.8 * lurus + 500,
                                     "pasti": "perkiraan" not in (a[5]["sumber"], b[5]["sumber"]),
                                     "cara": "jalan-terpendek"}})
    for i, v in enumerate(via):
        b, k = halte[v[0]], v[5]
        fitur.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(c, 6) for c in k["xy"]]},
                      "properties": {"jenis": "titik", "pola": pola, "urut": i + 1, "nama": b["nama"], "kelompok": b["kelompok"],
                                     "sumber": k["sumber"], "asal": k["nama"] if k["sumber"] == "osm" else
                                     ("titik pemilik: " if k["sumber"] == "pemilik" else "Google Maps: ") + k["nama"],
                                     "ujung": "A" if i == 0 else "B" if i == len(via) - 1 else None}})
    kecil = defaultdict(float)
    for i in ruas:
        if FAKTOR[E[i][5]] >= 2:
            kecil[E[i][6] or E[i][5]] += E[i][2]
    r = {"titik": len(via), "pasti": sum(v[5]["sumber"] != "perkiraan" for v in via), "km": round((via[-1][1] - via[0][1]) / 1000, 1),
         "dibuang": [b["nama"] for i, b in enumerate(halte) if i not in ada], "tak_ketemu": tak,
         "memutar": [f"{f['properties']['dari']} → {f['properties']['ke']} {f['properties']['m']} m" for f in fitur
                     if f["properties"].get("memutar")],
         "jalan_kecil": {k: round(v) for k, v in kecil.items() if v > 80}}
    print(f"{pola}: {r['titik']}/{len(halte)} halte, {r['km']} km", *[f"\n   {k}: {r[k]}" for k in
          ("dibuang", "memutar", "jalan_kecil") if r[k]], flush=True)
    return fitur, r


if __name__ == "__main__":
    pilih = sys.argv[2:]
    for berkas, balik in (("draf-rute.geojson.json", False), ("draf-rute-balik.geojson.json", True)):
        fitur, ringkas = [], {}
        for p in cocok:
            if p.startswith("K1_") or "moovit" in p or (balik and p.startswith("K3_")) or (pilih and p not in pilih):
                continue
            nama = p + ("__balik" if balik else "")
            f, ringkas[nama] = tarik(nama, cocok[p][::-1] if balik else cocok[p])
            fitur += f
        if not pilih:
            json.dump({"type": "FeatureCollection", "ditarik": time.strftime("%Y-%m-%d"),
                       "atribusi": "© OpenStreetMap contributors, ODbL.",
                       "keterangan": "Draf garis rute, belum dicek pemilik. Titik `sumber: perkiraan` dan potong `pasti: false` "
                                     "masih dugaan. Dibuat oleh tools/trans_batam/tarik_draf_jalan_besar.py.",
                       "ringkas": ringkas, "features": fitur}, open(D / berkas, "w", encoding="utf-8", newline="\n"), ensure_ascii=False)
