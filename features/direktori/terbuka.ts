import "server-only";
// Tempat dari data Google Maps yang dihimpun pemilik (data/tempat-google.json, dibuat tools/google/impor.py dari
// Direktori_Batam.xlsx). Keputusan pemilik 11 Nov 2026: semua tempat dipakai, baris dari data pajak tidak.
//
// Bentuknya diubah menjadi Place supaya halaman kategori, peta, pencarian, dan sitemap memakainya tanpa jalur khusus.
// Titiknya belum didatangi, jadi status koordinatnya perlu_cek_ulang: pin berongga dan "Titik ini perkiraan area".
// Tombol arah memakai tautan Google Maps tempat itu (atribut.gmaps). Rating dan jumlah ulasan hanya dipakai untuk
// tanda Rekomendasi dan urutan, tidak ditampilkan.
import rawKoreksi from "@/data/koreksi-tempat-google.json";
import raw from "@/data/tempat-google.json";
import type { Place } from "@/lib/data/schema";
import { jenisDariNama } from "./jenis";

type Mentah = {
  id: string;
  nama: string;
  kategori: Place["kategori"];
  sub: string;
  kecamatan: Place["kecamatan"];
  kelurahan: string | null;
  lat: number;
  lng: number;
  alamat: string | null;
  telepon: string | null;
  situs: string | null;
  gmaps: string | null;
  rating: number | null;
  ulasan: number | null;
  rekomendasi: boolean;
};

const DATA = raw as { sumber: { nama: string; diimpor: string }; tempat: Mentah[] };

/** Jenis asli dari Google sebelum dikoreksi: alamat halamannya pernah tayang, jadi masih harus dialihkan. */
export const SUB_MENTAH = DATA.tempat.map(({ kategori, sub }) => ({ kategori, sub }));

// Koreksi atas data Google, diperiksa satu per satu menurut nama tempatnya (1 Januari 2027): kategori atau jenis yang
// keliru ("Percetakan Grafika" tercatat sebagai masjid), dan kantor yang sudah ada di data kurasi (ganda).
type Koreksi = { id: string; nama: string; kategori?: string; sub?: string; ganda?: string };
export const KOREKSI_GOOGLE = new Map((rawKoreksi as Koreksi[]).map((k) => [k.id, k]));

function dikoreksi(t: Mentah): Mentah {
  const k = KOREKSI_GOOGLE.get(t.id);
  const kategori = (k?.kategori as Place["kategori"] | undefined) ?? t.kategori;
  return { ...t, kategori, sub: k?.sub ?? jenisDariNama(kategori, t.sub, t.nama) };
}

const SEMUA: Place[] = DATA.tempat.map(dikoreksi).map((t) => ({
  id: t.id,
  nama: t.nama,
  nama_alternatif: [],
  kategori: t.kategori,
  subkategori: t.sub,
  kecamatan: t.kecamatan,
  kelurahan: t.kelurahan,
  alamat: t.alamat,
  lat: t.lat,
  lng: t.lng,
  status_koordinat: "perlu_cek_ulang",
  catatan_koordinat: null,
  jam_layanan: null,
  kontak: { ...(t.telepon ? { telepon: t.telepon } : {}), ...(t.situs ? { website: t.situs } : {}) },
  atribut: {
    sumber_terbuka: "google",
    ...(t.gmaps ? { gmaps: t.gmaps } : {}),
    ...(t.rekomendasi ? { rekomendasi: true } : {}),
    ...(t.rating != null ? { rating_google: t.rating } : {}),
    ...(t.ulasan != null ? { ulasan_google: t.ulasan } : {}),
  },
  status_data: null,
  catatan: null,
  tag_osm: null,
  sumber_url: [],
  sumber_riset: [`google-maps-${DATA.sumber.diimpor}`],
  id_alias: [],
}));

export const TEMPAT_TERBUKA = SEMUA.filter((p) => !KOREKSI_GOOGLE.get(p.id)?.ganda);

/**
 * Kantor yang tercatat dua kali tampil sekali, dengan data kurasi. Alamat, telepon, dan titik yang kosong diisi dari data
 * Google, dan alamat halaman lamanya dialihkan lewat id_alias.
 */
export function gabungGanda(kurasi: Place[]): Place[] {
  const perKurasi = Map.groupBy(
    SEMUA.filter((p) => KOREKSI_GOOGLE.get(p.id)?.ganda),
    (p) => KOREKSI_GOOGLE.get(p.id)?.ganda as string,
  );
  return kurasi.map((p) => {
    const ganda = perKurasi.get(p.id);
    if (!ganda) return p;
    const [g] = ganda;
    const telepon = p.kontak.telepon ?? ganda.find((x) => x.kontak.telepon)?.kontak.telepon ?? null;
    return {
      ...p,
      alamat: p.alamat ?? g.alamat,
      ...(p.lat == null || p.lng == null ? { lat: g.lat, lng: g.lng, status_koordinat: g.status_koordinat } : {}),
      kontak: { ...p.kontak, telepon },
      atribut: { ...(g.atribut.gmaps ? { gmaps: g.atribut.gmaps } : {}), ...p.atribut },
      id_alias: [...p.id_alias, ...ganda.map((x) => x.id)],
    };
  });
}

/** Tempat dari data Google: tidak dibangun sebagai halaman statis dan tidak masuk daftar cek ulang admin. */
/**
 * Nama yang hanya berisi nama kawasan atau jenis tempat ("Batam", "Musholla", "Toko"). Tempatnya tetap ada, tetapi di
 * daftar ditaruh paling akhir karena namanya tidak menolong siapa pun.
 */
const KATA_UMUM =
  /^(batam( (kota|island|city|center|centre))?|(kota|pulau) batam|bengkong|batu (ampar|aji)|sekupang|nongsa|(sei|sungai) beduk|lubuk baja|sagulung|bulang|galang|belakang padang|nagoya|masjid|mus[hs]?ol+a|gereja|church|toko|warung|salon|bengkel|laundry|hotel|apotek|klinik|sekolah|kantor|atm|parkir|lapangan|taman|pasar|cafe|restoran|rumah|kost?|.{1,2}|[^,]+, kecamatan .+)$/i;
export const namaUmum = (nama: string) => KATA_UMUM.test(nama.trim());

export const adalahTerbuka = (p: Pick<Place, "atribut">) => p.atribut.sumber_terbuka === "google";
