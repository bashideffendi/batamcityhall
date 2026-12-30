// ---------------------------------------------------------------------------
// CCTV lalu lintas Kota Batam — 28 kamera, stream HLS publik tanpa autentikasi.
//
// KENAPA ADA DI SINI
// Semua layer lain di app ini (radar, PSI, angin, hujan, UV) adalah data
// SINGAPURA yang dipakai sebagai PROKSI buat Batam. Kamera ini satu-satunya
// sumber yang benar-benar merekam Batam — jadi fungsinya verifikasi: radar
// bilang ada echo di Batam Center, buka kamera, lihat jalannya basah atau nggak.
//
// DISIPLIN BANDWIDTH (jangan dilanggar)
// Satu segmen HLS ≈ 3 MB / 10 detik → ~2,4 Mbit/s, atau ~1 GB per jam per
// penonton. Yang nanggung server sumber, bukan server kita. Makanya:
//   - nggak ada grid, nggak ada autoplay, nggak ada prefetch SEGMEN video;
//   - boleh: SATU playlist teks (~250 B) kamera yang sedang dibuka, buat ngecek
//     kameranya hidup sebelum player narik video (lihat checkCam);
//   - cuma SATU stream hidup dalam satu waktu, dan cuma sesudah user klik pin;
//   - player wajib di-destroy pas ditutup + berhenti narik saat tab disembunyikan
//     (lihat components/CctvPlayer.tsx).
// Kalau nanti mau bikin mode "tembok kamera", jangan — itu bakal mukul server
// instansi yang nggak pernah setuju jadi CDN kita.
//
// ARMADA SERING MATI (dicek 2026-11-08: 19 hidup, 8 mati ENDLIST, 1 beku sejak Jun)
// Statusnya berubah-ubah (sambau1 mati 19 Sep, hidup lagi 26 Sep), jadi JANGAN
// di-hardcode. Server memeriksa semua playlist paling sering tiap 5 menit
// (app/api/cctv-status), dan pemutar memeriksa lagi saat kamera dibuka.
// Audit ulang dari laptop: scripts/cctv-audit.sh.
//
// PLAYLIST PEMKO HANYA 2 POTONGAN (dicek 2026-11-08), nama potongan berputar stream0..9.
// Aturan HLS meminta pemain mulai minimal 3 potongan dari ujung siaran, jadi pemutar bawaan
// Safari di iPhone sering gagal. Lihat urutanJalur.
//
// CATATAN KOORDINAT
// Sumbernya NGGAK menyediakan lat/lng sama sekali. Titik di bawah hasil
// geocoding sendiri (Nominatim + Overpass/OSM, 2026-09-07), BUKAN data resmi:
//   - precision "exact"  = ketemu POI bernama yang persis cocok;
//   - precision "approx" = jatuh ke titik acuan terdekat / centroid kelurahan,
//                          bisa meleset ratusan meter — ditandai di UI;
//   - dipastikan manual  = 3 titik yang nggak ada di OSM, dicek satu-satu di
//                          Google Maps (2026-09-07) lalu di-cross-check plus code
//                          vs koordinat hasil resolve tautan — cocok ~1 m.
// Beberapa kamera memang berbagi satu titik (dua kamera di simpang yang sama,
// beda arah hadap). Itu DISENGAJA — pin-nya dikipas otomatis pas render biar
// dua-duanya tetap bisa diklik; datanya tetap titik aslinya. Lihat CctvLayer.
// ---------------------------------------------------------------------------
import { CCTV_HOST } from "./sources";

export type Cam = {
  slug: string;
  name: string;
  /** kecamatan — dicocokkan dengan batas BIG edisi Juni 2026 (data/kecamatan-kepri.geojson) */
  area: string;
  lat?: number;
  lng?: number;
  /** true = titik acuan terdekat, bukan posisi kamera persis. */
  approx?: boolean;
};

/** Kredit sumber. Ganti/kosongkan di sini kalau kebijakannya berubah. */
export const CCTV_CREDIT = "CCTV Pemerintah Kota Batam";

export { CCTV_HOST };
export const streamUrl = (slug: string) => `${CCTV_HOST}/cctv/${slug}/stream.m3u8`;

/**
 * Pemakaian data berbeda jauh antarkamera: 0,2 sampai 9 MB per potongan 10 detik (dicek 2026-11-08), jadi
 * sekitar 1 sampai 56 MB per menit. Angka per kamera dihitung server dari ukuran potongan terakhir
 * (app/api/cctv-status) dan pemutar dari potongan yang benar-benar diunduh.
 */
export const mbPerMenit = (byte: number, detik: number): number | null =>
  byte > 0 && detik > 0 ? (byte / 1e6) * (60 / detik) : null;
/** Dibulatkan, paling kecil 1 MB supaya tidak terbaca gratis. */
export const angkaMb = (mb: number) => Math.max(1, Math.round(mb));
/** "Sekitar 24 MB per menit". */
export const teksMbPerMenit = (mb: number) => `Sekitar ${angkaMb(mb)} MB per menit`;

/** Potongan terakhir di playlist beserta durasinya. */
export function potonganTerakhir(teks: string): { nama: string; detik: number } | null {
  const baris = teks.split(/\r?\n/).map((b) => b.trim());
  for (let i = baris.length - 1; i > 0; i--) {
    if (!baris[i] || baris[i].startsWith("#")) continue;
    const m = /^#EXTINF:([\d.]+)/.exec(baris[i - 1]);
    return m ? { nama: baris[i], detik: Number(m[1]) } : null;
  }
  return null;
}

export type CamCheck = {
  /**
   * ok     = playlist hidup & segar
   * mati   = playlist ditutup (#EXT-X-ENDLIST) — server berhenti menyiarkan
   * beku   = playlist tidak di-update > 10 menit (rekaman lama akan diputar sebagai "Langsung")
   * hilang = 404
   * server = 5xx (gangguan di server sumber; kamera belum tentu mati)
   * diam   = timeout / offline — TIDAK memvonis kamera
   */
  verdict: "ok" | "mati" | "beku" | "hilang" | "server" | "diam";
  /** Last-Modified playlist (ms epoch) kalau ada. */
  lastSeen: number | null;
};

const FROZEN_MS = 10 * 60 * 1000;

/** Status satu kamera dari server: vonis playlist dan perkiraan pemakaian data. */
export type StatusKamera = CamCheck & { mbPerMenit: number | null };
export type JawabanStatusKamera = { diperiksa: string; kamera: Record<string, StatusKamera> };

/** Vonis yang berarti kamera memang tidak menyiarkan, bukan sekadar gagal dihubungi. */
export const kameraTidakAktif = (v: CamCheck["verdict"]) => v === "mati" || v === "beku" || v === "hilang";

/** Vonis dari jawaban playlist. Dipakai pemutar (checkCam) dan pemeriksa status di server. */
export function vonisPlaylist(status: number, teks: string, lastModified: string | null, sekarang = Date.now()): CamCheck {
  if (status === 404) return { verdict: "hilang", lastSeen: null };
  if (status >= 500) return { verdict: "server", lastSeen: null };
  if (status < 200 || status >= 300) return { verdict: "diam", lastSeen: null };
  const parsed = lastModified ? Date.parse(lastModified) : NaN;
  const lastSeen = Number.isNaN(parsed) ? null : parsed;
  if (teks.includes("#EXT-X-ENDLIST")) return { verdict: "mati", lastSeen };
  if (lastSeen !== null && sekarang - lastSeen > FROZEN_MS) return { verdict: "beku", lastSeen };
  return { verdict: "ok", lastSeen };
}

export type Jalur = "hls.js" | "bawaan";

/**
 * Urutan pemutar yang dicoba. hls.js lebih dulu bila didukung, termasuk iPhone iOS 17.1 ke atas lewat
 * ManagedMediaSource: pemutar bawaan Safari tidak bisa memutar H.265 dalam .ts (Apple mewajibkan fMP4) dan
 * rawan gagal pada playlist Pemko yang hanya 2 potongan. Pemutar bawaan menjadi cadangan bila hls.js gagal
 * sebelum siaran tayang, dan jalur satu-satunya di iPhone lama.
 */
export function urutanJalur(hlsOk: boolean, bawaanOk: boolean): Jalur[] {
  const urutan: Jalur[] = [];
  if (hlsOk) urutan.push("hls.js");
  if (bawaanOk) urutan.push("bawaan");
  return urutan;
}

/**
 * Cek kesehatan kamera dari playlist-nya SEBELUM player menarik video: satu GET
 * ~250 B. Semua vonis di sini pasti (ENDLIST) atau pakai toleransi longgar
 * (Last-Modified vs jam HP, 10 menit) — kamera beku di data nyata tertinggal
 * berhari-hari sampai berbulan-bulan.
 */
export async function checkCam(slug: string, signal?: AbortSignal): Promise<CamCheck> {
  try {
    const res = await fetch(streamUrl(slug), { cache: "no-store", signal });
    return vonisPlaylist(res.status, res.ok ? await res.text() : "", res.headers.get("last-modified"));
  } catch {
    return { verdict: "diam", lastSeen: null };
  }
}

// hls.js build PENUH — JANGAN ganti ke "hls.js/light": build light membuang parser
// HEVC-dalam-MPEG-TS, padahal sebagian kamera Pemko menyiarkan H.265 (dicek 2026-11-08:
// dprd, southgate, madanipancuran, sukajadi2, sambau1, danganom1, danganom3). Dengan build
// light, kamera itu gagal total walau browsernya mendukung HEVC. Dimuat sekali, dibagi RadarMap (pemanasan
// saat masuk mode CCTV) dan CctvPlayer.
let hlsPromise: Promise<typeof import("hls.js")> | null = null;
export function loadHls() {
  hlsPromise ??= import("hls.js").catch((e) => {
    hlsPromise = null;
    throw e;
  });
  return hlsPromise;
}

export const CAMS: Cam[] = [
  // — Batam Kota / pusat pemerintahan —
  { slug: "atap", name: "Atap Kantor Wali Kota", area: "Batam Kota", lat: 1.128007, lng: 104.055145 },
  { slug: "dprd", name: "Depan Kantor DPRD", area: "Batam Kota", lat: 1.127229, lng: 104.055723 },
  { slug: "kejaksaanbi", name: "Simpang BI", area: "Batam Kota", lat: 1.127472, lng: 104.057287 },
  { slug: "southgate", name: "Gerbang Selatan Engku Putri", area: "Batam Kota", lat: 1.12707, lng: 104.054529 },
  { slug: "gerutara", name: "Gerbang Utara Engku Putri", area: "Batam Kota", lat: 1.129769, lng: 104.054524 },
  { slug: "madanipancuran", name: "Bundaran Madani Pancuran", area: "Batam Kota", lat: 1.134103, lng: 104.043194 },
  { slug: "madaniseipanas", name: "Bundaran Madani Arah Sei Panas", area: "Batam Kota", lat: 1.134087, lng: 104.043188 },
  { slug: "simpkuda1", name: "Simpang Kuda", area: "Batam Kota", lat: 1.136241, lng: 104.027101 },
  { slug: "sukajadi2", name: "Depan Perumahan Sukajadi", area: "Batam Kota", lat: 1.112357, lng: 104.024184 },
  { slug: "casablanca2", name: "Simpang Casablanca", area: "Batam Kota", lat: 1.122342, lng: 104.015657 },

  // — Lubuk Baja / Jodoh–Nagoya —
  { slug: "cobaan", name: "Nagoya Plaza", area: "Lubuk Baja", lat: 1.14511, lng: 104.011262 },
  { slug: "pasarjodoh2", name: "Depan Pasar Jodoh", area: "Batu Ampar", lat: 1.147778, lng: 104.003369 },

  // — Sekupang / Tiban —
  { slug: "sekupang", name: "Pelabuhan Sekupang", area: "Sekupang", lat: 1.126367, lng: 103.927583 },
  { slug: "seiladi2", name: "Simpang Sei Ladi", area: "Sekupang", lat: 1.10806, lng: 104.004697 },
  { slug: "pura1", name: "Depan Pura Sei Ladi", area: "Sekupang", lat: 1.112788, lng: 104.003391 },
  { slug: "matakucing1", name: "Mata Kucing", area: "Batu Aji", lat: 1.08345, lng: 103.972032 },
  // Titik = centroid perumahan Delta Villa (reverse-geocode), ±240 m dari jalan yang
  // difilmkan (Jl. Pangeran Diponegoro) → ditandai perkiraan (audit 2026-09).
  { slug: "delta2", name: "Depan Delta Villa Arah Mata Kucing", area: "Sekupang", lat: 1.100563, lng: 103.959355 },
  { slug: "southlink1", name: "Tanjakan Southlink", area: "Sekupang", lat: 1.110245, lng: 103.99629 },
  { slug: "ptzsouthlink", name: "Tanjakan Southlink (PTZ)", area: "Sekupang", lat: 1.110245, lng: 103.99629 },

  // — Batu Aji / Sagulung —
  { slug: "batuaji", name: "Depan SP Plaza Batu Aji", area: "Batu Aji", lat: 1.042745, lng: 103.981783 },

  // — Nongsa —
  // Titik dipastikan manual (2026-09-07). Dulu pakai centroid kelurahan Sambau
  // (1.154257, 104.100716) — meleset ~1,9 km. Dua kamera ini satu pertigaan.
  { slug: "sambau1", name: "Pertigaan Sambau 1", area: "Nongsa", lat: 1.166642, lng: 104.112874 },
  { slug: "sambau2", name: "Pertigaan Sambau 2", area: "Nongsa", lat: 1.166642, lng: 104.112874 },
  { slug: "punggur1", name: "Pelabuhan Punggur", area: "Nongsa", lat: 1.036658, lng: 104.132615 },

  // — Titik dipastikan manual lewat Google Maps (2026-09-07) —
  // Ketiganya nggak ketemu di Nominatim/Overpass, jadi diverifikasi di lapangan-peta.
  { slug: "engkuhamidah1", name: "Engku Hamidah", area: "Batam Kota", lat: 1.125152, lng: 104.026701 },
  { slug: "danganom1", name: "Taman Dang Anom", area: "Batam Kota", lat: 1.121339, lng: 104.020082 },
  { slug: "danganom3", name: "Taman Dang Anom Arah Jalan", area: "Batam Kota", lat: 1.121339, lng: 104.020082 },
  // CATATAN: slug bilang "batuaji" tapi lokasinya BUKAN Kec. Batu Aji. "damkar" =
  // pemadam kebakaran, di sebelah Stadion Temenggung. Menurut batas kecamatan BIG edisi Juni
  // 2026 (dicek 2026-09-28) titik ini masuk Kec. Batam Kota (batas Satu Data Batam menaruhnya
  // di Sei Beduk — dua sumber resmi berbeda di sini; app memakai BIG).
  // "Arah Batu Aji" di nama = arah hadap.
  { slug: "batuajidamkar1", name: "Depan Stadion Temenggung", area: "Batam Kota", lat: 1.087781, lng: 104.033646 },
  { slug: "batuajidamkar3", name: "Depan Stadion Temenggung Arah Batu Aji", area: "Batam Kota", lat: 1.087781, lng: 104.033646 },
];

/** Kamera yang punya koordinat → dipasang sebagai pin di peta. */
export const MAPPED_CAMS = CAMS.filter((c) => c.lat != null && c.lng != null);

/** Kamera tanpa koordinat → bagian "Belum Ada di Peta" di Daftar, tetap bisa dibuka. */
export const UNMAPPED_CAMS = CAMS.filter((c) => c.lat == null || c.lng == null);

/** Tiga kamera hidup yang paling dekat, untuk pindah kamera tanpa menutup pemutar. */
export function kameraDekat(cam: Cam, mati: ReadonlyMap<string, unknown>, n = 3): Cam[] {
  if (cam.lat == null || cam.lng == null) return [];
  const jarak = (c: Cam) => Math.hypot((c.lat as number) - (cam.lat as number), (c.lng as number) - (cam.lng as number));
  return MAPPED_CAMS.filter((c) => c.slug !== cam.slug && !mati.has(c.slug))
    .sort((a, b) => jarak(a) - jarak(b))
    .slice(0, n);
}

export const findCam = (slug: string | null | undefined) =>
  slug ? CAMS.find((c) => c.slug === slug) ?? null : null;
