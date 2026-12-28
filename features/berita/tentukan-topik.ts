// Topik berita ditentukan dari kata di judulnya, tanpa memanggil layanan lain. Judul yang tidak cocok dengan
// topik mana pun masuk Topik Lain, bukan ditebak. Diuji pada 85 judul asli yang tidak dipakai menyusun aturannya
// (29 Des 2026): 73 tepat sebelum tujuh kata ditambahkan dari kesalahannya. Bila sebuah judul salah tempat, tulis
// tautannya di data/berita/koreksi-topik.json: { "https://…": "peristiwa" }.
import koreksiRaw from "@/data/berita/koreksi-topik.json";
import type { IdTopik } from "./topik";

export const KOREKSI_TOPIK = koreksiRaw as Record<string, IdTopik>;

// Kata utuh. Tiap entri boleh memuat pola kecil: "banjir\\w*" menangkap "banjirnya".
const pola = (...kata: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${kata.join("|")})(?![\\p{L}\\p{N}])`, "giu");

type Aturan = { topik: IdTopik; bobot: number; pola: RegExp; /** Dihitung sekali, berapa pun kata yang cocok. */ sekali?: boolean };

const ATURAN: Aturan[] = [
  {
    topik: "peristiwa",
    bobot: 3,
    pola: pola(
      "(?:ke|ter)bakar(?:an)?", "pembunuh\\w*", "dibunuh", "tewas", "meninggal(?: dunia)?", "tragedi", "jenazah", "mayat", "tersangka", "terdakwa",
      "curanmor", "(?:pen)?jambret\\w*", "residivis", "modus", "akun palsu", "diserang", "balpres", "(?:pen)?curi(?:an)?", "dicuri", "perampok\\w*", "begal", "sindikat", "narkoba", "sabu", "ganja", "penipu\\w*", "korupsi", "pungli",
      "kecelakaan", "tabrak\\w*", "ditabrak", "tenggelam", "terbalik", "hilang", "menghilang", "kritis", "(?:pen)?cabul\\w*", "kekerasan", "penganiaya\\w*",
      "penyelundup\\w*", "diselundupkan", "ilegal", "perdagangan orang", "tppo", "ditangkap", "tangkap", "diringkus", "ringkus", "bongkar", "gagalkan", "digerebek",
      "eutanasia", "euthanasia", "suntik mati", "sidang", "vonis", "divonis", "dituntut", "pengadilan", "pn", "kejari", "kejati", "jaksa",
      "penyidik", "penggusuran", "gusuran", "digusur", "bentrok", "ledakan", "meledak", "evakuasi", "terjatuh",
    ),
  },
  { topik: "peristiwa", bobot: 2, sekali: true, pola: pola("polisi", "polda", "polres\\w*", "polsek", "bareskrim", "basarnas", "tim sar", "damkar", "ditemukan", "diamankan") },
  {
    topik: "transportasi",
    bobot: 3,
    pola: pola(
      "penumpang", "pelabuhan", "feri", "ferry", "kapal", "bandara", "hang nadim", "penerbangan", "maskapai", "lion air", "garuda indonesia", "citilink", "batik air",
      "super air jet", "airasia", "rute", "pelni", "km kelud", "asdp", "roro", "ro-ro", "trip", "lalu lintas", "lalin", "macet", "kemacetan", "trans batam", "bus", "taksi",
      "ojek", "ojol", "tol", "jembatan", "flyover", "transportasi", "autogate", "dermaga", "tiket", "mudik", "arus balik", "parkir", "pelebaran jalan", "lrt",
    ),
  },
  {
    topik: "lingkungan",
    bobot: 3,
    pola: pola(
      "banjir", "rob", "hujan", "cuaca", "bmkg", "gelombang", "longsor\\w*", "lumpur", "sampah", "tps", "tpa", "mangrove", "bakau", "limbah", "pencemaran", "tercemar",
      "nelayan", "pasang laut", "air laut", "pesisir", "bpbd", "bencana", "gempa", "karhutla", "angin kencang", "puting beliung", "pohon tumbang", "reklamasi",
      "terumbu", "satwa", "hutan", "penghijauan", "lingkungan hidup", "kekeringan", "tumpahan minyak", "petir",
    ),
  },
  {
    topik: "ekonomi",
    bobot: 3,
    pola: pola(
      "investasi", "investor", "penanaman modal", "pma", "industri", "kek", "ftz", "ekonomi", "harga", "inflasi", "ekspor", "impor", "umkm", "sembako", "pasar", "pedagang",
      "umk", "ump", "upah", "buruh", "phk", "lowongan", "tenaga kerja", "loker", "job fair", "bisnis", "usaha", "pengusaha", "kadin", "apindo", "tambang", "penambang\\w*", "kuarsa", "data center",
      "wisatawan", "wisman", "pariwisata", "hotel", "okupansi", "properti", "perumahan", "saham", "bank", "kredit", "bbm", "swalayan", "kedaluwarsa", "mice", "elpiji", "lpg", "pangan", "beras", "buka cabang", "galangan",
    ),
  },
  {
    topik: "budaya",
    bobot: 3,
    pola: pola(
      "budaya", "kebudayaan", "bersejarah", "sejarah", "seni", "seniman", "tari", "tarian", "kolosal", "festival", "konser", "film", "musik", "pantun", "melayu", "adat", "paguyuban",
      "museum", "cagar budaya", "hjb", "hari jadi", "raja (?:isa|ali|usman|haji)", "nong isa", "usia ke-\\d+", "kenduri", "karnaval", "pawai", "pameran", "natal", "imlek", "cap go meh", "batik",
      "waisak", "nyepi", "maulid", "ramadan", "ramadhan", "idulfitri", "iduladha", "mtq", "mui", "ulama", "malam tahun baru", "toleransi",
    ),
  },
  {
    topik: "lain",
    bobot: 4,
    pola: pola("piala", "juara", "medali", "pon", "kontingen", "atlet", "sepak bola", "sepakbola", "futsal", "turnamen", "kejuaraan", "popda", "porprov", "liga", "\\w+ fc", "fc \\w+", "bersepeda", "gowes", "berlari", "fun run"),
  },
  {
    topik: "kota",
    bobot: 3,
    pola: pola(
      "apbd", "anggaran", "belanja pegawai", "paripurna", "dprd", "kepala dinas", "rotasi", "mutasi", "dilantik", "lantik", "deputi", "pilkada", "pemilu", "kpu", "bawaslu",
      "asn", "pppk", "cpns", "musrenbang", "gangguan air", "air bersih", "air 24 jam", "listrik", "pojok baca", "perpustakaan", "sekolah", "puskesmas", "rsud", "bansos", "bantuan", "layanan publik", "pelayanan publik", "disdukcapil", "ktp",
    ),
  },
  { topik: "kota", bobot: 6, sekali: true, pola: pola("perda", "ranperda", "peraturan daerah") },
  // Kata yang sering dipakai kiasan atau nama ("Matra Laut"): hanya menang bila tidak ada petunjuk lain.
  { topik: "lingkungan", bobot: 1, sekali: true, pola: pola("laut") },
  {
    topik: "kota",
    bobot: 1,
    sekali: true,
    pola: pola(
      "amsakar", "li claudia", "wali kota", "wakil wali kota", "walikota", "gubernur", "wagub", "ansar", "pemko", "pemkot", "pemprov", "pemkab", "pemerintah", "pemerintahan", "bp batam",
      "bupati", "sekda", "dinas", "kecamatan", "kelurahan", "camat", "lurah", "warga", "pkk", "tp-pkk", "pembangunan",
    ),
  },
];

/** Bila nilainya sama, urutan ini yang menentukan. */
const DAHULU: IdTopik[] = ["lain", "peristiwa", "transportasi", "lingkungan", "ekonomi", "budaya", "kota"];

export function topikBerita(judul: string, tautan?: string): IdTopik {
  const koreksi = tautan ? KOREKSI_TOPIK[tautan] : undefined;
  if (koreksi) return koreksi;
  const nilai = new Map<IdTopik, number>();
  for (const a of ATURAN) {
    const cocok = new Set((judul.match(a.pola) ?? []).map((k) => k.toLowerCase())).size;
    if (cocok) nilai.set(a.topik, (nilai.get(a.topik) ?? 0) + a.bobot * (a.sekali ? 1 : cocok));
  }
  const tertinggi = Math.max(0, ...nilai.values());
  return tertinggi ? DAHULU.find((t) => nilai.get(t) === tertinggi)! : "lain";
}
