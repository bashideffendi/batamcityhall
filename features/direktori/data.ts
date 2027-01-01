import "server-only";
import kategoriMakan from "@/data/makan/categories.json";
import { kaidahJudul } from "@/lib/judul";
import { namaRingkas } from "@/lib/nama-ringkas";
// Direktori Informasi Warga dari data/places.json. Fungsi di sini murni dan hanya dipakai di server, kecuali
// lewat route indeks.json dan pin.json yang mengirim versi ringkasnya ke browser.
//
// places.json berisi catatan penyusun di banyak kolom (alamat, jam, atribut). Datanya tidak diubah di sini:
// fungsi *Publik membersihkannya saat tampil supaya catatan kerja tidak sampai ke pembaca (pedoman 2.9).
import raw from "@/data/places.json";
import { KECAMATAN, type Place } from "@/lib/data/schema";
import { anggotaJenis, gambarJenis, kelompokJenis, LAINNYA, punyaJenis } from "./jenis";
import { adalahTerbuka, gabungGanda, namaUmum, SUB_MENTAH, TEMPAT_TERBUKA } from "./terbuka";
import { bulanDekatAngka, hariLengkap, jamBertitik, POLA_HARI, POLA_HARI_SINGKAT, tanggalIndonesia } from "@/lib/rapi-teks";

export type { Place };
export { adalahTerbuka };
/** Data kurasi lebih dulu, lalu tempat dari data Google Maps pemilik (features/direktori/terbuka.ts). */
export const TEMPAT_KURASI = gabungGanda(raw as unknown as Place[]);
export const TEMPAT: Place[] = [...TEMPAT_KURASI, ...TEMPAT_TERBUKA];
export const tempatPerId = new Map(TEMPAT.map((p) => [p.id, p]));

// Panduan dan nomor darurat merujuk id sumber lama; id_alias memetakannya ke entri gabungan.
const perAlias = new Map(TEMPAT.flatMap((p) => p.id_alias.map((a) => [a, p] as const)));
export const cariTempat = (id: string) => tempatPerId.get(id) ?? perAlias.get(id);
/** Id lama yang dialihkan ke tempat penggantinya. */
export const ID_LAMA = [...perAlias.keys()].filter((id) => !tempatPerId.has(id));

const kapital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export { kaidahJudul, kelompokJenis };

export type InfoKategori = {
  /** Kunci kategori tampilan, sekaligus dasar slug URL. */
  kategori: Place["kategori"];
  nama: string;
  keterangan: string;
  /** Kategori data yang masuk ke kategori tampilan ini. Data sumbernya tidak berubah. */
  sumber: Place["kategori"][];
};

const kat = (
  kategori: Place["kategori"],
  nama: string,
  keterangan: string,
  sumber: Place["kategori"][] = [kategori],
): InfoKategori => ({ kategori, nama, keterangan, sumber });

// Tabel 3.8. Keterangan hanya menyebut jenis tempat yang ada di data, jadi ambulans, madrasah, kelenteng, dan
// futsal belum disebut. Tambahkan bila jenisnya sudah masuk. Slug URL = kategori dengan garis bawah menjadi
// tanda hubung.
export const DAFTAR_KATEGORI: InfoKategori[] = [
  kat("keamanan_darurat", "Darurat dan Keamanan", "Polisi, pemadam kebakaran, dan SAR"),
  kat("kesehatan", "Kesehatan", "Rumah sakit, puskesmas, klinik, apotek, dan donor darah"),
  kat(
    "pemerintahan",
    "Kantor dan Layanan Publik",
    "Kantor camat dan lurah, bank, ATM, kantor pos, listrik, air, BPJS, dan KUA",
    ["pemerintahan", "layanan_publik"],
  ),
  kat("pendidikan", "Pendidikan", "Sekolah, pesantren, perguruan tinggi, dan kursus"),
  kat("perpustakaan", "Perpustakaan", "Perpustakaan umum dan komunitas"),
  kat("ibadah", "Tempat Ibadah", "Masjid, musala, gereja, pura, wihara, dan kelenteng"),
  kat("pemakaman", "Pemakaman", "Taman pemakaman umum dan makam menurut agama"),
  kat(
    "transportasi",
    "Transportasi",
    "Pelabuhan, pelantar pompong, bandara, halte, SPBU, dan pengisian kendaraan listrik",
  ),
  kat("belanja", "Belanja", "Pasar, mal, minimarket, toko bahan bangunan, toko elektronik, dan toko alat tulis"),
  kat("ruang_publik", "Ruang Publik", "Taman, alun-alun, dan bumi perkemahan"),
  kat("wisata", "Wisata", "Pantai, pulau, museum, taman hiburan, dan bioskop"),
  kat("olahraga", "Olahraga", "Lapangan, kolam renang, pusat kebugaran, lapangan golf, dan stadion"),
  kat("akomodasi", "Hotel dan Penginapan", "Hotel, resor, dan penginapan"),
  kat("jasa", "Jasa", "Bengkel, salon, binatu, servis elektronik, percetakan, penukaran valuta asing, dan ekspedisi"),
  kat("pertanahan_hukum", "Pertanahan dan Hukum", "PPAT, notaris, bantuan hukum, pengadilan, dan penilai properti"),
  kat("kuliner", "Kuliner", "Restoran, rumah makan, kafe, dan kedai"),
  kat("kampung_tua", "Kampung Tua", "Permukiman lama sebelum Batam dibangun"),
  kat("landmark", "Penanda Kota", "Jembatan, monumen, dan bangunan penanda"),
  kat("budaya", "Budaya", "Museum, cagar budaya, dan lembaga adat"),
  kat("khas_batam", "Khas Batam", "Hal yang hanya ada di Batam"),
  kat("lainnya", "Lain-lain", "Waduk, kawasan, dan tempat lain"),
];

export const slugKategori = (k: string) => k.replace(/_/g, "-");
export const kategoriDariSlug = (s: string) => DAFTAR_KATEGORI.find((k) => slugKategori(k.kategori) === s);

/** Kategori data ke kategori tampilannya: "layanan_publik" masuk ke "Kantor dan Layanan Publik". */
export const kategoriTampil = (k: string) => DAFTAR_KATEGORI.find((d) => (d.sumber as string[]).includes(k));
export const kunciTampil = (k: string) => kategoriTampil(k)?.kategori ?? k;
export const namaKategori = (k: string) => kategoriTampil(k)?.nama ?? k;

// Slug kategori yang sudah digabung tetap hidup dan dialihkan, supaya tautan lama tidak mati.
const SLUG_LAMA: Record<string, string> = { "layanan-publik": "pemerintahan" };
export const SLUG_KATEGORI_LAMA = Object.keys(SLUG_LAMA);
export const slugBaru = (s: string) => (Object.hasOwn(SLUG_LAMA, s) ? SLUG_LAMA[s] : null);

/** Lede halaman kategori. Keterangan yang sudah menyebut Batam tidak diberi "di Batam" lagi. */
export const ledeKategori = (k: InfoKategori, jumlah: number) =>
  `${k.keterangan}${k.keterangan.includes("Batam") ? "" : " di Batam"}. Ada ${jumlah.toLocaleString("id-ID")} tempat.`;

export const slugKecamatan = (k: string) => k.toLowerCase().replace(/\s+/g, "-");
export const kecamatanDariSlug = (s: string) => KECAMATAN.find((k) => slugKecamatan(k) === s);

const LABEL_SUB: Record<string, string> = {
  // Kesehatan
  rs_tipe_b: "RS Tipe B",
  rs_tipe_c: "RS Tipe C",
  rs_tipe_d: "RS Tipe D",
  rs_khusus: "RS Khusus",
  rsia_tipe_b: "RSIA Tipe B",
  rsia_tipe_c: "RSIA Tipe C",
  puskesmas_non_rawat_inap: "Puskesmas Nonrawat Inap",
  // Kantor dan layanan publik
  kua: "KUA",
  bpjs_kes: "BPJS Kesehatan",
  bpjs_tk: "BPJS Ketenagakerjaan",
  mpp: "Mal Pelayanan Publik",
  bp_batam: "BP Batam",
  bea_cukai: "Bea Cukai",
  disdukcapil: "Disdukcapil",
  dukcapil: "Dukcapil",
  disnaker: "Disnaker",
  kemenag: "Kemenag",
  kantor_pemkot: "Kantor Pemkot",
  layanan_lahan_online: "Layanan Lahan Daring",
  ptsp_lahan_perizinan: "PTSP Lahan dan Perizinan",
  umkm: "UMKM",
  // Darurat dan keamanan
  damkar: "Pemadam Kebakaran",
  polres: "Polres",
  polsek: "Polsek",
  satpol_pp: "Satpol PP",
  sar: "SAR",
  militer_tni_ad: "TNI AD",
  militer_tni_al: "TNI AL",
  militer_tni_au: "TNI AU",
  // Pendidikan
  sd: "SD",
  smp: "SMP",
  sma: "SMA",
  smk: "SMK",
  // Tempat ibadah dan pemakaman
  gereja_katolik: "Gereja Katolik",
  vihara: "Wihara",
  tpu: "TPU",
  tpu_kristen: "TPU Kristen",
  tpu_multiagama: "TPU Multiagama",
  makam_tionghoa: "Makam Tionghoa",
  // Transportasi
  spklu: "SPKLU",
  halte_trans_batam: "Halte Trans Batam",
  pelabuhan_pelni: "Pelabuhan Pelni",
  // Belanja
  buku_atk: "Buku dan ATK",
  supermarket: "Pasar Swalayan",
  hypermarket: "Hipermarket",
  pasar_pemko: "Pasar Pemko",
  // Olahraga
  badminton: "Bulu Tangkis",
  gor: "GOR",
  stadion_gor: "Stadion dan GOR",
  gym_independen: "Pusat Kebugaran Independen",
  gym_jaringan: "Pusat Kebugaran Jaringan",
  // Hotel
  hotel_bintang: "Hotel Berbintang",
  hotel_non_bintang: "Hotel Nonbintang",
  // Jasa
  money_changer: "Penukaran Valuta Asing",
  service_center: "Pusat Servis",
  service_center_ac_tv: "Pusat Servis AC dan TV",
  // Pertanahan dan hukum
  ppat: "PPAT",
  notaris_ppat: "Notaris dan PPAT",
  pejabat_lelang_kelas_ii: "Pejabat Lelang Kelas II",
  kjpp: "KJPP",
  lbh: "LBH",
  posbakum: "Posbakum",
  // Ruang publik, budaya, penanda kota, kampung tua
  alun_alun: "Alun-alun",
  pulau_sejarah_melayu: "Pulau Sejarah Melayu",
  batam_yang_hilang: "Batam yang Hilang",
  landmark_viewpoint: "Titik Pandang",
  kampung_tua_mainland: "Kampung Tua Pulau Batam",
  kampung_tua_rempang_galang: "Kampung Tua Rempang dan Galang",
  kampung_tua_rujukan: "Kampung Tua Lainnya",
  situs_kampung_lama_hinterland: "Situs Kampung Lama",
  // Kuliner: mengikuti tabel kategori Loket Makan (3.4)
  ...Object.fromEntries(kategoriMakan.map((c) => [c.id, c.name_id])),
  kuliner_seafood: "Kuliner Makanan Laut",
  // Jenis dari data Google Maps pemilik (features/direktori/terbuka.ts)
  salon_barbershop: "Salon dan Pangkas Rambut",
  laundry: "Binatu",
  percetakan: "Fotokopi dan Percetakan",
  penjahit: "Penjahit",
  optik: "Optik",
  dokter_hewan: "Dokter Hewan",
  daycare: "Penitipan Anak",
  futsal: "Futsal",
  basket: "Basket",
  tenis: "Tenis",
  voli: "Voli",
  kantor_pos: "Kantor Pos",
  polisi: "Polisi",
  notaris: "Notaris",
  restoran: "Restoran",
  rumah_makan: "Rumah Makan",
  kafe: "Kafe",
  cepat_saji: "Cepat Saji",
  kedai_kaki_lima: "Kedai Kaki Lima",
  kedai_minuman: "Kedai Minuman",
  penginapan: "Penginapan",
  resor: "Resor",
  tk_paud: "TK dan PAUD",
  slb: "SLB",
  sekolah: "Sekolah Lain",
  kursus: "Kursus dan Bimbingan Belajar",
  pesantren: "Pesantren",
  musala: "Musala",
  kelenteng: "Kelenteng",
  klinik: "Klinik",
  klinik_gigi: "Klinik Gigi",
  laboratorium: "Laboratorium Klinik",
  apotek: "Apotek",
  toserba: "Toserba",
  minimarket: "Minimarket",
  perabot_bangunan: "Perabot dan Bahan Bangunan",
  toko_elektronik: "Toko Elektronik",
  toko_olahraga: "Toko Olahraga",
  bank: "Bank",
  atm: "ATM",
  bengkel: "Bengkel dan Perawatan Kendaraan",
  spbu: "SPBU",
  taman_bermain: "Taman Bermain",
  kebun_binatang: "Kebun Binatang",
  akuarium: "Akuarium",
  cagar_alam: "Cagar Alam",
  bioskop: "Bioskop",
  galeri_seni: "Galeri Seni",
  pusat_kebugaran: "Pusat Kebugaran",
  kolam_renang: "Kolam Renang",
  lapangan: "Lapangan dan Gedung Olahraga",
  hotel: "Hotel",
  masjid: "Masjid",
  gereja: "Gereja",
  rumah_sakit: "Rumah Sakit",
  dokter: "Dokter",
  bidan: "Bidan",
  universitas: "Universitas",
  politeknik: "Politeknik",
  madrasah_diniyah: "Madrasah Diniyah dan TPQ",
  pkbm: "PKBM",
  kantor_kelurahan: "Kantor Lurah",
  kecamatan: "Kantor Camat",
  samsat: "Samsat",
  mal: "Mal",
  pasar: "Pasar",
  kawasan_ruko: "Kawasan Ruko",
  toko_bahan_makanan: "Toko Bahan Makanan",
  toko_kelontong: "Toko Kelontong",
  toko_kelontong_asia: "Toko Kelontong",
  toko_buah_dan_sayuran: "Toko Buah dan Sayuran",
  toko_pakaian: "Toko Pakaian",
  toko_sepatu: "Toko Sepatu",
  toko_perhiasan: "Toko Perhiasan",
  toko_komputer: "Toko Komputer",
  toko_ponsel: "Toko Ponsel",
  toko_mebel: "Toko Mebel",
  toko_ban: "Toko Ban",
  toko_buku: "Toko Buku",
  toko_alat_tulis: "Toko Alat Tulis",
  toko_suvenir: "Toko Suvenir",
  toko_kosmetik: "Toko Kosmetik",
  toko_parfum: "Toko Parfum",
  toko_rokok_elektrik: "Toko Rokok Elektrik",
  toko_hewan_peliharaan: "Toko Hewan Peliharaan",
  toko_suku_cadang_motor: "Toko Suku Cadang Motor",
  toko_suku_cadang_mobil: "Toko Suku Cadang Mobil",
  dealer_sepeda_motor: "Dealer Sepeda Motor",
  dealer_mobil: "Dealer Mobil",
  halte_bus: "Halte Bus",
  terminal_bus: "Terminal Bus",
  terminal_feri: "Terminal Feri",
  pelabuhan: "Pelabuhan",
  pangkalan_ojek: "Pangkalan Ojek",
  pangkalan_taksi: "Pangkalan Taksi",
  taman: "Taman",
  museum: "Museum",
  pantai: "Pantai",
  pulau: "Pulau",
  danau: "Danau",
  bukit: "Bukit",
  padel: "Padel",
  golf: "Golf",
  lapangan_sepak_bola: "Lapangan Sepak Bola",
  stadion: "Stadion",
  gedung_apartemen: "Apartemen",
  kos: "Kos",
  ekspedisi: "Ekspedisi",
  jasa_titip: "Jasa Titip",
  agen_gas_elpiji: "Agen Gas Elpiji",
  tukang_kunci: "Tukang Kunci",
  service_ac: "Servis AC",
  servis_elektronik: "Servis Elektronik",
  spa: "Spa",
  spa_pijat: "Spa dan Pijat",
  warnet: "Warnet",
  perawatan_hewan: "Perawatan Hewan",
  penyelenggara_acara: "Penyelenggara Acara",
  kolam_memancing: "Tempat Memancing",
  katering: "Katering",
};

export const slugSub = (s: string) => s.replace(/_/g, "-");

/** "kantor_pos_cabang" menjadi "Kantor Pos Cabang". Yang perlu ejaan khusus ada di LABEL_SUB. */
export function labelSub(sub: string | null): string {
  if (!sub) return "Lainnya";
  if (Object.hasOwn(LABEL_SUB, sub)) return kaidahJudul(LABEL_SUB[sub]);
  return kaidahJudul(sub.replace(/[_-]+/g, " "));
}

/** Kategori tampilan ke kategori datanya. Kunci data yang bukan kunci tampilan berdiri sendiri. */
const sumberKategori = (k: string): string[] => DAFTAR_KATEGORI.find((d) => d.kategori === k)?.sumber ?? [k];

export function tempatDiKategori(k: string): Place[] {
  const sumber = sumberKategori(k);
  // Tempat bertanda Rekomendasi lebih dulu, lalu menurut abjad. Yang namanya hanya "Batam" atau "Toko" paling akhir.
  const rek = (p: Place) => (namaUmum(p.nama) ? 2 : p.atribut.rekomendasi === true ? 0 : 1);
  return TEMPAT.filter((p) => sumber.includes(p.kategori)).sort((a, b) => rek(a) - rek(b) || a.nama.localeCompare(b.nama, "id"));
}

/** Jenis tampilan satu tempat (features/direktori/jenis.ts): "Service AC" menjadi "Servis AC dan Elektronik". */
export const jenisTempat = (p: Pick<Place, "kategori" | "subkategori">) => kelompokJenis(kunciTampil(p.kategori), p.subkategori);

/**
 * Jenis yang ditulis di samping nama tempat. Nama jenis dari Google diterjemahkan mesin dan banyak yang janggal ("Pusat
 * Saran Konsumen", "Toko Kelontong Italia"), jadi yang dipakai hanya yang ejaannya sudah diperiksa di LABEL_SUB, selebihnya
 * nama kelompoknya. Kosong bila jenisnya tidak jelas.
 */
export function labelJenis(p: Pick<Place, "kategori" | "subkategori" | "atribut">): string {
  if (!p.subkategori || p.subkategori === LAINNYA) return "";
  if (!adalahTerbuka(p) || Object.hasOwn(LABEL_SUB, p.subkategori)) return labelSub(p.subkategori);
  const j = jenisTempat(p);
  return j.id === LAINNYA ? "" : j.nama;
}

/** Judul daftar tempat serupa di halaman tempat: "Apotek Lainnya". */
export function judulSejenis(p: Place): string {
  const j = jenisTempat(p);
  return j.id === LAINNYA ? "Tempat Serupa" : `${j.nama} Lainnya`;
}

/** Halaman daftar untuk satu jenis. Jenis yang tidak punya halaman sendiri menuju kategorinya. */
export function tautanJenis(kategori: string, sub: string): string {
  const k = kunciTampil(kategori);
  const j = kelompokJenis(k, sub);
  return `/info/direktori/${slugKategori(k)}${j.id === LAINNYA ? "" : `/${slugSub(j.id)}`}`;
}

/** Tempat sejenis yang punya halaman sendiri, yang sekecamatan lebih dulu. */
export function tempatSejenis(p: Place, jumlah: number): Place[] {
  const jenis = jenisTempat(p).id;
  return TEMPAT.filter((x) => x.id !== p.id && x.kategori === p.kategori && jenisTempat(x).id === jenis && punyaHalaman(x))
    .sort((a, b) => Number(b.kecamatan === p.kecamatan) - Number(a.kecamatan === p.kecamatan) || a.nama.localeCompare(b.nama, "id"))
    .slice(0, jumlah);
}

export type Jenis = { id: string; nama: string; jumlah: number; gambar?: string };

/** Datanya tetap sepanjang server berjalan, jadi hitungan per kategori cukup sekali. */
function sekali<T>(hitung: (k: string) => T): (k: string) => T {
  const simpanan = new Map<string, T>();
  return (k) => {
    if (!simpanan.has(k)) simpanan.set(k, hitung(k));
    return simpanan.get(k) as T;
  };
}

/** Saringan jenis di satu kategori: yang terbanyak lebih dulu, Lainnya di akhir. Kosong bila kategorinya tidak dibagi. */
export const jenisDiKategori = sekali((k): Jenis[] => {
  if (!punyaJenis(k)) return [];
  const hitung = new Map<string, Jenis>();
  for (const p of tempatDiKategori(k)) {
    const j = jenisTempat(p);
    const ada = hitung.get(j.id);
    if (ada) ada.jumlah += 1;
    else hitung.set(j.id, { ...j, jumlah: 1, gambar: gambarJenis(k, j.id) });
  }
  return [...hitung.values()].sort((a, b) => Number(a.id === LAINNYA) - Number(b.id === LAINNYA) || b.jumlah - a.jumlah);
});

/** Semua jenis rinci yang pernah punya alamat di satu kategori, termasuk sebelum datanya dikoreksi. */
const subDiKategori = sekali((k) => {
  const sumber = sumberKategori(k);
  const mentah = SUB_MENTAH.filter((t) => sumber.includes(t.kategori)).map((t) => t.sub);
  const kini = tempatDiKategori(k).map((p) => p.subkategori ?? "");
  return new Set([...anggotaJenis(k), ...kini, ...mentah].map((s) => s.replace(/-/g, "_")).filter(Boolean));
});

/**
 * Alamat jenis di halaman kategori. Alamat lama yang jenisnya sudah digabung dialihkan ke halaman gabungannya, dan yang
 * kini masuk Lainnya dialihkan ke kategorinya.
 */
export function bacaJenis(k: string, slug: string): { jenis: Jenis } | { alih: string } | null {
  const sub = slug.replace(/-/g, "_");
  const isi = jenisDiKategori(k);
  const jenis = isi.find((j) => j.id === sub);
  if (jenis) return { jenis };
  const gabungan = isi.find((j) => j.id === kelompokJenis(k, sub).id && j.id !== LAINNYA);
  if (gabungan) return { alih: slugSub(gabungan.id) };
  return subDiKategori(k).has(sub) ? { alih: "" } : null;
}

/**
 * Alamat jenis lama yang dialihkan. Semuanya dibuat saat membangun situs: pengalihan yang baru dibuat Next saat
 * pertama kali dibuka mengirim alamat tujuannya dua kali, dan peramban mendarat di halaman 404.
 */
export function alamatJenisLama(): { kategori: string; sub: string }[] {
  const alamat = new Map<string, { kategori: string; sub: string }>();
  const catat = (kategori: string, sub: string) => alamat.set(`${kategori}/${sub}`, { kategori, sub });
  for (const k of DAFTAR_KATEGORI) {
    const subs = [...subDiKategori(k.kategori), ...jenisDiKategori(k.kategori).map((j) => j.id)].map(slugSub);
    for (const s of subs) {
      const isi = bacaJenis(k.kategori, s);
      if (isi && "alih" in isi) catat(slugKategori(k.kategori), s);
      for (const lama of SLUG_KATEGORI_LAMA) if (SLUG_LAMA[lama] === slugKategori(k.kategori)) catat(lama, s);
    }
  }
  return [...alamat.values()];
}

// Catatan di places.json sebagian besar catatan kerja penyusun ("seed", "laporan", "jangan tampilkan"),
// bukan teks untuk warga. Hanya yang lolos saringan ini yang boleh tampil.
const CATATAN_INTERNAL =
  /laporan|seed|riset|prosa|jangan|DPO|^\[|lintas|koordinat|brief|ringkasan|\bJSON\b|isi manual|disimpulkan|tabel|digabung|\b(di)?cek\b|sumber|\[V\]|\[A\]|wiki|sengaja|kapolsek|ikon|quest|topik sensitif|di UI|untuk layer|kartu hening|disebut-sebut|webarchive|\bentri\b|\(S\d+\)|agregator|pihak ketiga|usang|\bbasi\b|\bdata 20\d\d|\bsitus\b|go\.id|\bblog\b|konflik|rawan|belum pasti|belum diketahui/i;
const KATEGORI_TANPA_CATATAN = new Set(["kampung_tua", "lainnya", "kuliner", "akomodasi"]);

// Keterangan dalam kurung yang isinya asal data, bukan fakta: "(data 2018, perlu cek ulang)", "(Kompas 2024)".
const KURUNG_CATATAN =
  /\s*\((?:[^()]*(?:cek|sumber|menurut|wikipedia|agregator|pihak ketiga|klaim|situs|registri|nonresmi|presentasi|kompas|detik|sisparnas|travelspromo|media|daftar DPN|go\.id)[^()]*|(?!sejak\b)[^()]*\b(?:19|20)\d{2})\)/gi;

const bersihkanCatatan = (s: string) =>
  s
    .replace(/⚠️?/g, " ")
    .replace(KURUNG_CATATAN, "")
    .replace(/\s*;\s*(?:sumber lain|media)\b.*$/i, "")
    .replace(/\s*\(BP Batam\)\s*\/.*$/, "")
    .replace(/\s+/g, " ")
    .trim();

const HARI_SINGKAT_UTUH = new RegExp(`\\b(${POLA_HARI_SINGKAT})\\b`, "g");
const RENTANG_HARI = new RegExp(`\\b(${POLA_HARI})\\s*[-–]\\s*(${POLA_HARI})\\b`, "g");
const JAM_TANPA_ZONA =
  /(?<![\d.,]|Rp)((?:[01]?\d|2[0-4])\.[0-5]\d(?:—(?:[01]?\d|2[0-4])\.[0-5]\d)?)(?!\d)(?![.,]\d)(?!—\d)(?! ?WIB)/g;

export { tanggalIndonesia };

// Nomor telepon di teks bebas ("0778-322611", "0812-3456-789") bukan rentang angka: tanda hubungnya dilindungi
// supaya tidak ikut menjadi tanda pisah.
const NOMOR_TELEPON = /(?:\+62[\s-]?|\b0)\d{2,3}-\d{5,}|\b08\d{2}-\d{3,4}-\d{3,4}/g;
const PELINDUNG = "\u0001";

/** Jam, rentang, hari, dan bulan menurut pedoman 2.6: 08.00—14.00 WIB, Senin—Jumat, 30 April 2017. */
function rapikanRentang(s: string): string {
  const awal = jamBertitik(tanggalIndonesia(s).replace(NOMOR_TELEPON, (m) => m.replace(/-/g, PELINDUNG)))
    .replace(/\bSab\/libur\b/g, "Sabtu dan hari libur")
    .replace(HARI_SINGKAT_UTUH, hariLengkap);
  return bulanDekatAngka(awal)
    .replace(/Rp([\d.]+)\s*[-–]\s*(?:Rp)?([\d.]+)/g, "Rp$1—Rp$2")
    .replace(RENTANG_HARI, "$1—$2")
    .replace(/\b([Pp]agi|[Ss]ore)\s*-\s*(sore|malam)\b/g, "$1—$2")
    .replace(/(\d)\s*-\s*(\d)/g, "$1—$2")
    .replace(/\s*–\s*/g, "—")
    .replace(/\s+-\s+/g, "—")
    .replace(JAM_TANPA_ZONA, "$1 WIB")
    .replaceAll(PELINDUNG, "-");
}

/** Kata tidak baku, tanda &, dan garis miring penggabung (pedoman 2.7, 2.8). Bukan untuk nama usaha. */
const rapikanKata = (s: string) =>
  s
    .replace(/\bbooking\b/g, "pemesanan")
    .replace(/\bBooking\b/g, "Pemesanan")
    .replace(/\bvia\b/g, "lewat")
    .replace(/\bweekday\b/g, "hari kerja")
    .replace(/\bweekend\b/g, "akhir pekan")
    .replace(/\bcaf[eé](?!\p{L})/giu, "kafe")
    .replace(/\bmini gym\b/g, "pusat kebugaran mini")
    .replace(/\bgym\b/g, "pusat kebugaran")
    .replace(/\bmembership\b/g, "keanggotaan")
    .replace(/\bapp\b/g, "aplikasi")
    .replace(/\bjogging track\b/g, "jalur lari")
    .replace(/\bplayground\b/g, "taman bermain")
    .replace(/\bvilla\b/g, "vila")
    .replace(/\bpengecekan\b/g, "pemeriksaan")
    .replace(/~(\d)/g, "sekitar $1")
    .replace(/\bseafood\b/gi, "makanan laut")
    .replace(/\blegendaris\s+/gi, "")
    .replace(/\bNon Bintang\b/g, "Nonbintang")
    .replace(/\b([Nn])on[ -]([a-z])/g, "$1on$2")
    .replace(/\s*&\s*/g, " dan ")
    .replace(/\s+\/\s+/g, ", ")
    .replace(/\b([A-Za-z]{3,})\/([A-Za-z]{3,})\b/g, "$1 atau $2");

/** Teks bebas dari data: catatan dibuang, bahasanya dirapikan. Null bila yang tersisa masih catatan kerja. */
function rapikanNilai(teks: string): string | null {
  const isi = bersihkanCatatan(teks);
  if (!isi || CATATAN_INTERNAL.test(isi)) return null;
  return kapital(rapikanKata(rapikanRentang(isi)));
}

/** Jam layanan untuk pembaca. Jam mentah tetap dipakai untuk menghitung "Buka Sekarang". */
export function jamPublik(p: Pick<Place, "jam_layanan">): string | null {
  const isi = p.jam_layanan ? bersihkanCatatan(p.jam_layanan) : null;
  if (!isi || /^tidak konsisten/i.test(isi)) return null;
  return kapital(rapikanKata(rapikanRentang(isi.replace(/24\/7/g, "24 jam"))));
}

/** Alamat tanpa catatan penyusun. Nama kantor di dalamnya, misalnya "Mustari & Partners", tetap utuh. */
export function alamatPublik(p: Pick<Place, "alamat">): string | null {
  if (!p.alamat) return null;
  const isi = bersihkanCatatan(p.alamat)
    .replace(/\s*;\s*alamat [^:]*lama:.*$/i, "")
    .replace(/\s*&(?!\s*Partners)\s*/g, " dan ")
    .replace(/\s+\/\s+/g, ", ")
    .replace(/\s*–\s*/g, "—");
  return isi || null;
}

// Catatan penting yang tersaring karena bercampur catatan kerja: ditulis ulang dari catatan aslinya, tanpa fakta baru.
const CATATAN_KURASI: Record<string, string> = {
  "pub-possar":
    "Masih berstatus Pos SAR di bawah KPP Basarnas Kelas A Tanjungpinang. Peluang naik status menjadi Kantor SAR Kelas B, yang disebut pada 7 Agustus 2026, belum terjadi.",
  "pln-tiban": "Kantor baru sejak 4 Agustus 2025, pindah dari Jl. RE. Martadinata, Kawasan Industri Sekupang.",
  "tpu-seitemiang":
    "Lahan makam Kristen dipindah ke lahan baru di sebelah makam Tionghoa. Pemko mengambil alih pengelolaan dan menanggung biaya gali tutup makam di Sei Temiang, Sei Panas, dan Kavling Bagan.",
  "kua-batuaji": "Alamat KUA Batu Aji dan KUA Sagulung sama-sama tercatat di Jl. R. Suprapto.",
  "kua-sagulung": "Alamat KUA Batu Aji dan KUA Sagulung sama-sama tercatat di Jl. R. Suprapto.",
  "pem-abh-bengkong": "KPP Bengkong pindah ke Baraka Business Center mulai 8 Desember 2025.",
  "or-021": "Kemungkinan sudah tutup.",
  "welcome-to-batam":
    "Pandangan bebas ke huruf Welcome to Batam tertutup ruko atau apartemen sejak 2024. Sempat terancam pengerukan bukit pada 2014.",
};

export function catatanPublik(p: Place): string | null {
  if (Object.hasOwn(CATATAN_KURASI, p.id)) return CATATAN_KURASI[p.id];
  if (!p.catatan || KATEGORI_TANPA_CATATAN.has(p.kategori)) return null;
  return rapikanNilai(p.catatan);
}

// Daftar putih atribut. Yang tidak tercantum tidak pernah tampil: rating Google, luas lahan, id internal, tautan
// ke situs pemerintah, dan catatan penyusun tetap tersimpan di data, tetapi tidak sampai ke warga. Empat baris
// pertama mengikuti urutan tabel kartu tempat (3.8).
const ATRIBUT: Record<string, string> = {
  rawat_inap: "Rawat inap",
  melayani_bpjs: "Melayani BPJS",
  tipe: "Tipe Rumah Sakit",
  npsn: "NPSN",
  kelas_asli: "Kelas",
  tipe_museum: "Tipe Museum",
  igd_24jam: "IGD 24 Jam",
  harga: "Harga",
  catatan_harga: "Catatan harga",
  booking: "Pemesanan",
  cara_booking: "Pemesanan",
  lapangan: "Lapangan",
  jumlah_lapangan: "Lapangan",
  hole: "Hole",
  par: "Par",
  pengelola: "Pengelola",
  operator: "Operator",
  layanan: "Layanan",
  layanan_gratis: "Layanan Gratis",
  pendampingan_sidang: "Mendampingi di Sidang",
  afiliasi_dpn: "Afiliasi DPN",
  wilayah_kerja: "Wilayah Kerja",
  aplikasi: "Aplikasi",
  fasilitas: "Fasilitas",
  kapasitas: "Kapasitas",
  rute: "Rute",
  tujuan: "Tujuan",
  waktu_tempuh: "Waktu tempuh",
  koridor: "Koridor",
  jemput_bola: "Jemput bola",
  antrean_online: "Antrean daring",
  layanan_sabtu: "Layanan Sabtu",
  instansi: "Instansi di Dalamnya",
  loket_mpp: "Ada loket di MPP",
  ramah_anak: "Ramah Anak",
  parkir: "Parkir",
  waktu_terbaik: "Waktu terbaik",
  wahana: "Wahana",
  wahana_hari_kerja: "Wahana hari kerja",
  toilet: "Toilet",
  total_spklu_pln_batam: "Total SPKLU PLN Batam",
  pembayaran: "Pembayaran",
  agama_makam: "Agama",
  akses: "Akses",
  call_center: "Call Center",
  nomor_darurat: "Nomor darurat",
  diresmikan: "Diresmikan",
  tahun_berdiri: "Berdiri",
  status_cagar_budaya: "Status",
  jadwal: "Jadwal",
  ringkasan: "Ringkasan",
};
const TANPA_ATRIBUT = new Set(["kampung_tua", "lainnya", "kuliner"]);
/** Nomor (tanda hubungnya bukan rentang) dan alamat situs organisasi ditulis apa adanya. */
const NILAI_APA_ADANYA = new Set(["npsn", "call_center", "nomor_darurat", "afiliasi_dpn"]);

function teksNilai(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return v;
  if (Array.isArray(v)) {
    const isi = v
      .filter((x) => typeof x === "string" || typeof x === "number")
      .map((x) => String(x).replace(/_/g, " "));
    return isi.length ? isi.join(", ") : null;
  }
  return null;
}

export function atributPublik(p: Place): { label: string; nilai: string }[] {
  if (TANPA_ATRIBUT.has(p.kategori)) return [];
  const out: { label: string; nilai: string }[] = [];
  for (const [k, labelDasar] of Object.entries(ATRIBUT)) {
    // Baris jam buka sudah menyebutnya.
    if (k === "igd_24jam" && p.jam_layanan?.includes("IGD 24 jam")) continue;
    // Data tipe yang berbeda antarsumber ditulis sebagai dua kemungkinan, bukan dipilih salah satu.
    const kandidat = k === "tipe" && Array.isArray(p.atribut.tipe_kandidat) ? p.atribut.tipe_kandidat.join(" atau ") : null;
    const mentah = teksNilai(kandidat ?? p.atribut[k]);
    if (!mentah) continue;
    const nilai = NILAI_APA_ADANYA.has(k) ? mentah : rapikanNilai(mentah);
    const label = k === "tipe" && p.kategori !== "kesehatan" ? "Tipe" : labelDasar;
    if (nilai && !out.some((o) => o.label === label)) out.push({ label, nilai });
  }
  return out;
}

/** Kartu hanya nama dan letak umum: kampung tua, dan Rempang Eco-City sampai teks netralnya disetujui (PLAN butir 13). */
export const kartuMinimal = (p: Pick<Place, "id" | "kategori">) =>
  p.kategori === "kampung_tua" || p.id === "kawasan-rempang-eco-city";

export type Nada = "ok" | "caution" | "danger" | "info" | undefined;
export type Lencana = { teks: string; nada: Nada };

const SUB_PROFESI = new Set(["ppat", "notaris_ppat", "pejabat_lelang_kelas_ii"]);
export const adalahProfesi = (p: Pick<Place, "subkategori">) => SUB_PROFESI.has(p.subkategori ?? "");

const LABEL_STATUS: Record<string, Lencana> = {
  rencana: { teks: "Rencana, belum beroperasi", nada: "info" },
  cerita_rakyat: { teks: "Cerita Rakyat", nada: "info" },
};

/** Paling banyak satu label per tempat, dan hanya yang mengubah cara membaca kartunya. */
export function labelTempat(p: Pick<Place, "id" | "kategori" | "status_data" | "atribut">): Lencana[] {
  if (!kartuMinimal(p) && p.status_data && Object.hasOwn(LABEL_STATUS, p.status_data)) {
    return [LABEL_STATUS[p.status_data]];
  }
  if (p.atribut.lokasi_luar_batam === true) return [{ teks: "Di luar Batam", nada: "info" }];
  return p.atribut.rekomendasi === true ? [{ teks: "Rekomendasi", nada: "ok" }] : [];
}

/** Hanya untuk mode mural, yang membaca "Lokasi perkiraan" untuk menggambar pinnya. Direktori memakai labelTempat. */
export function lencana(p: Parameters<typeof labelTempat>[0] & Pick<Place, "status_koordinat">): Lencana[] {
  const out = labelTempat(p);
  return p.status_koordinat === "perlu_cek_ulang" ? [...out, { teks: "Lokasi perkiraan", nada: "info" }] : out;
}

/** Masih diimpor features/kampung-tua dan features/mural. Direktori tidak lagi menampilkan tanggal cek. */
export function teksDicek(p: Pick<Place, "atribut">): string {
  const t = p.atribut.last_verified;
  return typeof t === "string" && t ? `Dicek ${t}` : "";
}

const SITUS_PALSU = /damkarbatam\.com|disdikkotabatam\.org|disdikbatampemkot\.com/i;
export const tautanAman = (u: unknown): u is string =>
  typeof u === "string" && /^https?:\/\//.test(u) && !SITUS_PALSU.test(u);

/** Kosong bila kelurahan dan kecamatannya tidak tercatat: barisnya tidak ditampilkan. */
export const lokasiTeks = (p: Pick<Place, "kelurahan" | "kecamatan">) =>
  [p.kelurahan, p.kecamatan].filter(Boolean).join(", ");

/** Punya titik yang boleh tampil di peta. Tanpa titik, tombol "Lihat di Peta" tidak ada dan tidak ada teks pengganti. */
export const punyaTitik = (p: Pick<Place, "lat" | "lng" | "status_koordinat" | "atribut">) =>
  p.lat != null && p.lng != null && p.status_koordinat !== "perlu_diisi_user" && p.atribut.lokasi_luar_batam !== true;

/** Baris terakhir di daftar tempat. "Buka Sekarang" dihitung di browser, jadi hanya ada di Penjelajah. */
export const statusBaris = (p: Pick<Place, "atribut" | "jam_layanan">) =>
  p.atribut.igd_24jam === true ? "IGD 24 Jam" : jamPublik(p);

/**
 * Tempat yang hanya punya nama tidak mendapat halaman sendiri, cukup jadi baris di daftar (3.8). Alamat lamanya
 * dialihkan ke baris itu lewat barisDaftar, karena fitur lain masih menautkan sebagian tempat ini.
 */
export const punyaHalaman = (p: Place) =>
  kartuMinimal(p) ||
  !!alamatPublik(p) ||
  punyaTitik(p) ||
  !!jamPublik(p) ||
  kontakPublik(p).length > 0 ||
  atributPublik(p).length > 0 ||
  !!catatanPublik(p);

/**
 * Tempat yang didaftarkan ke mesin pencari (PEDOMAN butir 43). Halaman dari data terbuka hanya berisi nama dan alamat, dan
 * kartu kampung tua sudah punya halaman lengkap di /cerita/kampung-tua. Keduanya tetap bisa dibuka dan dicari di situs.
 */
export const layakDicari = (p: Place) => punyaHalaman(p) && !adalahTerbuka(p) && !kartuMinimal(p);

/** Daftar subkategori yang isinya kurang dari ini belum berguna sebagai hasil pencarian. */
export const MIN_SUB_DICARI = 10;

export const barisDaftar = (p: Pick<Place, "nama">) => `/info/direktori?q=${encodeURIComponent(p.nama)}`;

/** Koordinat perkiraan tidak dipakai untuk mengarahkan orang: yang belum pasti dicari menurut namanya. */
export function tautanArah(p: Pick<Place, "nama" | "kecamatan" | "lat" | "lng" | "status_koordinat" | "atribut">): string {
  const g = p.atribut.gmaps;
  if (typeof g === "string" && g.startsWith("https://www.google.com/maps/")) return g;
  if (p.status_koordinat === "terverifikasi" && p.lat != null && p.lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
  }
  const kata = [p.nama, p.kecamatan, "Batam"].filter(Boolean).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(kata)}`;
}

// Kata yang dicari warga tetapi tidak selalu ada di nama tempat. Hanya sinonim, bukan klaim tentang tempatnya.
const KATA_KATEGORI: Record<string, string> = {
  kesehatan: "berobat dokter sakit",
  keamanan_darurat: "darurat",
  pertanahan_hukum: "hukum",
  pemerintahan: "kantor pemerintah",
  layanan_publik: "kantor layanan",
  transportasi: "angkutan",
  akomodasi: "penginapan menginap",
  ibadah: "ibadah",
  belanja: "belanja",
  kuliner: "makan",
};
const KATA_SUB: [RegExp, string][] = [
  [/^(rs|rsia)_|^rumah_sakit/, "rumah sakit rs"],
  [/^puskesmas/, "puskesmas"],
  [/^polres|^polsek/, "polisi kantor polisi"],
  [/^damkar/, "pemadam kebakaran damkar"],
  [/^sar$/, "sar basarnas pencarian"],
  [/^kebencanaan/, "bencana bpbd"],
  [/^pertanahan/, "sertifikat tanah bpn"],
  [/^ppat|^notaris/, "sertifikat tanah akta jual beli notaris ppat"],
  [/^lbh|^posbakum|^organisasi_advokat/, "bantuan hukum pengacara advokat"],
  [/^dukcapil|^disdukcapil/, "ktp kk akta dukcapil"],
  [/^imigrasi/, "paspor imigrasi"],
  [/^samsat/, "stnk bpkb pajak kendaraan samsat"],
  [/^kantor_pajak|^pajak_daerah/, "pajak npwp"],
  [/^money_changer/, "tukar uang valas"],
  [/^kantor_pos/, "pos surat paket"],
  [/^kua$/, "nikah kua"],
  [/^apotek$/, "apotek obat"],
  [/^klinik/, "klinik dokter berobat"],
  [/^spbu$/, "spbu pom bensin bbm pertalite"],
  [/^bengkel$/, "bengkel servis motor mobil tambal ban"],
  [/^(bank|atm)$/, "bank atm tarik tunai"],
  [/^minimarket$/, "minimarket indomaret alfamart"],
  [/^kafe$/, "kafe kopi ngopi"],
  [/^(restoran|rumah_makan|cepat_saji|kedai_kaki_lima)$/, "makan resto warung"],
  [/^(penginapan|resor)$/, "penginapan homestay menginap"],
  [/^(tk_paud|sekolah|kursus|pesantren|slb)$/, "sekolah belajar"],
  [/^musala$/, "musala salat"],
  [/^bioskop$/, "bioskop nonton film xxi"],
];

function kataKunci(p: Place): string {
  const sub = p.subkategori ?? "";
  const dariSub = KATA_SUB.filter(([pola]) => pola.test(sub)).map(([, kata]) => kata);
  return [
    Object.hasOwn(KATA_KATEGORI, p.kategori) ? KATA_KATEGORI[p.kategori] : "",
    ...dariSub,
    p.atribut.igd_24jam === true ? "igd ugd ambulans gawat darurat" : "",
    ...(Array.isArray(p.atribut.subcategory) ? p.atribut.subcategory : []),
  ]
    .filter(Boolean)
    .join(" ");
}

/** Menu andalan tempat makan pilihan, satu per satu: "Mi lendir, nasi kari" → ["Mi Lendir", "Nasi Kari"]. */
function menuAndalan(p: Place): string[] | undefined {
  const { signature } = p.atribut;
  if (typeof signature !== "string") return undefined;
  const menu = signature.split(/,\s*/).filter(Boolean).map((m) => kaidahJudul(m));
  return menu.length ? menu : undefined;
}

/** Baris ringkas untuk pencarian di browser. Tidak memuat atribut, jadi rating tidak ikut terkirim. */
export function barisIndeks(p: Place) {
  return {
    id: p.id,
    nama: p.nama,
    alt: p.nama_alternatif,
    /** Kategori tampilan, bukan kategori data. */
    k: kunciTampil(p.kategori),
    s: p.subkategori,
    sl: labelJenis(p),
    c: p.kecamatan,
    l: p.kelurahan,
    /** Jam mentah, untuk menghitung "Buka Sekarang". */
    j: p.jam_layanan,
    /** Jam yang sudah dirapikan, untuk ditampilkan. */
    jt: jamPublik(p),
    /** IGD 24 jam. */
    i: p.atribut.igd_24jam === true,
    /** Punya halaman sendiri. */
    h: punyaHalaman(p),
    /** Kata pencarian tambahan. */
    kk: kataKunci(p),
    /** Menu andalan, hanya tempat makan pilihan. Supaya nama masakan bisa dicari. */
    m: menuAndalan(p),
  };
}
export type BarisIndeks = ReturnType<typeof barisIndeks>;

/** Satu baris di halaman kategori. Kunci yang kosong tidak ditulis supaya berkasnya kecil. */
export type BarisTempat = {
  id: string;
  /** nama yang sudah diringkas */
  n: string;
  /** jenis, lokasi, dan catatan, sudah disambung titik tengah */
  m: string;
  /** jenis tampilan (features/direktori/jenis.ts) */
  g: string;
  c?: string;
  /** jam buka atau IGD 24 Jam */
  s?: string;
  igd?: 1;
  tel?: string;
  /** tidak punya halaman sendiri */
  h0?: 1;
  /** kata lain untuk mencarinya */
  a?: string;
  y?: number;
  x?: number;
  /** titiknya perkiraan */
  p?: 1;
};

export function barisTempat(p: Place): BarisTempat {
  const catatan = labelTempat(p).map((l) => l.teks);
  const telepon = kontakPublik(p).find((k) => k.label === "Telepon" && k.href);
  const status = statusBaris(p);
  const alt = [...p.nama_alternatif, namaRingkas(p.nama) === p.nama ? "" : p.nama].filter(Boolean).join(" ");
  return {
    id: p.id,
    n: namaRingkas(p.nama),
    m: [labelJenis(p), lokasiTeks(p), ...catatan].filter(Boolean).join(" · "),
    g: jenisTempat(p).id,
    ...(p.kecamatan ? { c: p.kecamatan } : {}),
    ...(status ? { s: status } : {}),
    ...(p.atribut.igd_24jam === true ? { igd: 1 as const } : {}),
    ...(telepon ? { tel: telepon.teks } : {}),
    ...(punyaHalaman(p) ? {} : { h0: 1 as const }),
    ...(alt ? { a: alt } : {}),
    ...(punyaTitik(p) ? { y: bulat(p.lat as number), x: bulat(p.lng as number) } : {}),
    ...(punyaTitik(p) && p.status_koordinat !== "terverifikasi" ? { p: 1 as const } : {}),
  };
}

const bulat = (n: number) => Math.round(n * 1e5) / 1e5;

/** Isi halaman kategori: Rekomendasi lebih dulu, lalu IGD 24 jam, lalu abjad. */
export const barisKategori = sekali((k): BarisTempat[] =>
  [...tempatDiKategori(k)].sort((a, b) => Number(b.atribut.igd_24jam === true) - Number(a.atribut.igd_24jam === true)).map(barisTempat),
);

export type Pin = {
  id: string;
  nama: string;
  k: string;
  sl: string;
  s: string | null;
  lat: number;
  lng: number;
  perkiraan: boolean;
  lokasi: string;
  alamat: string | null;
  jam: string | null;
  lencana: Lencana[];
  /** tempat lain di koordinat yang persis sama */
  lain: { id: string; nama: string }[];
};

/**
 * Pin peta: hanya tempat berkoordinat, tanpa tempat di luar Batam (research/05, prompt bagian 1). Beberapa
 * tempat di satu titik, mis. kompleks kamp Galang, jadi satu pin, bukan lima pin bertumpuk.
 */
export function daftarPin(sumber: Place[] = TEMPAT): Pin[] {
  const perTitik = new Map<string, Pin>();
  for (const p of sumber) {
    if (!punyaTitik(p)) continue;
    const kunci = `${p.lat},${p.lng}`;
    const ada = perTitik.get(kunci);
    if (ada) {
      ada.lain.push({ id: p.id, nama: p.nama });
      continue;
    }
    perTitik.set(kunci, {
      id: p.id,
      nama: p.nama,
      k: p.kategori,
      sl: labelJenis(p),
      s: p.subkategori,
      lat: p.lat as number,
      lng: p.lng as number,
      perkiraan: p.status_koordinat !== "terverifikasi",
      lokasi: lokasiTeks(p),
      alamat: alamatPublik(p),
      jam: jamPublik(p),
      lencana: labelTempat(p),
      lain: [],
    });
  }
  return [...perTitik.values()];
}

const hanyaAngka = (s: string) => s.replace(/\D/g, "");
const SITUS_PEMERINTAH = /\.go\.id\b/i;
const NOMOR_PONSEL = /^(\+?62|0)\s*8/;

/**
 * Kontak tampil apa adanya; tautan hanya kalau isinya memang satu nomor atau alamat. Alamat dan situs pemerintah
 * tidak ditampilkan (2.9). Nomor ponsel di tempat makan disembunyikan sampai pemiliknya dipastikan (8.3).
 */
export function kontakPublik(p: Pick<Place, "kontak" | "kategori">): { label: string; teks: string; href: string | null }[] {
  const out: { label: string; teks: string; href: string | null }[] = [];
  const { telepon, whatsapp, email, website } = p.kontak;
  if (typeof telepon === "string" && telepon && !(p.kategori === "kuliner" && NOMOR_PONSEL.test(telepon))) {
    const teks = telepon.replace(/\s*\(halaman kontak resmi\)/i, "");
    const satu = /^[+\d\s()-]+$/.test(teks);
    out.push({ label: "Telepon", teks, href: satu ? `tel:${teks.replace(/[^+\d]/g, "")}` : null });
  }
  if (typeof whatsapp === "string" && whatsapp) {
    const satu = /^[+\d\s()-]+$/.test(whatsapp);
    const nomor = hanyaAngka(whatsapp).replace(/^0/, "62");
    out.push({ label: "WhatsApp", teks: whatsapp, href: satu ? `https://wa.me/${nomor}` : null });
  }
  if (typeof email === "string" && email && !SITUS_PEMERINTAH.test(email)) {
    out.push({ label: "Email", teks: email, href: `mailto:${email}` });
  }
  if (typeof website === "string" && website && !SITUS_PEMERINTAH.test(website)) {
    const url = /^https?:\/\//.test(website) ? website : `https://${website}`;
    if (tautanAman(url)) out.push({ label: "Situs", teks: website.replace(/^https?:\/\//, ""), href: url });
  }
  return out;
}
