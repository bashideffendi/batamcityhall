import type OpenSeadragon from "openseadragon";
import { kaidahJudul } from "@/lib/judul";

// Lapisan di atas peta Jelajahi (uji lokal, 10 Nov 2026), semuanya bisa dinyalakan/dimatikan pengunjung:
// - Tempat (NEXT_PUBLIC_SAMPUL_POI): hotel, mal & pasar, wisata, oleh-oleh, pelabuhan, money changer, seafood, ibadah,
//   golf, kampung tua, rumah sakit, spa & pijat, darurat (direktori Google milik pemilik).
// - Data kota (NEXT_PUBLIC_SAMPUL_KOTA): kecamatan, perumahan, rusunawa, taman, zona Kebun Raya, waduk, puncak bukit,
//   kawasan industri, mode malam (lampu jalan) dari HANG JEBAT, BP Batam, Satu Data Batam, dan OSM.
// - Trans Batam (data/peta/trans-batam-rute.json, tools/peta/trans_batam_rute.py): garis rute per koridor dan halte;
//   Koridor 1 dari relasi OSM, koridor lain draf (11 Des 2026).
// JSON dibuat proyek barelang-iso (pipeline/tiles/poi_wisata.py, lapisan_kota.py) dan disajikan server ubin lokal;
// tidak ada di repo ini. Penanda = overlay OpenSeadragon yang dibuat sekali; garis batas dan cahaya lampu digambar di
// satu kanvas yang mengikuti viewport. Tidak ada render ulang React per bingkai.

export type Kategori = string;

export type Tempat = {
  x: number;
  y: number;
  kategori: Kategori;
  tingkat: number;
  nama: string;
  rating: number;
  ulasan: number;
  lat: number;
  lng: number;
  /** Keterangan dari data kota (baris dipisah \n); kosong untuk tempat dari Google. */
  info?: string;
  sumber?: string;
  /** Lolos aturan rekomendasi pemilik situs (rating dan jumlah ulasan per kategori). */
  rekomendasi?: boolean;
  /** Place ID Google (ChIJ...) dari direktori; kosong untuk data kota dan tempat dari OSM. */
  pid?: string;
};

/** [kotak batas, titik, nama] dalam piksel gambar; nama dipakai label saat kursor di dalam batas. */
type Poligon = [[number, number, number, number], [number, number][], string?];

export type Grup = "tempat" | "kota" | "bus";

/** Garis rute di piksel gambar (titik datar x,y,...); putus = ruas draf yang belum pasti. */
type Garis = {
  k: Kategori;
  kotak: [number, number, number, number];
  titik: number[];
  putus: boolean;
  teks: string;
  /** Mulai ruas ke-`dari`, koridor `sama` berbagi jalan ini; `tanda` = searah (1) atau berlawanan (-1) arah acuan. */
  lajur: { dari: number; sama: Kategori[]; tanda: number }[];
};
type Halte = { k: Kategori; x: number; y: number; nama: string; ujung: boolean; perkiraan: boolean };

export type DataTempat = {
  sumber: string[];
  kategori: Record<Kategori, string>;
  grup: Record<Kategori, Grup>;
  bawaanSembunyi: Kategori[];
  tempat: Tempat[];
  poligon: Record<Kategori, Poligon[]>;
  pju: [number, number][];
  /** Warna kategori dari datanya sendiri (koridor Trans Batam); kategori lain memakai warnaKategori. */
  warna: Record<Kategori, string>;
  /** Keterangan tombol saringan (nama rute koridor). */
  keterangan: Record<Kategori, string>;
  /** Kategori yang garisnya disusun sendiri, bukan dari relasi OSM; menu Lapisan memuat catatan asalnya. */
  draf: Kategori[];
  garis: Record<Kategori, Garis[]>;
  halte: Halte[];
};

type Mentah = {
  sumber: string;
  kategori: Record<Kategori, string>;
  grup?: "tempat" | "kota";
  bawaan_sembunyi?: Kategori[];
  poi: (string | number)[][];
  poligon?: Record<Kategori, Poligon[]>;
  pju?: [number, number][];
};

/**
 * Warna per kategori, disamakan dengan kelompok penanda peta kerja (PEDOMAN 5.4, tools/grafis/ikon.json) supaya satu
 * jenis tempat berwarna sama di semua peta situs (penyelarasan 12 Nov 2026): makan jingga, menginap ungu, ibadah hijau
 * tua, kesehatan merah Riso, transportasi biru Riso, belanja kuning Riso, cerita dan sejarah ungu tua, alam hijau.
 * Kategori di luar delapan kelompok itu memakai warna status atau tinta. Kategori baru tanpa warna memakai abu.
 */
const WARNA: Record<string, string> = {
  hotel: "#765BA7",
  mal: "#FFB511",
  belanja: "#FFB511",
  uang: "#9A6400",
  wisata: "#00995A",
  golf: "#00995A",
  olahraga: "#00995A",
  oleh: "#E85A1F",
  seafood: "#E85A1F",
  kuliner: "#E85A1F",
  transport: "#0078BF",
  ibadah: "#407060",
  kampung: "#914E72",
  rs: "#F15060",
  spa: "#765BA7",
  darurat: "#B42318",
  kecamatan: "#161616",
  perumahan: "#9A6400",
  rusun: "#765BA7",
  taman: "#00995A",
  kebunraya: "#407060",
  waduk: "#0067A5",
  puncak: "#914E72",
  industri: "#5B5B5B",
  malam: "#FFB511",
};
export const warnaKategori = (k: Kategori) => WARNA[k] ?? "#6b7280";

export async function muatTempat(url: string): Promise<DataTempat> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`data peta ${r.status}`);
  const d = (await r.json()) as Mentah;
  const g = d.grup ?? "tempat";
  return {
    sumber: [d.sumber],
    // Nama kategori tampil sebagai label saringan, jadi Title Case (PEDOMAN koreksi 4), dan "&" ditulis "dan" (2.7):
    // "Mal & pasar" jadi "Mal dan Pasar".
    kategori: Object.fromEntries(
      Object.entries(d.kategori).map(([k, v]) => [k, kaidahJudul(v.replace(/\s*&\s*/g, " dan "))]),
    ),
    grup: Object.fromEntries(Object.keys(d.kategori).map((k) => [k, g])),
    bawaanSembunyi: d.bawaan_sembunyi ?? [],
    tempat: d.poi.map((p) => ({
      x: Number(p[0]),
      y: Number(p[1]),
      kategori: String(p[2]),
      tingkat: Number(p[3]),
      nama: String(p[4]),
      rating: Number(p[5]),
      ulasan: Number(p[6]),
      lat: Number(p[7]),
      lng: Number(p[8]),
      info: p[9] ? String(p[9]) : undefined,
      sumber: p[10] ? String(p[10]) : undefined,
      rekomendasi: Number(p[11] ?? 0) === 1,
      pid: p[12] ? String(p[12]) : undefined,
    })),
    poligon: d.poligon ?? {},
    pju: d.pju ?? [],
    warna: {},
    keterangan: {},
    draf: [],
    garis: {},
    halte: [],
  };
}

/** data/peta/trans-batam-rute.json, dibuat tools/peta/trans_batam_rute.py. */
type RuteMentah = {
  koridor: { id: string; nomor: string; rute: string; warna: string; draf: boolean }[];
  garis: [string, number, [number, number, number, number], number[], number[]][];
  bersama: string[][];
  ruas: string[];
  halte: [string, number, number, string, number, number][];
};

/**
 * Titik garis yang digeser ke lajurnya: koridor yang berbagi jalan digambar sejajar berjarak `langkah`, bukan saling
 * menutupi (pemilik 28 Des 2026: "aku ga nemu garis koridor 2"). Koridor yang disembunyikan tidak memakan lajur.
 */
export function titikLajur(g: Garis, sembunyi: Set<Kategori>, langkah: number): number[] {
  const t = g.titik;
  const n = t.length / 2;
  const geser = g.lajur.map(({ sama, tanda }) => {
    const nyala = sama.filter((k) => !sembunyi.has(k));
    return nyala.length > 1 ? (nyala.indexOf(g.k) - (nyala.length - 1) / 2) * langkah * tanda : 0;
  });
  if (geser.every((x) => x === 0)) return t;
  const hasil = new Array<number>(t.length);
  let l = 0;
  let [px, py, pg] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    let [nx, ny, ng] = [px, py, pg];
    if (i < n - 1) {
      while (l + 1 < g.lajur.length && g.lajur[l + 1].dari <= i) l++;
      const dx = t[2 * i + 2] - t[2 * i];
      const dy = t[2 * i + 3] - t[2 * i + 1];
      const p = Math.hypot(dx, dy) || 1;
      [nx, ny, ng] = [-dy / p, dx / p, geser[l]];
    }
    if (i === 0) [px, py, pg] = [nx, ny, ng];
    // Di belokan: arah tengah kedua ruas, diperpanjang secukupnya supaya jarak antarlajur tetap.
    const mx = nx + px;
    const my = ny + py;
    const m2 = mx * mx + my * my;
    const f = ((ng + pg) / 2) * (m2 > 1 ? 2 / m2 : 0.5);
    hasil[2 * i] = t[2 * i] + mx * f;
    hasil[2 * i + 1] = t[2 * i + 1] + my * f;
    [px, py, pg] = [nx, ny, ng];
  }
  return hasil;
}

/**
 * Garis rute Trans Batam (pemilik 11 Des 2026: digambar di peta isometrik, dinilai di barelang.co). Koridor 1 dari
 * relasi OSM; koridor lain masih draf. Dimuat terpisah (import dinamis) supaya tidak ikut bundel beranda.
 */
export async function muatRute(): Promise<DataTempat> {
  const d = (await import("@/data/peta/trans-batam-rute.json")).default as unknown as RuteMentah;
  const kunci = (id: string) => `bus-${id.toLowerCase()}`;
  const nama = Object.fromEntries(d.koridor.map((c) => [c.id, c.rute]));
  const garis: Record<Kategori, Garis[]> = {};
  const bersama = d.bersama.map((b) => b.map(kunci));
  d.garis.forEach(([id, jenis, kotak, titik, l], i) => {
    const lajur: Garis["lajur"] = [];
    for (let j = 0; j < l.length; j += 3) lajur.push({ dari: l[j], sama: bersama[l[j + 1]] ?? [], tanda: l[j + 2] });
    (garis[kunci(id)] ??= []).push({
      k: kunci(id),
      kotak,
      titik,
      putus: jenis === 2,
      teks: d.ruas[i] || nama[id],
      lajur,
    });
  });
  return {
    sumber: ["OpenStreetMap"],
    kategori: Object.fromEntries(d.koridor.map((c) => [kunci(c.id), `Koridor ${c.nomor}`])),
    grup: Object.fromEntries(d.koridor.map((c) => [kunci(c.id), "bus" as const])),
    bawaanSembunyi: [],
    tempat: [],
    poligon: {},
    pju: [],
    warna: Object.fromEntries(d.koridor.map((c) => [kunci(c.id), c.warna])),
    keterangan: Object.fromEntries(d.koridor.map((c) => [kunci(c.id), c.rute])),
    draf: d.koridor.filter((c) => c.draf).map((c) => kunci(c.id)),
    garis,
    halte: d.halte.map(([id, x, y, n, ujung, perkiraan]) => ({
      k: kunci(id),
      x,
      y,
      nama: n,
      ujung: ujung > 0,
      perkiraan: perkiraan === 1,
    })),
  };
}

/** Gabungan beberapa berkas data (tempat + data kota + rute). */
export function gabungData(daftar: DataTempat[]): DataTempat | null {
  if (!daftar.length) return null;
  return daftar.reduce((a, b) => ({
    sumber: [...a.sumber, ...b.sumber],
    kategori: { ...a.kategori, ...b.kategori },
    grup: { ...a.grup, ...b.grup },
    bawaanSembunyi: [...a.bawaanSembunyi, ...b.bawaanSembunyi],
    tempat: [...a.tempat, ...b.tempat],
    poligon: { ...a.poligon, ...b.poligon },
    pju: [...a.pju, ...b.pju],
    warna: { ...a.warna, ...b.warna },
    keterangan: { ...a.keterangan, ...b.keterangan },
    draf: [...a.draf, ...b.draf],
    garis: { ...a.garis, ...b.garis },
    halte: [...a.halte, ...b.halte],
  }));
}

/** "Koridor 2", …, "Koridor 9" berurutan jadi "Koridor 2–9"; selain itu dipisah koma. */
export function gabungNomor(label: string[]) {
  const n = label.map((l) => Number(l.match(/(\d+)$/)?.[1]));
  const urut = n.every(Number.isFinite) && n.every((x, i) => !i || x === n[i - 1] + 1);
  if (label.length > 2 && urut) return `${label[0]}–${n[n.length - 1]}`;
  return label.join(", ");
}

/** Warna tombol dan garis: warna data sendiri (koridor) atau warna kategori situs. */
export const warnaDari = (data: DataTempat, k: Kategori) => data.warna[k] ?? warnaKategori(k);

const angka = new Intl.NumberFormat("id-ID");
const desimal = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatRating = (t: Tempat) =>
  t.ulasan > 0 && t.rating > 0 ? `${desimal.format(t.rating)} · ${angka.format(t.ulasan)} ulasan` : "belum ada ulasan";

/** Dua kotak label bertumpuk (dengan jarak napas 4 px mendatar dan 2 px tegak). */
const tumpang = (r: DOMRect, q: DOMRect) =>
  r.left < q.right + 4 && q.left < r.right + 4 && r.top < q.bottom + 2 && q.top < r.bottom + 2;

export type Penanda = {
  hapus: () => void;
  /** hanyaRek: hanya tempat rekomendasi yang tampil (data kota tidak terpengaruh). */
  saring: (sembunyi: Kategori[], hanyaRek?: boolean) => void;
  /** Sembunyikan label yang bertumpuk dengan label yang lebih penting (tingkat lebih kecil, ulasan lebih banyak). */
  rapikanLabel: () => void;
};

/**
 * Penanda sebagai overlay. Mengembalikan pembersih dan penyaring kategori.
 *
 * Hanya penanda yang bisa terlihat (kategorinya menyala, tingkatnya cocok dengan zoom, dan berada di sekitar layar)
 * yang dipasang ke OpenSeadragon; sisanya dilepas. OpenSeadragon menghitung ulang posisi setiap overlay di setiap
 * bingkai, jadi 2.263 penanda yang terpasang semua membuat peta patah-patah di HP (diukur di HP tiruan dengan CPU 4x
 * lebih lambat: ±12 bingkai/detik; tanpa penanda ±60). Daftar dipasang ulang saat peta berhenti bergerak dan saat
 * saringan berubah (pemilik 11 Nov 2026: "berat kali di hape").
 */
export function pasangPenanda(
  O: typeof OpenSeadragon,
  v: OpenSeadragon.Viewer,
  data: DataTempat,
  pilih: (t: Tempat) => void,
  /** Label yang lebih dulu mendapat tempat (Tempat untuk Dilihat); label biasa yang menimpanya disembunyikan. */
  cadangan?: () => DOMRect[],
): Penanda {
  const pelacak: OpenSeadragon.MouseTracker[] = [];
  const elemen: HTMLElement[] = [];
  const prioritas = new Map<HTMLElement, number>();
  // Yang paling ramai digambar paling atas (z-index menurut urutan ini); data kota di bawah tempat.
  const urut = [...data.tempat]
    .filter((t) => t.kategori !== "malam")
    .sort(
      (a, b) =>
        Number(data.grup[a.kategori] === "tempat") - Number(data.grup[b.kategori] === "tempat") ||
        b.tingkat - a.tingkat,
    );
  type Isi = {
    t: Tempat;
    urutan: number;
    el: HTMLElement | null;
    lokasi: OpenSeadragon.Point;
    mati: boolean;
    pasang: boolean;
  };
  const isi: Isi[] = urut.map((t, urutan) => ({
    t,
    urutan,
    el: null,
    lokasi: v.viewport.imageToViewportCoordinates(new O.Point(t.x, t.y)),
    mati: false,
    pasang: false,
  }));
  /** Tombol penanda dibuat saat pertama kali perlu tampil, bukan 2.263 sekaligus saat peta dibuka. */
  const buat = (p: Isi) => {
    const { t } = p;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "bch-poi";
    el.dataset.k = t.kategori;
    el.dataset.t = String(t.tingkat);
    if (data.grup[t.kategori] === "kota") el.dataset.grup = "kota";
    if (t.rekomendasi) el.dataset.rek = "1";
    el.style.setProperty("--poi-warna", warnaKategori(t.kategori));
    el.style.zIndex = String(p.urutan + 1);
    const ulasan = t.ulasan > 0 ? `, rating ${formatRating(t)}` : "";
    const rek = t.rekomendasi ? ", rekomendasi" : "";
    el.setAttribute("aria-label", `${t.nama}, ${data.kategori[t.kategori] ?? t.kategori}${ulasan}${rek}`);
    const titik = document.createElement("span");
    titik.className = "bch-poi-titik";
    titik.setAttribute("aria-hidden", "true");
    const nama = document.createElement("span");
    nama.className = "bch-poi-nama";
    nama.textContent = t.nama;
    el.append(titik, nama);
    // MouseTracker: klik di penanda tidak dianggap seret peta oleh OpenSeadragon.
    pelacak.push(new O.MouseTracker({ element: el, clickHandler: () => pilih(t) }));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pilih(t);
      }
    });
    elemen.push(el);
    prioritas.set(el, t.tingkat * 1e7 - Math.min(t.ulasan, 9e6));
    p.el = el;
    return el;
  };
  const rapikanLabel = () => {
    for (const el of elemen) el.classList.remove("bch-poi-tabrak");
    const tampil: { el: HTMLElement; r: DOMRect }[] = [];
    for (const el of elemen) {
      if (el.offsetParent === null) continue;
      const nama = el.querySelector<HTMLElement>(".bch-poi-nama");
      if (!nama || getComputedStyle(nama).display === "none") continue;
      tampil.push({ el, r: nama.getBoundingClientRect() });
    }
    tampil.sort((a, b) => (prioritas.get(a.el) ?? 0) - (prioritas.get(b.el) ?? 0));
    const dipakai: DOMRect[] = cadangan?.() ?? [];
    for (const { el, r } of tampil) {
      const tabrak = dipakai.some((q) => tumpang(r, q));
      if (tabrak) el.classList.add("bch-poi-tabrak");
      else dipakai.push(r);
    }
  };
  /** Pasang penanda yang bisa terlihat, lepas yang tidak. Tingkat mengikuti data-poi-t dari aturZoomTempat. */
  const sinkron = () => {
    const tMaks = Number((v.element as HTMLElement).dataset.poiT ?? "3");
    const b = v.viewport.getBounds(true);
    // Separuh layar di tiap sisi supaya penanda sudah ada saat peta digeser.
    const x0 = b.x - b.width / 2;
    const x1 = b.x + b.width * 1.5;
    const y0 = b.y - b.height / 2;
    const y1 = b.y + b.height * 1.5;
    let berubah = false;
    for (const p of isi) {
      const { x, y } = p.lokasi;
      const tampil = !p.mati && p.t.tingkat <= tMaks && x >= x0 && x <= x1 && y >= y0 && y <= y1;
      if (tampil === p.pasang) continue;
      if (tampil) {
        const el = p.el ?? buat(p);
        v.addOverlay({ element: el, location: p.lokasi, placement: O.Placement.CENTER, checkResize: false });
      } else if (p.el) v.removeOverlay(p.el);
      p.pasang = tampil;
      berubah = true;
    }
    // Penanda baru diberi posisi pada bingkai berikutnya; label dirapikan sesudahnya.
    if (berubah) requestAnimationFrame(() => requestAnimationFrame(rapikanLabel));
  };
  v.addHandler("animation-finish", sinkron);
  v.addHandler("resize", sinkron);
  sinkron();
  return {
    hapus: () => {
      v.removeHandler("animation-finish", sinkron);
      v.removeHandler("resize", sinkron);
      pelacak.forEach((p) => p.destroy());
      for (const p of isi) if (p.pasang && p.el) v.removeOverlay(p.el);
    },
    saring: (sembunyi, hanyaRek = false) => {
      const s = new Set(sembunyi);
      for (const p of isi) {
        const bukanRek = hanyaRek && data.grup[p.t.kategori] !== "kota" && !p.t.rekomendasi;
        p.mati = s.has(p.t.kategori) || bukanRek;
        p.el?.classList.toggle("bch-poi-mati", p.mati);
      }
      sinkron();
    },
    rapikanLabel,
  };
}

export type Kanvas = { gambar: () => void; hapus: () => void };

/** Urutan cek saat kursor di atas peta: yang lebih kecil/rinci dulu. */
const URUT_SOROT = ["perumahan", "taman", "kebunraya", "industri", "kecamatan"];

/** Halte tampil bila satu piksel peta >= 0,03 piksel layar (±12 km selebar layar laptop). */
/** Jarak antargaris koridor yang berbagi jalan, piksel layar (garis 3,2 + celah putih). */
const LAJUR = 4.4;
const HALTE_MIN = 0.03;

/** Kuadrat jarak titik (x, y) ke ruas (ax, ay)-(bx, by). */
function jarakRuas(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const p = dx * dx + dy * dy;
  const t = p ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / p)) : 0;
  const ex = ax + t * dx - x;
  const ey = ay + t * dy - y;
  return ex * ex + ey * ey;
}

function dalamPoligon(x: number, y: number, titik: [number, number][]) {
  let dalam = false;
  for (let i = 0, j = titik.length - 1; i < titik.length; j = i++) {
    const [xi, yi] = titik[i];
    const [xj, yj] = titik[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dalam = !dalam;
  }
  return dalam;
}

/**
 * Garis batas (kecamatan, perumahan, taman, Kebun Raya, kawasan industri) dan cahaya lampu jalan (mode malam) di satu
 * kanvas di atas gambar peta dan di bawah penanda. Mode malam juga meredupkan gambar peta (filter di kanvas OpenSeadragon).
 */
export function pasangKanvas(
  O: typeof OpenSeadragon,
  v: OpenSeadragon.Viewer,
  data: DataTempat,
  sembunyiSekarang: () => Kategori[],
  pilih: (t: Tempat) => void,
): Kanvas {
  const kanvas = document.createElement("canvas");
  kanvas.className = "bch-peta-kanvas";
  kanvas.setAttribute("aria-hidden", "true");
  const induk = v.canvas as HTMLElement;
  const drawerKanvas = (v.drawer as unknown as { canvas?: HTMLElement }).canvas;
  // Urutan dari bawah: gambar peta, laut anime (lautAnime.ts), lalu garis di kanvas ini.
  const laut = induk.querySelector<HTMLElement>(":scope > .bch-peta-laut");
  if (drawerKanvas?.parentElement === induk) (laut ?? drawerKanvas).after(kanvas);
  else induk.prepend(kanvas);
  const ctx = kanvas.getContext("2d");
  // Label saat kursor di dalam batas (perumahan, taman, Kebun Raya, kawasan industri, kecamatan); klik membuka kartu.
  const tip = document.createElement("div");
  tip.className = "bch-peta-tip";
  tip.hidden = true;
  induk.append(tip);
  let trans = { skala: 1, ox: 0, oy: 0, dpr: 1 };
  let sorot: { k: Kategori; p: Poligon } | null = null;
  let sorotGaris: Garis | null = null;
  const GAYA: Record<string, { isi: number; lebar: number; putus?: number[] }> = {
    kecamatan: { isi: 0, lebar: 2.2, putus: [8, 5] },
    perumahan: { isi: 0.1, lebar: 1.2 },
    taman: { isi: 0.14, lebar: 1.2 },
    kebunraya: { isi: 0.16, lebar: 1 },
    industri: { isi: 0.07, lebar: 1.4, putus: [4, 3] },
  };
  /** Garis rute yang menyala, sesuai urutan data: draf dulu, Koridor 1 (OSM) paling atas. */
  const ruteTampak = (s: Set<Kategori>) =>
    Object.values(data.garis)
      .flat()
      .filter((g) => !s.has(g.k));
  const jalur = (c: CanvasRenderingContext2D, t: number[]) => {
    c.beginPath();
    c.moveTo(t[0], t[1]);
    for (let i = 2; i < t.length; i += 2) c.lineTo(t[i], t[i + 1]);
  };
  /**
   * Rute Trans Batam: tepi putih di bawah semua garis supaya terbaca di atas gambar peta yang ramai, lalu garis warna
   * koridor; ruas draf yang belum pasti putus-putus. Halte (lingkaran putih bercincin warna koridor; ujung rute bercincin
   * tinta, letak perkiraan bercincin putus-putus) baru tampil setelah peta cukup diperbesar.
   */
  const gambarRute = (
    c: CanvasRenderingContext2D,
    s: Set<Kategori>,
    { skala, ox, oy, dpr }: typeof trans,
    [bx0, by0, bx1, by1]: number[],
  ) => {
    const daftar = ruteTampak(s).filter(
      ({ kotak: [x0, y0, x1, y1] }) => !(x1 < bx0 || x0 > bx1 || y1 < by0 || y0 > by1),
    );
    if (daftar.length) {
      const titik = new Map(daftar.map((g) => [g, titikLajur(g, s, (LAJUR * dpr) / skala)]));
      c.setTransform(skala, 0, 0, skala, ox, oy);
      c.lineJoin = "round";
      const garis = (g: Garis, lebar: number, warna: string, putus: boolean) => {
        c.lineCap = putus ? "butt" : "round";
        c.setLineDash(putus ? [7, 5].map((d) => (d * dpr) / skala) : []);
        c.lineWidth = (lebar * dpr) / skala;
        c.strokeStyle = warna;
        jalur(c, titik.get(g)!);
        c.stroke();
      };
      c.globalAlpha = 0.85;
      for (const g of daftar) garis(g, 6.5, "#fff", false);
      c.globalAlpha = 1;
      for (const g of daftar) garis(g, 3.2, warnaDari(data, g.k), g.putus);
      if (sorotGaris && daftar.includes(sorotGaris)) {
        garis(sorotGaris, 9, "#fff", false);
        garis(sorotGaris, 5.5, warnaDari(data, sorotGaris.k), sorotGaris.putus);
      }
      c.setLineDash([]);
      c.lineCap = "butt";
      c.lineJoin = "miter";
    }
    if (skala / dpr < HALTE_MIN) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const h of data.halte) {
      if (s.has(h.k)) continue;
      const sx = h.x * skala + ox;
      const sy = h.y * skala + oy;
      const r = (h.ujung ? 5.5 : 3.6) * dpr;
      if (sx < -r || sy < -r || sx > c.canvas.width + r || sy > c.canvas.height + r) continue;
      c.beginPath();
      c.arc(sx, sy, r, 0, Math.PI * 2);
      c.fillStyle = "#fff";
      c.fill();
      c.lineWidth = (h.ujung ? 2.5 : 2) * dpr;
      c.strokeStyle = h.ujung ? "#161616" : warnaDari(data, h.k);
      c.setLineDash(h.perkiraan ? [2 * dpr, 2 * dpr] : []);
      c.stroke();
    }
    c.setLineDash([]);
  };
  /** Halte atau garis rute di bawah kursor (piksel elemen), untuk label dan sorot. */
  const cariRute = (sx: number, sy: number): { g?: Garis; label: string; teks: string } | null => {
    const s = new Set(sembunyiSekarang());
    const { skala, ox, oy, dpr } = trans;
    const px = sx * dpr;
    const py = sy * dpr;
    if (skala / dpr >= HALTE_MIN) {
      for (let i = data.halte.length - 1; i >= 0; i--) {
        const h = data.halte[i];
        if (s.has(h.k)) continue;
        const r = ((h.ujung ? 5.5 : 3.6) + 3) * dpr;
        const dx = h.x * skala + ox - px;
        const dy = h.y * skala + oy - py;
        if (dx * dx + dy * dy <= r * r)
          return {
            label: `Halte ${data.kategori[h.k]}`,
            teks: h.perkiraan ? `${h.nama} (letak perkiraan)` : h.nama,
          };
      }
    }
    const x = (px - ox) / skala;
    const y = (py - oy) / skala;
    const tol = (6 * dpr) / skala;
    const langkah = (LAJUR * dpr) / skala;
    const luar = tol + langkah * 4;
    let terbaik: Garis | null = null;
    let jarak = tol * tol;
    for (const g of ruteTampak(s)) {
      const [x0, y0, x1, y1] = g.kotak;
      if (x < x0 - luar || x > x1 + luar || y < y0 - luar || y > y1 + luar) continue;
      const t = titikLajur(g, s, langkah);
      for (let i = 2; i < t.length; i += 2) {
        const d = jarakRuas(x, y, t[i - 2], t[i - 1], t[i], t[i + 1]);
        // <=: garis yang tergambar belakangan (di atas) menang bila sama dekat
        if (d <= jarak) {
          jarak = d;
          terbaik = g;
        }
      }
    }
    if (!terbaik) return null;
    return {
      g: terbaik,
      label: data.kategori[terbaik.k],
      teks: terbaik.putus ? `${terbaik.teks} (belum pasti)` : terbaik.teks,
    };
  };
  const gambar = () => {
    if (!ctx) return;
    const el = induk.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const lebar = Math.round(el.width * dpr);
    const tinggi = Math.round(el.height * dpr);
    if (kanvas.width !== lebar || kanvas.height !== tinggi) {
      kanvas.width = lebar;
      kanvas.height = tinggi;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lebar, tinggi);
    const s = new Set(sembunyiSekarang());
    if (sorot && s.has(sorot.k)) sorot = null;
    const malam = !s.has("malam");
    const redup = malam ? "brightness(0.42) saturate(0.75) hue-rotate(-12deg)" : "";
    for (const el of [drawerKanvas, laut]) if (el) el.style.filter = redup;
    const o = v.viewport.imageToViewerElementCoordinates(new O.Point(0, 0));
    const ujung = v.viewport.imageToViewerElementCoordinates(new O.Point(1000, 0));
    const skala = ((ujung.x - o.x) / 1000) * dpr;
    const ox = o.x * dpr;
    const oy = o.y * dpr;
    trans = { skala, ox, oy, dpr };
    // batas tampak dalam piksel gambar, untuk melewati poligon di luar layar
    const bx0 = -ox / skala;
    const by0 = -oy / skala;
    const bx1 = (lebar - ox) / skala;
    const by1 = (tinggi - oy) / skala;
    for (const [k, gaya] of Object.entries(GAYA)) {
      if (s.has(k) || !data.poligon[k]) continue;
      const warna = warnaKategori(k);
      ctx.setTransform(skala, 0, 0, skala, ox, oy);
      ctx.lineWidth = (gaya.lebar * dpr) / skala;
      ctx.setLineDash(gaya.putus ? gaya.putus.map((d) => (d * dpr) / skala) : []);
      ctx.strokeStyle = warna;
      ctx.fillStyle = warna;
      for (const [[x0, y0, x1, y1], titik] of data.poligon[k]) {
        if (x1 < bx0 || x0 > bx1 || y1 < by0 || y0 > by1) continue;
        // terlalu kecil di layar: lewati (hemat saat diperkecil)
        if ((x1 - x0) * skala < 2 && (y1 - y0) * skala < 2) continue;
        ctx.beginPath();
        titik.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        if (gaya.isi) {
          ctx.globalAlpha = gaya.isi;
          ctx.fill();
        }
        ctx.globalAlpha = 0.9;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (sorotGaris && s.has(sorotGaris.k)) sorotGaris = null;
    gambarRute(ctx, s, { skala, ox, oy, dpr }, [bx0, by0, bx1, by1]);
    if (sorot) {
      const warna = warnaKategori(sorot.k);
      ctx.setTransform(skala, 0, 0, skala, ox, oy);
      ctx.setLineDash([]);
      ctx.beginPath();
      sorot.p[1].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.globalAlpha = sorot.k === "kecamatan" ? 0.08 : 0.28;
      ctx.fillStyle = warna;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = (3 * dpr) / skala;
      ctx.strokeStyle = warna;
      ctx.stroke();
    }
    if (malam && data.pju.length) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.setLineDash([]);
      const r = Math.max(3 * dpr, Math.min(40 * dpr, 14 * skala * 4));
      for (const [x, y] of data.pju) {
        const sx = x * skala + ox;
        const sy = y * skala + oy;
        if (sx < -r || sy < -r || sx > lebar + r || sy > tinggi + r) continue;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, "rgba(255, 236, 170, 0.95)");
        g.addColorStop(0.35, "rgba(255, 196, 90, 0.45)");
        g.addColorStop(1, "rgba(255, 170, 60, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
      }
    }
  };
  const cari = (sx: number, sy: number) => {
    const s = new Set(sembunyiSekarang());
    const x = (sx * trans.dpr - trans.ox) / trans.skala;
    const y = (sy * trans.dpr - trans.oy) / trans.skala;
    for (const k of URUT_SOROT) {
      if (s.has(k) || !data.poligon[k]) continue;
      for (const p of data.poligon[k]) {
        const [x0, y0, x1, y1] = p[0];
        if (x < x0 || x > x1 || y < y0 || y > y1 || !p[2]) continue;
        if (dalamPoligon(x, y, p[1])) return { k, p };
      }
    }
    return null;
  };
  let tunda = 0;
  const gerak = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const di = induk.getBoundingClientRect();
    const sx = e.clientX - di.left;
    const sy = e.clientY - di.top;
    const diPenanda = (e.target as HTMLElement | null)?.closest?.(".bch-poi");
    cancelAnimationFrame(tunda);
    tunda = requestAnimationFrame(() => {
      // Garis dan halte rute di atas batas wilayah: dicek dulu.
      const rute = diPenanda ? null : cariRute(sx, sy);
      const baru = diPenanda || rute ? null : cari(sx, sy);
      const garisBaru = rute?.g ?? null;
      if (baru?.p !== sorot?.p || garisBaru !== sorotGaris) {
        sorot = baru;
        sorotGaris = garisBaru;
        gambar();
      }
      if (rute) {
        tip.textContent = rute.teks;
        tip.dataset.k = rute.label;
        tip.style.left = `${Math.round(sx + 14)}px`;
        tip.style.top = `${Math.round(sy + 16)}px`;
        tip.hidden = false;
        return;
      }
      if (!sorot) {
        tip.hidden = true;
        return;
      }
      tip.textContent = sorot.p[2] ?? "";
      tip.dataset.k = data.kategori[sorot.k] ?? sorot.k;
      tip.style.left = `${Math.round(sx + 14)}px`;
      tip.style.top = `${Math.round(sy + 16)}px`;
      tip.hidden = false;
    });
  };
  const keluar = () => {
    cancelAnimationFrame(tunda);
    tip.hidden = true;
    if (sorot || sorotGaris) {
      sorot = null;
      sorotGaris = null;
      gambar();
    }
  };
  // Klik singkat di dalam batas (juga ketukan di layar sentuh) membuka kartu info tempat itu.
  const klik = (e: OpenSeadragon.CanvasClickEvent) => {
    if (!e.quick) return;
    const hit = cari(e.position.x, e.position.y);
    if (!hit) return;
    const t = data.tempat.find((x) => x.kategori === hit.k && x.nama === hit.p[2]);
    if (t) pilih(t);
  };
  induk.addEventListener("pointermove", gerak);
  induk.addEventListener("pointerleave", keluar);
  v.addHandler("canvas-click", klik);
  v.addHandler("update-viewport", gambar);
  v.addHandler("resize", gambar);
  gambar();
  return {
    gambar,
    hapus: () => {
      cancelAnimationFrame(tunda);
      induk.removeEventListener("pointermove", gerak);
      induk.removeEventListener("pointerleave", keluar);
      v.removeHandler("canvas-click", klik);
      v.removeHandler("update-viewport", gambar);
      v.removeHandler("resize", gambar);
      for (const el of [drawerKanvas, laut]) if (el) el.style.filter = "";
      kanvas.remove();
      tip.remove();
    },
  };
}

/** Tingkat terbanyak yang tampil dan mode label menurut zoom gambar (1 = piksel penuh). */
export function aturZoomTempat(wadah: HTMLElement, zoomGambar: number) {
  const z = zoomGambar;
  // Uji di peramban 10 Nov: pada zoom 0,12 tingkat 0-2 (±225 titik) dan label tingkat 0-1 terlalu ramai di Nagoya.
  const t = z < 0.05 ? "0" : z < 0.15 ? "1" : z < 0.4 ? "2" : "3";
  const label = z < 0.08 ? "tidak" : z < 0.25 ? "besar" : z < 0.6 ? "sedang" : "semua";
  // Dipanggil tiap bingkai (update-viewport): tulis hanya bila berubah, supaya ±1.700 penanda tidak dihitung ulang gayanya.
  if (wadah.dataset.poiT !== t) wadah.dataset.poiT = t;
  if (wadah.dataset.poiLabel !== label) wadah.dataset.poiLabel = label;
}

/**
 * Halaman tempat itu di Google Maps. Dengan place ID dari direktori langsung ke halaman tempatnya (tidak tertukar
 * cabang lain); tanpa ID (data kota, lapangan golf dari OSM) dicari dengan namanya di sekitar titiknya. Dulu hanya
 * koordinat, yang membuka pin tanpa nama (keluhan pemilik situs 11 Nov 2026).
 */
export const tautanGoogle = (t: Pick<Tempat, "nama" | "lat" | "lng" | "pid">) =>
  t.pid
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.nama)}&query_place_id=${encodeURIComponent(t.pid)}`
    : `https://www.google.com/maps/search/${encodeURIComponent(t.nama)}/@${t.lat},${t.lng},17z`;

/** Hasil pencarian nama tempat: awal kata dulu, lalu yang memuat teks; satu entri per nama + kategori. */
export function cariTempat(data: DataTempat, teks: string, maks = 8): Tempat[] {
  const q = teks.trim().toLowerCase();
  if (q.length < 2) return [];
  const lihat = new Set<string>();
  const skor: { t: Tempat; s: number }[] = [];
  for (const t of data.tempat) {
    const nama = t.nama.toLowerCase();
    const i = nama.indexOf(q);
    if (i < 0) continue;
    const kunci = `${t.kategori}|${nama}`;
    if (lihat.has(kunci)) continue;
    lihat.add(kunci);
    const awalKata = i === 0 || /\s|\(|-/.test(nama[i - 1]);
    skor.push({ t, s: (awalKata ? 0 : 1e9) + t.tingkat * 1e7 - Math.min(t.ulasan, 9e6) });
  }
  return skor
    .sort((a, b) => a.s - b.s)
    .slice(0, maks)
    .map((x) => x.t);
}

/**
 * Tempat untuk Dilihat (data/peta/tempat-pilihan.json). Posisi, kotak, dan bentuk dalam piksel gambar peta, dihitung
 * tools/peta/tempat_pilihan.py dari objek OpenStreetMap lewat kamera peta isometrik; tidak ada yang diketik tangan.
 */
export type TempatPilihan = {
  id: string;
  nama: string;
  jenis: string;
  kelompok: string;
  warna: string;
  ringkasan: string;
  sumber: string;
  osm: string;
  /** Nama objek OSM yang menjadi titiknya (mis. mal untuk kawasan Nagoya). */
  nama_titik: string | null;
  lat: number;
  lng: number;
  px: number[];
  kotak: number[];
  bentuk: number[][];
  gambar: string;
};

export type Pilihan = {
  /** Tandai satu tempat (penanda membesar dan berwarna biru, bentuknya digaris), atau lepas semua. */
  tandai: (id: string | null) => void;
  /** Rapikan label Tempat untuk Dilihat; mengembalikan kotak label yang tampil untuk dicadangkan dari label biasa. */
  rapikan: () => DOMRect[];
  hapus: () => void;
};

const SVG = "http://www.w3.org/2000/svg";

/**
 * Penanda Tempat untuk Dilihat: overlay yang selalu terpasang (hanya lima), labelnya selalu tampil dan bisa diklik.
 * Sorotan diam tanpa denyut (PEDOMAN 4.8): penanda biru yang lebih besar, label terbalik, dan garis bentuk objek OSM-nya.
 */
export function pasangPilihan(
  O: typeof OpenSeadragon,
  v: OpenSeadragon.Viewer,
  daftar: TempatPilihan[],
  pilih: (t: TempatPilihan) => void,
): Pilihan {
  const pelacak: OpenSeadragon.MouseTracker[] = [];
  const tombol = new Map<string, HTMLButtonElement>();
  let bentuk: SVGSVGElement | null = null;
  let dipilih: string | null = null;
  for (const t of daftar) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "bch-pilihan";
    el.dataset.id = t.id;
    el.style.setProperty("--poi-warna", t.warna);
    el.setAttribute("aria-label", `${t.nama}, ${t.jenis}`);
    const titik = document.createElement("span");
    titik.className = "bch-pilihan-titik";
    titik.setAttribute("aria-hidden", "true");
    const nama = document.createElement("span");
    nama.className = "bch-pilihan-nama";
    nama.setAttribute("aria-hidden", "true");
    nama.textContent = t.nama;
    el.append(titik, nama);
    pelacak.push(new O.MouseTracker({ element: el, clickHandler: () => pilih(t) }));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pilih(t);
      }
    });
    v.addOverlay({
      element: el,
      location: v.viewport.imageToViewportCoordinates(new O.Point(t.px[0], t.px[1])),
      placement: O.Placement.CENTER,
      checkResize: false,
    });
    tombol.set(t.id, el);
  }
  const lepasBentuk = () => {
    if (bentuk) v.removeOverlay(bentuk as unknown as HTMLElement);
    bentuk = null;
  };
  return {
    tandai: (id) => {
      dipilih = id;
      for (const [k, el] of tombol) el.classList.toggle("bch-pilihan-dipilih", k === id);
      lepasBentuk();
      const t = daftar.find((x) => x.id === id);
      if (!t || t.bentuk.length < 3) return;
      const [x0, y0, x1, y1] = t.kotak;
      const w = Math.max(1, x1 - x0);
      const h = Math.max(1, y1 - y0);
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("class", "bch-pilihan-bentuk");
      svg.setAttribute("viewBox", `${x0} ${y0} ${w} ${h}`);
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      const poli = document.createElementNS(SVG, "polygon");
      poli.setAttribute("points", t.bentuk.map((p) => p.join(",")).join(" "));
      svg.append(poli);
      v.addOverlay({
        element: svg as unknown as HTMLElement,
        location: v.viewport.imageToViewportRectangle(x0, y0, w, h),
      });
      bentuk = svg;
    },
    rapikan: () => {
      // Yang dipilih dulu, lalu urutan data (urutan deretan kartu). Label yang tertimpa disembunyikan sampai disorot.
      const urut = [...tombol.values()].sort(
        (a, b) => Number(b.dataset.id === dipilih) - Number(a.dataset.id === dipilih),
      );
      const dipakai: DOMRect[] = [];
      for (const el of urut) {
        el.classList.remove("bch-poi-tabrak");
        const nama = el.querySelector<HTMLElement>(".bch-pilihan-nama");
        if (el.offsetParent === null || !nama) continue;
        const r = nama.getBoundingClientRect();
        if (dipakai.some((q) => tumpang(r, q))) el.classList.add("bch-poi-tabrak");
        else dipakai.push(r, el.getBoundingClientRect());
      }
      return dipakai;
    },
    hapus: () => {
      pelacak.forEach((p) => p.destroy());
      lepasBentuk();
      for (const el of tombol.values()) v.removeOverlay(el);
    },
  };
}

/** Area peta yang tidak tertutup panel, deretan kartu, dan bilah atas, dalam piksel elemen penampil. */
export type Area = { x0: number; y0: number; x1: number; y1: number };

let nomorTerbang = 0;

/**
 * Kamera terbang ke satu tempat dan meletakkan titiknya di tengah area bebas. Bila tujuan jauh, kamera mundur dulu
 * sampai asal dan tujuan sama-sama tampak, lalu maju ke tujuan. zoom = zoom gambar tetap (1 = piksel penuh); tanpa
 * zoom, lebar tampilan menyesuaikan kotak objeknya (paling sempit ±600 m). langsung = tanpa animasi.
 */
export function terbangKe(
  O: typeof OpenSeadragon,
  v: OpenSeadragon.Viewer,
  titik: number[],
  kotak: number[],
  area: Area,
  opsi: { zoom?: number; langsung?: boolean } = {},
) {
  const vp = v.viewport;
  const W = v.container.clientWidth;
  const H = v.container.clientHeight;
  const fw = Math.max(120, area.x1 - area.x0);
  const fh = Math.max(120, area.y1 - area.y0);
  const [x0, y0, x1, y1] = kotak;
  const zoomGambar = opsi.zoom ?? fw / Math.max((x1 - x0) * 2.2, ((y1 - y0) * 2.2 * fw) / fh, 2400);
  // Pusat layar digeser sejauh selisih pusat layar dan pusat area bebas, supaya titiknya jatuh di tengah area bebas.
  const dx = W / 2 - (area.x0 + fw / 2);
  const dy = H / 2 - (area.y0 + fh / 2);
  const tujuan = new O.Point(titik[0] + dx / zoomGambar, titik[1] + dy / zoomGambar);
  const nomor = ++nomorTerbang;
  const akhir = (langsung: boolean) => {
    if (nomor !== nomorTerbang) return;
    vp.zoomTo(vp.imageToViewportZoom(zoomGambar), undefined, langsung);
    vp.panTo(vp.imageToViewportCoordinates(tujuan), langsung);
  };
  if (opsi.langsung) return akhir(true);
  const kini = vp.viewportToImageCoordinates(vp.getCenter(true));
  const lebarKini = W / vp.viewportToImageZoom(vp.getZoom(true));
  const jarak = Math.hypot(tujuan.x - kini.x, tujuan.y - kini.y);
  if (jarak <= lebarKini * 0.7) return akhir(false);
  const tengah = new O.Point((kini.x + tujuan.x) / 2, (kini.y + tujuan.y) / 2);
  vp.zoomTo(vp.imageToViewportZoom(W / Math.max(lebarKini, jarak * 1.5)));
  vp.panTo(vp.imageToViewportCoordinates(tengah));
  v.addOnceHandler("animation-finish", () => akhir(false));
}

/** Titik di dalam area bebas (dengan jarak tepi), dalam piksel elemen penampil. */
export function titikTampak(O: typeof OpenSeadragon, v: OpenSeadragon.Viewer, titik: number[], area: Area, tepi = 24) {
  const p = v.viewport.imageToViewerElementCoordinates(new O.Point(titik[0], titik[1]));
  return p.x >= area.x0 + tepi && p.x <= area.x1 - tepi && p.y >= area.y0 + tepi && p.y <= area.y1 - tepi;
}

/** Street View Google di titik itu (URL Google Maps resmi, tanpa kunci API); Google memilih panorama terdekat. */
export const tautanStreetView = (lat: number, lng: number) =>
  `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

const derajat = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 5, maximumFractionDigits: 5 });

/** "1,12645° LU, 104,05349° BT" (koma desimal, PEDOMAN 2). */
export const formatKoordinat = (lat: number, lng: number) =>
  `${derajat.format(Math.abs(lat))}° ${lat >= 0 ? "LU" : "LS"}, ${derajat.format(Math.abs(lng))}° ${lng >= 0 ? "BT" : "BB"}`;
