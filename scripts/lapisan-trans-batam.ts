// Data lapisan rute Trans Batam untuk Jelajahi Peta (peta isometrik, components/site/PetaSampul.tsx).
// Berkas ini tetap WGS84 lon/lat. Proyeksi ke piksel peta isometrik dikerjakan skrip peta di tools/peta/ saat build.
//
// Hanya data yang bisa dibuktikan yang masuk:
// - garis rute dari relasi OSM yang memetakan ruas jalan yang dilewati bus, per arah;
// - titik halte dari anggota platform relasi yang sama, dengan nama dari OSM;
// - urutan halte per koridor dan arah dari data kurasi (data/trans_batam/halte.json), sama dengan yang tampil di situs.
// Koridor tanpa relasi OSM tetap punya urutan halte, ditandai `garis: false`. Garis terverifikasi tidak pernah ditarik
// lurus antar titik atau lewat jalan terpendek, karena itu menebak jalan yang dilewati bus (rute-geo.ts, brief 10).
//
// Pengecualian atas keputusan pemilik 11 Des 2026 ("pakai perkiraanmu dulu"): garis draf koridor lain dari
// data/trans_batam/draf/draf-rute*.geojson.json (tools/trans_batam/tarik_draf_jalan_besar.py; berkas `-balik` berisi arah
// pulang dengan urutan halte dibalik, keputusan pemilik 28 Des 2026, pola berakhiran `__balik`) ikut masuk dengan `status: "draf"`,
// per potong antartitik dengan `pasti` dan `sumber_geometri`, dan titiknya dengan `sumber` osm/google/pemilik/perkiraan.
// Draf belum dicek pemilik: jangan ditampilkan sebagai rute pasti. Garis dari relasi OSM bertanda `status: "osm"`.
//
// Pemakaian: tsx --tsconfig tsconfig.skrip.json scripts/lapisan-trans-batam.ts data/osm/2026-12-11
// Folder berisi relasi-<id>.json dari https://api.openstreetmap.org/api/0.6/relation/<id>/full.json
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import {
  arahStrip,
  KORIDOR,
  nomorKoridor,
  POLA,
  polaKoridor,
  teksSelang,
  warnaMalam,
} from "../features/jalan/trans-data";

/** Relasi OSM dan pola halte kurasi yang digambarkannya. Relasi baru harus didaftarkan di sini dulu. */
const POLA_RELASI: Record<number, string> = {
  15418654: "K1_pergi",
  15418810: "K1_balik",
};

const BATAS = { w: 103.55, s: 0.45, e: 104.75, n: 1.5 };
type Titik = [number, number];
const bulat = (x: number) => Math.round(x * 1e6) / 1e6;
const dalam = ([lng, lat]: Titik) => lng >= BATAS.w && lng <= BATAS.e && lat >= BATAS.s && lat <= BATAS.n;
const sama = (a?: Titik, b?: Titik) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/**
 * Rangkai ruas menurut urutan anggota relasi. Ruas yang tidak bersambung jadi garis terpisah, tidak disambung lurus.
 * Beda dengan rangkai() di scripts/buat-lapisan-osm.mjs: ruas pertama tiap potongan (bukan hanya potongan pertama)
 * boleh dibalik bila ruas berikutnya bersambung di pangkalnya, karena arah gambar ruas OSM tidak selalu searah bus.
 */
function rangkai(ruas: Titik[][]): Titik[][] {
  const garis: Titik[][] = [];
  let kini: Titik[] = [];
  let jumlah = 0;
  for (const r of ruas) {
    const akhir = kini.at(-1);
    if (!kini.length) kini = [...r];
    else if (sama(akhir, r[0])) kini.push(...r.slice(1));
    else if (sama(akhir, r.at(-1))) kini.push(...[...r].reverse().slice(1));
    else if (jumlah === 1 && sama(kini[0], r[0])) kini = [...kini.reverse(), ...r.slice(1)];
    else if (jumlah === 1 && sama(kini[0], r.at(-1))) kini = [...kini.reverse(), ...[...r].reverse().slice(1)];
    else {
      garis.push(kini);
      kini = [...r];
      jumlah = 0;
    }
    jumlah++;
  }
  if (kini.length) garis.push(kini);
  return garis.filter((g) => g.length >= 2);
}

type Elemen = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  version?: number;
  timestamp?: string;
  tags?: Record<string, string>;
  members?: { type: string; ref: number; role: string }[];
};

const folder = process.argv[2];
if (!folder) throw new Error("Sebutkan folder relasi OSM, mis. data/osm/2026-12-11");
const ditarik = basename(folder);

/** Ruas relasi yang sudah disusun jadi satu garis bersambung (tools/trans_batam/rapikan_k1.py). */
const RAPI = "data/trans_batam/draf/k1-rapi.json";
const rapi: Record<string, Titik[]> = existsSync(RAPI) ? JSON.parse(readFileSync(RAPI, "utf8")) : {};

const fitur: GeoJSON.Feature[] = [];
const relasiDipakai: { osm: string; versi: number | undefined; diubah: string | undefined; pola: string }[] = [];
const polaBergaris = new Map<string, string>();

for (const berkas of readdirSync(folder).filter((f) => /^relasi-\d+\.json$/.test(f))) {
  const elemen = (JSON.parse(readFileSync(join(folder, berkas), "utf8")) as { elements: Elemen[] }).elements;
  const rel = elemen.find((e) => e.type === "relation" && POLA_RELASI[e.id]);
  if (!rel) throw new Error(`${berkas}: relasi belum terdaftar di POLA_RELASI`);
  const polaId = POLA_RELASI[rel.id];
  const pola = POLA.find((p) => p.id === polaId);
  if (!pola) throw new Error(`${polaId} tidak ada di data/trans_batam/halte.json`);
  const koridor = KORIDOR.find((k) => k.id === pola.koridor)!;

  const node = new Map(elemen.filter((e) => e.type === "node").map((e) => [e.id, e]));
  const titik = (id: number): Titik => {
    const n = node.get(id);
    if (n?.lon === undefined || n.lat === undefined) throw new Error(`${berkas}: node/${id} tanpa koordinat`);
    return [bulat(n.lon), bulat(n.lat)];
  };
  const way = new Map(elemen.filter((e) => e.type === "way").map((e) => [e.id, (e.nodes ?? []).map(titik)]));
  const anggota = rel.members ?? [];
  const ruas = anggota.filter((m) => m.type === "way" && m.role === "").map((m) => way.get(m.ref));
  if (ruas.some((r) => !r)) throw new Error(`${berkas}: ada ruas jalan tanpa geometri`);
  const garis = rapi[polaId] ? [rapi[polaId]] : rangkai(ruas as Titik[][]);
  if (!garis.every((g) => g.every(dalam))) throw new Error(`${berkas}: garis keluar dari area Batam`);

  const osm = `relation/${rel.id}`;
  relasiDipakai.push({ osm, versi: rel.version, diubah: rel.timestamp, pola: polaId });
  polaBergaris.set(polaId, osm);
  for (const [i, g] of garis.entries()) {
    fitur.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates: g },
      properties: {
        jenis: "rute",
        status: "osm",
        sumber_geometri: "osm",
        koridor: koridor.id,
        pola: polaId,
        bagian: i + 1,
        warna: koridor.warna,
        osm,
      },
    });
  }

  const platform = anggota.filter((m) => m.type === "node" && /^(platform|stop)/.test(m.role));
  for (const [i, m] of platform.entries()) {
    fitur.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: titik(m.ref) },
      properties: {
        jenis: "halte",
        status: "osm",
        koridor: koridor.id,
        pola: polaId,
        urut: i + 1,
        ujung: i === 0 ? "awal" : i === platform.length - 1 ? "akhir" : null,
        nama: node.get(m.ref)?.tags?.name ?? null,
        osm: `node/${m.ref}`,
      },
    });
  }
  console.log(`${osm} v${rel.version} ${polaId}: ${garis.length} garis, ${platform.length} halte`);
}

// Garis draf koridor lain (lihat kepala berkas). Arah yang sudah punya relasi OSM tidak ikut drafnya.
type FiturDraf = { geometry: GeoJSON.Geometry; properties: Record<string, unknown> & { jenis: string; pola: string } };
const BERKAS_DRAF = "data/trans_batam/draf/draf-rute.geojson.json";
const BERKAS_BALIK = "data/trans_batam/draf/draf-rute-balik.geojson.json";
type Draf = { ditarik: string; keterangan: string; features: FiturDraf[] };
const bacaDraf = (f: string) => (existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Draf) : null);
const draf = bacaDraf(BERKAS_DRAF);
const fiturDraf = [...(draf?.features ?? []), ...(bacaDraf(BERKAS_BALIK)?.features ?? [])];
const polaDraf = new Set<string>();
for (const f of fiturDraf) {
  const { jenis, pola: polaId, ...p } = f.properties;
  const polaDasar = polaId.replace(/__balik$/, "");
  if (polaBergaris.has(polaDasar)) continue;
  const pola = POLA.find((x) => x.id === polaDasar);
  if (!pola) throw new Error(`${BERKAS_DRAF}: ${polaId} tidak ada di data/trans_batam/halte.json`);
  const koridor = KORIDOR.find((k) => k.id === pola.koridor)!;
  const koordinat = (
    f.geometry.type === "LineString" ? f.geometry.coordinates : [(f.geometry as GeoJSON.Point).coordinates]
  ) as Titik[];
  if (!koordinat.every(dalam)) throw new Error(`${BERKAS_DRAF}: ${polaId} keluar dari area Batam`);
  polaDraf.add(polaDasar);
  if (jenis === "potong") {
    fitur.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates: koordinat.map(([x, y]) => [bulat(x), bulat(y)]) },
      properties: {
        jenis: "rute",
        status: "draf",
        sumber_geometri: p.cara,
        koridor: koridor.id,
        pola: polaId,
        bagian: p.urut,
        warna: koridor.warna,
        dari: p.dari,
        ke: p.ke,
        pasti: p.pasti,
        memutar: p.memutar,
      },
    });
  } else {
    fitur.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: koordinat[0].map(bulat) },
      properties: {
        jenis: "halte",
        status: "draf",
        koridor: koridor.id,
        pola: polaId,
        urut: p.urut,
        ujung: p.ujung === "A" ? "awal" : p.ujung === "B" ? "akhir" : null,
        nama: p.nama,
        kelompok: p.kelompok,
        sumber: p.sumber,
        asal: p.asal,
      },
    });
  }
}

const lapisan = {
  type: "FeatureCollection",
  atribusi: "© OpenStreetMap contributors, ODbL",
  ditarik,
  relasi: relasiDipakai,
  draf: draf ? { ditarik: draf.ditarik, keterangan: draf.keterangan, pola: [...polaDraf] } : null,
  features: fitur,
};
writeFileSync("data/trans_batam/lapisan-rute.geojson.json", JSON.stringify(lapisan) + "\n");

const urutan = {
  ditarik,
  keterangan:
    "Urutan halte per koridor dan arah, sama dengan halaman Trans Batam. `garis: false` berarti belum ada garis rute yang bisa dibuktikan. `draf: true` berarti ada garis draf yang belum dicek pemilik (status draf di lapisan-rute). `jeda` null berarti belum diketahui. Menit antarhalte dan posisi bus tidak tersedia.",
  koridor: KORIDOR.map((k) => ({
    id: k.id,
    nomor: nomorKoridor(k),
    nama: k.nama,
    status: k.status,
    warna: k.warna,
    warna_malam: warnaMalam(k.warna),
    jam: k.jam ?? null,
    jeda: teksSelang(k),
    garis: polaKoridor(k.id).some((p) => polaBergaris.has(p.id)),
    draf: polaKoridor(k.id).some((p) => polaDraf.has(p.id)),
    arah: polaKoridor(k.id).map((p) => {
      const s = arahStrip(p);
      return {
        id: p.id,
        label: s.label,
        catatan: s.catatan,
        tercatat: s.tercatat,
        garis: polaBergaris.has(p.id),
        draf: polaDraf.has(p.id),
        osm: polaBergaris.get(p.id) ?? null,
        halte: s.baris.map((b) =>
          b.jenis === "gap"
            ? { celah: true, label: b.label }
            : { nama: b.nama, kelompok: b.kelompok, ujung: b.ujung, transit: b.transit },
        ),
      };
    }),
  })),
};
writeFileSync("data/trans_batam/urutan-rute.json", JSON.stringify(urutan, null, 2) + "\n");

const bergaris = urutan.koridor.filter((k) => k.garis).map((k) => k.id);
const berdraf = urutan.koridor.filter((k) => k.draf).map((k) => k.id);
console.log(
  `lapisan-rute.geojson.json: ${fitur.length} fitur. urutan-rute.json: ${urutan.koridor.length} koridor, bergaris ${bergaris.join(", ") || "-"}, draf ${berdraf.join(", ") || "-"}`,
);
