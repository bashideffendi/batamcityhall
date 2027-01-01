// Data terstruktur schema.org (JSON-LD) untuk mesin pencari dan asisten AI. Hanya alamat internal situs. Tidak ada
// data pajak, nomor telepon, rating pihak lain, atau koordinat perkiraan.
import { AKUN, SITE_LOGO, SITE_NAME, SITE_TAGLINE, SITE_URL } from "./site";

export const urlPenuh = (alamat: string) => new URL(alamat, SITE_URL).toString();
export const ID_ORGANISASI = urlPenuh("/#organisasi");
const ID_SITUS = urlPenuh("/#situs");

type Simpul = Record<string, unknown>;

/** Satu blok JSON-LD berisi beberapa simpul yang saling merujuk lewat @id. */
export const grafLd = (...simpul: Simpul[]) => ({ "@context": "https://schema.org", "@graph": simpul });

/** Kebijakan redaksi diumumkan lewat properti Trust Project yang ada di schema.org. */
export function organisasi(): Simpul {
  return {
    "@type": "Organization",
    "@id": ID_ORGANISASI,
    name: SITE_NAME,
    url: urlPenuh("/"),
    logo: urlPenuh("/icon-512.png"),
    description: `${SITE_TAGLINE}: cuaca dan laut, tempat makan, transportasi, cerita kota, dan direktori layanan.`,
    publishingPrinciples: urlPenuh("/standar-redaksi"),
    ethicsPolicy: urlPenuh("/standar-redaksi"),
    correctionsPolicy: urlPenuh("/standar-redaksi#koreksi"),
    actionableFeedbackPolicy: urlPenuh("/standar-redaksi#koreksi"),
    ownershipFundingInfo: urlPenuh("/tentang"),
    sameAs: [AKUN.instagram, AKUN.threads, AKUN.facebook],
  };
}

export function situsWeb(): Simpul {
  return {
    "@type": "WebSite",
    "@id": ID_SITUS,
    name: SITE_NAME,
    alternateName: SITE_LOGO,
    url: urlPenuh("/"),
    inLanguage: "id-ID",
    publisher: { "@id": ID_ORGANISASI },
  };
}

export type Jejak = { nama: string; href?: string };

/** Letak halaman di situs. Halaman yang sedang dibuka ada di akhir dan tidak perlu alamat. */
export function remahLd(jejak: Jejak[]): Simpul {
  return {
    "@type": "BreadcrumbList",
    itemListElement: jejak.map((j, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: j.nama,
      ...(j.href ? { item: urlPenuh(j.href) } : {}),
    })),
  };
}

/** Penulis bernama "Redaksi …" adalah situs ini sendiri, bukan orang. */
const penulisLd = (nama: string): Simpul =>
  /^redaksi\b/i.test(nama.trim()) ? { "@id": ID_ORGANISASI } : { "@type": "Person", name: nama };

export function artikel(a: {
  /** Tulisan Jurnal adalah NewsArticle; infografik dan esai adalah Article. */
  jenis?: "NewsArticle" | "OpinionNewsArticle" | "Article";
  judul: string;
  ringkasan: string;
  /** Hanya tanggal: jam terbit tidak dicatat, jadi tidak dikarang. Kosong untuk panduan dan esai tanpa tanggal terbit. */
  tanggal?: string;
  diperbarui?: string;
  gambar?: string | string[] | null;
  alamat: string;
  penulis: string;
}): Simpul {
  const gambar = a.gambar ? [a.gambar].flat() : [];
  return {
    "@type": a.jenis ?? "Article",
    headline: a.judul,
    description: a.ringkasan,
    ...(a.tanggal ? { datePublished: a.tanggal, dateModified: a.diperbarui ?? a.tanggal } : {}),
    ...(gambar.length ? { image: gambar.map(urlPenuh) } : {}),
    url: urlPenuh(a.alamat),
    mainEntityOfPage: urlPenuh(a.alamat),
    inLanguage: "id-ID",
    author: penulisLd(a.penulis),
    publisher: { "@id": ID_ORGANISASI },
  };
}

/** Halaman katalog. Lisensi tidak dinyatakan penyedia dan berkasnya tidak dibagikan, jadi keduanya tidak ditulis. */
export function kumpulanData(d: {
  judul: string;
  keterangan: string;
  alamat: string;
  penyedia: string;
  periode?: string | null;
}): Simpul {
  return {
    "@type": "Dataset",
    name: d.judul,
    description: d.keterangan,
    url: urlPenuh(d.alamat),
    inLanguage: "id-ID",
    creator: { "@type": "Organization", name: d.penyedia },
    includedInDataCatalog: { "@type": "DataCatalog", name: `Dataset ${SITE_NAME}`, url: urlPenuh("/dataset") },
    ...(d.periode && /^\d{4}(?:\s*[-–]\s*\d{4})?$/.test(d.periode.trim())
      ? { temporalCoverage: d.periode.trim().replace(/\s*[-–]\s*/, "/") }
      : {}),
  };
}

type TempatMakanLd = {
  id: string;
  name: string;
  desc_id: string;
  address: string;
  lat: number;
  lng: number;
  coord_approx: boolean;
  price_tier: string;
};

/** Titik hanya disertakan bila pasti. Nomor telepon dan rating sengaja tidak ikut. */
export function tempatMakan(p: TempatMakanLd, jenisMakanan?: string): Simpul {
  const titikPasti = !p.coord_approx && Number.isFinite(p.lat) && Number.isFinite(p.lng) && p.lat !== 0 && p.lng !== 0;
  return {
    "@type": "FoodEstablishment",
    "@id": urlPenuh(`/makan/tempat/${p.id}`),
    name: p.name,
    url: urlPenuh(`/makan/tempat/${p.id}`),
    ...(p.desc_id ? { description: p.desc_id } : {}),
    address: { ...ALAMAT_BATAM, ...(p.address.trim() ? { streetAddress: p.address.trim() } : {}) },
    ...(titikPasti ? { geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng } } : {}),
    ...(jenisMakanan ? { servesCuisine: jenisMakanan } : {}),
    ...(p.price_tier ? { priceRange: p.price_tier } : {}),
  };
}

const ALAMAT_BATAM = {
  "@type": "PostalAddress",
  addressLocality: "Batam",
  addressRegion: "Kepulauan Riau",
  addressCountry: "ID",
};

/** Acara bertanggal pasti. Jam hanya ikut bila datanya menulis jam mulai dalam WIB. */
export function acara(a: {
  id: string;
  nama: string;
  mulai: string;
  selesai?: string | null;
  jam?: string | null;
  lokasi?: string | null;
  penyelenggara?: string | null;
  keterangan?: string | null;
  batal?: boolean;
}): Simpul {
  const jam = a.jam?.match(/^(\d{2})\.(\d{2})\b.*WIB$/);
  return {
    "@type": "Event",
    name: a.nama,
    ...(a.keterangan ? { description: a.keterangan } : {}),
    startDate: jam ? `${a.mulai}T${jam[1]}:${jam[2]}:00+07:00` : a.mulai,
    ...(a.selesai ? { endDate: a.selesai } : {}),
    eventStatus: `https://schema.org/${a.batal ? "EventCancelled" : "EventScheduled"}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: a.lokasi ?? "Batam", address: ALAMAT_BATAM },
    ...(a.penyelenggara ? { organizer: { "@type": "Organization", name: a.penyelenggara } } : {}),
    url: urlPenuh("/things-to-do"),
  };
}

/** Isi <script type="application/ld+json">. "<" disandikan supaya teks data tidak bisa menutup tag script. */
export const teksLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
