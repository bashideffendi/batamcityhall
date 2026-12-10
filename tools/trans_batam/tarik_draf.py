# Langkah 3 draf rute Trans Batam: garis dari titik berangkat sampai titik akhir tiap arah, lewat jaringan jalan OSM
# (server demo OSRM, router.project-osrm.org). Hasil: data/trans_batam/draf/draf-rute.geojson.json dan daftar-titik.md.
#
# Draf ini dibuat atas keputusan pemilik 11 Des 2026 ("pakai perkiraanmu dulu"): bukan geometri terverifikasi.
# Urutan sumber titik singgah:
#   1. halte.json berstatus "terverifikasi" (koordinat dari pemilik)            -> sumber "pemilik"
#   2. halte bernama di OSM (pusat pasangan A/B bila berdekatan)                -> sumber "osm"
#   3. TITIK_OSM di bawah (objek OSM terdekat untuk tempat tanpa halte di OSM)   -> sumber "perkiraan"
#   4. halte.json berstatus "perlu_cek_ulang" (titik penanda kota yang sudah ada) -> sumber "perkiraan"
#   5. letak nama tempat dari Nominatim, digeser ke jalan terdekat             -> sumber "perkiraan"
# Titik di tengah dibuang bila melewatinya membuat rute memutar (batas longgar untuk halte OSM dan DIMASUKI). Garis: map matching per 10 titik
# (radius 30 m); bila gagal, jalan terpendek antartitik (properti `cara`).
#
# Pemakaian (dari akar repo): python -X utf8 tools/trans_batam/tarik_draf.py [pola ...]
# Tanpa argumen: semua arah selain K1 (sudah punya relasi OSM) dan daftar Moovit. Dengan argumen: hanya arah itu
# yang ditarik ulang, arah lain di berkas hasil tetap.
import json, math, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

R = Path(__file__).resolve().parents[2]
D = R / "data/trans_batam/draf"
cocok = json.load(open(D / "cocok.json", encoding="utf-8"))
geo = json.load(open(D / "geokode.json", encoding="utf-8"))
halte = json.load(open(R / "data/trans_batam/halte.json", encoding="utf-8"))["halte"]
urutan = json.load(open(R / "data/trans_batam/urutan-rute.json", encoding="utf-8"))
TITIK_OSM = {
    "Teluk Mata Ikan": ([104.104084, 1.183982], "node/760529017 Simpang Teluk Mata Ikan"),
    # halte.json memakai titik tengah bandara, yang membuat garis menyusuri landasan.
    "Bandara Hang Nadim (pintu kedatangan)": ([104.115412, 1.123172], "way/60754281 terminal Bandara Hang Nadim"),
}
BUANG_JENIS = ("boundary", "place", "landuse", "natural")
# Tempat yang dimasuki bus (terminal, pelabuhan, bandara): keluar-masuk kawasannya memang menambah jarak, jadi diuji longgar.
DIMASUKI = ("tp-", "bandara-", "pelabuhan-", "harbourbay")


def m(a, b):
    R_ = 6371000
    la1, la2 = math.radians(a[1]), math.radians(b[1])
    dl, dp = math.radians(b[0] - a[0]), la2 - la1
    x = math.sin(dp / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dl / 2) ** 2
    return 2 * R_ * math.asin(math.sqrt(x))


def osrm(layanan, titik, **q):
    url = (f"https://router.project-osrm.org/{layanan}/v1/driving/"
           + ";".join(f"{x:.6f},{y:.6f}" for x, y in titik) + "?" + urllib.parse.urlencode(q))
    req = urllib.request.Request(url, headers={"User-Agent": "batamcityhall-data-check/1.0"})
    for _ in range(3):
        try:
            j = json.load(urllib.request.urlopen(req, timeout=90))
            time.sleep(1.05)
            return j
        except urllib.error.HTTPError as e:
            body = e.read()[:200].decode("utf-8", "replace")
            time.sleep(1.05)
            if e.code == 400:
                return json.loads(body) if body.startswith("{") else {"code": "400", "message": body}
        except Exception:
            time.sleep(3)
    return {"code": "galat"}


jarak_cache = {}


def jarak(titik):
    k = tuple(tuple(round(c, 6) for c in p) for p in titik)
    if k not in jarak_cache:
        j = osrm("route", titik, overview="false")
        jarak_cache[k] = j["routes"][0]["distance"] if j.get("code") == "Ok" else float("inf")
    return jarak_cache[k]


def garis(titik):
    """Leg demi leg: (koordinat, jarak, nama jalan, cara). Match per 10 titik; jalan terpendek bila match gagal."""
    legs = []
    for mulai in range(0, len(titik) - 1, 9):
        pot = titik[mulai:mulai + 10]
        j = osrm("match", pot, geometries="geojson", overview="false", steps="true", gaps="ignore", tidy="false",
                 radiuses=";".join("30" for _ in pot))
        ok = j.get("code") == "Ok" and len(j["matchings"]) == 1 and all(t is not None for t in j["tracepoints"])
        if not ok:
            j = osrm("route", pot, geometries="geojson", overview="false", steps="true")
        for leg in j["matchings" if ok else "routes"][0]["legs"]:
            koord, jalan = [], []
            for st in leg["steps"]:
                g = st["geometry"]["coordinates"]
                koord += g if not koord else g[1:]
                if st.get("name"):
                    jalan.append(st["name"])
            legs.append(([[round(x, 6), round(y, 6)] for x, y in koord], leg["distance"], jalan,
                         "map-matching" if ok else "jalan-terpendek"))
    return legs


def titik_halte(kelompok, status):
    for h in halte:
        if h["kelompok"] == kelompok and h.get("status_koordinat") == status and h.get("lat") is not None:
            return [h["lng"], h["lat"]], "halte.json " + ", ".join(h.get("sumber_url") or [])
    return None


pola_semua = [p for p in cocok if not p.startswith("K1_") and "moovit" not in p]
pola_tarik = sys.argv[1:] or pola_semua
fitur, ringkas = [], {}
if sys.argv[1:] and (D / "draf-rute.geojson.json").exists():
    lama = json.load(open(D / "draf-rute.geojson.json", encoding="utf-8"))
    fitur = [f for f in lama["features"] if f["properties"]["pola"] not in pola_tarik]
    ringkas = {p: r for p, r in lama["ringkas"].items() if p not in pola_tarik}
for pola in pola_tarik:
    via, tak, dibuang = [], [], []
    for b in cocok[pola]:
        if b.get("celah"):
            continue
        dasar = {"nama": b["nama"], "kelompok": b["kelompok"]}
        if (t := titik_halte(b["kelompok"], "terverifikasi")):
            via.append({**dasar, "xy": t[0], "sumber": "pemilik", "asal": t[1]})
        elif b["osm"]:
            xy = [o["xy"] for o in b["osm"]]
            p = ([sum(q[0] for q in xy) / len(xy), sum(q[1] for q in xy) / len(xy)]
                 if all(m(xy[0], q) < 150 for q in xy) else
                 (min(xy, key=lambda q: m(q, via[-1]["xy"])) if via else xy[0]))
            via.append({**dasar, "xy": p, "sumber": "osm", "asal": ", ".join(o["osm"] for o in b["osm"])})
        elif b["nama"] in TITIK_OSM:
            via.append({**dasar, "xy": TITIK_OSM[b["nama"]][0], "sumber": "perkiraan", "asal": TITIK_OSM[b["nama"]][1]})
        elif (t := titik_halte(b["kelompok"], "perlu_cek_ulang")):
            via.append({**dasar, "xy": t[0], "sumber": "perkiraan", "asal": t[1]})
        else:
            g = [g for g in geo.get(b["nama"], []) if g["jenis"].split("/")[0] not in BUANG_JENIS]
            if not g:
                tak.append(b["nama"])
                continue
            n = osrm("nearest", [g[0]["xy"]])
            if n.get("code") != "Ok" or n["waypoints"][0]["distance"] > 250:
                dibuang.append(f"{b['nama']} (jauh dari jalan)")
                continue
            via.append({**dasar, "xy": n["waypoints"][0]["location"], "sumber": "perkiraan",
                        "asal": f"Nominatim {g[0]['osm']} {g[0]['jenis']}"})
    # Uji titik di tengah terhadap tetangganya. Halte OSM juga diuji (nama bisa kembar, mis. "Tunas" ada di
    # Tanjung Uncang dan Batam Centre), tapi dengan batas longgar karena bus memang bisa berbelok masuk.
    berubah = True
    while berubah:
        berubah = False
        for i in range(1, len(via) - 1):
            v = via[i]
            if v.get("lolos") or v["sumber"] == "pemilik":
                continue
            a, c = via[i - 1]["xy"], via[i + 1]["xy"]
            lewat, langsung = jarak([a, v["xy"], c]), jarak([a, c])
            longgar = v["sumber"] == "osm" or v["kelompok"].startswith(DIMASUKI)
            batas = (2 * langsung + 3000) if longgar else (1.25 * langsung + 300)
            if lewat > batas:
                dibuang.append(f"{v['nama']} (membuat rute memutar {lewat / 1000:.1f} km vs {langsung / 1000:.1f} km)")
                del via[i]
                berubah = True
                break
            v["lolos"] = True
    legs = garis([v["xy"] for v in via])
    jalan, km = [], 0.0
    for i, (koord, d, nm, cara) in enumerate(legs):
        for n in nm:
            if not jalan or jalan[-1] != n:
                jalan.append(n)
        km += d / 1000
        a, b = via[i], via[i + 1]
        lurus = m(a["xy"], b["xy"])
        fitur.append({"type": "Feature", "geometry": {"type": "LineString", "coordinates": koord},
                      "properties": {"jenis": "potong", "pola": pola, "urut": i + 1, "dari": a["nama"], "ke": b["nama"],
                                     "m": round(d), "memutar": d > 1.8 * lurus + 500,
                                     "pasti": a["sumber"] != "perkiraan" and b["sumber"] != "perkiraan" and lurus <= 1500,
                                     "cara": cara}})
    for i, v in enumerate(via):
        fitur.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(c, 6) for c in v["xy"]]},
                      "properties": {"jenis": "titik", "pola": pola, "urut": i + 1, "nama": v["nama"],
                                     "kelompok": v["kelompok"], "sumber": v["sumber"], "asal": v["asal"],
                                     "ujung": "A" if i == 0 else "B" if i == len(via) - 1 else None}})
    memutar = [f"{f['properties']['dari']} → {f['properties']['ke']}" for f in fitur
               if f["properties"]["pola"] == pola and f["properties"]["jenis"] == "potong" and f["properties"]["memutar"]]
    ringkas[pola] = {"titik": len(via), "pasti": sum(v["sumber"] != "perkiraan" for v in via), "km": round(km, 1),
                     "jalan": jalan, "tak_ketemu": tak, "dibuang": dibuang, "memutar": memutar}
    r = ringkas[pola]
    print(f"{pola}: {r['titik']} titik ({r['pasti']} pasti), {r['km']} km")
    print("   jalan:", " → ".join(jalan))
    for k in ("memutar", "dibuang", "tak_ketemu"):
        if r[k]:
            print(f"   {k}:", r[k])

json.dump({"type": "FeatureCollection", "ditarik": time.strftime("%Y-%m-%d"),
           "atribusi": "© OpenStreetMap contributors, ODbL. Rute: OSRM. Letak nama tempat: Nominatim.",
           "keterangan": "Draf garis rute, belum dicek pemilik. Titik `sumber: perkiraan` dan potong `pasti: false` "
                         "masih dugaan. Dibuat oleh tools/trans_batam/tarik_draf.py.",
           "ringkas": {p: ringkas[p] for p in pola_semua if p in ringkas},
           "features": sorted(fitur, key=lambda f: pola_semua.index(f["properties"]["pola"]))},
          open(D / "draf-rute.geojson.json", "w", encoding="utf-8", newline="\n"), ensure_ascii=False)

# Daftar titik untuk diisi pemilik. Nomor oranye sama dengan nomor di gambar (gambar_draf.py).
nama_kor = {k["id"]: (k["nomor"], k["nama"]) for k in urutan["koridor"]}
L = ["# Titik Trans Batam yang perlu dicek", "",
     "Isi koordinat (lat, lng) atau koreksi setelah tanda →. Nomor oranye sama dengan nomor di gambar draf.",
     "Koordinat dari pemilik dimasukkan ke data/trans_batam/halte.json dengan status_koordinat \"terverifikasi\".", ""]
for pola, r in sorted(ringkas.items(), key=lambda x: pola_semua.index(x[0])):
    no, nm = nama_kor[pola.split("_")[0]]
    L += [f"## Koridor {no} · {nm} ({pola.split('_', 1)[1].replace('_', ' ')})",
          f"{r['km']} km · {r['pasti']} dari {r['titik']} titik bukan perkiraan", ""]
    tt = [f["properties"] | {"xy": f["geometry"]["coordinates"]} for f in fitur
          if f["properties"]["pola"] == pola and f["properties"]["jenis"] == "titik"]
    uj = [t for t in tt if t["ujung"] and t["sumber"] == "perkiraan"]
    if uj:
        L.append("Ujung yang masih perkiraan:")
        L += [f"- {t['ujung']} {t['nama']}: sekarang {t['xy'][1]:.5f}, {t['xy'][0]:.5f} ({t['asal']}) → " for t in uj]
        L.append("")
    pk = [t for t in tt if not t["ujung"] and t["sumber"] == "perkiraan"]
    if pk:
        L.append("Titik perkiraan (nomor oranye):")
        L += [f"- {i}. {t['nama']}: sekarang {t['xy'][1]:.5f}, {t['xy'][0]:.5f} → " for i, t in enumerate(pk, 1)]
        L.append("")
    if r["tak_ketemu"]:
        L.append("Belum ketemu letaknya:")
        L += [f"- {n} → " for n in r["tak_ketemu"]]
        L.append("")
    if r["memutar"]:
        L += ["Ruas yang memutar: " + "; ".join(r["memutar"]), ""]
    if r["dibuang"]:
        L += ["Dilewati karena letak tebakannya membuat rute memutar: " + "; ".join(d.split(" (")[0] for d in r["dibuang"]), ""]
open(D / "daftar-titik.md", "w", encoding="utf-8", newline="\n").write("\n".join(L))
