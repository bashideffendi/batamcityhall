// Memilih tabel yang layak digambar dan menyiapkan angkanya. Tabel penyedia banyak yang berisi nol semua, mencampur
// satuan, atau salah titik ("1,75" lalu "1.754"), jadi yang digambar hanya yang lolos semua syarat di bawah. Yang tidak
// lolos tetap tampil sebagai tabel. Lebih baik tanpa diagram daripada diagram yang menyesatkan.
import type { Dataset, Pratinjau } from "./data";

export type SeriDiagram = { nama: string; warna: 1 | 2 | 3 };
export type BarisDiagram = { nama: string; nilai: number[]; teks: string };
export type Diagram = {
  /** batang: satu baris per rincian. kolom: satu kolom per tahun. */
  bentuk: "batang" | "kolom";
  /** "Orang, semester 1 tahun 2024" */
  keterangan: string;
  /** Tabelnya memuat tahun lain yang tidak digambar. */
  adaPeriodeLain: boolean;
  seri: SeriDiagram[];
  baris: BarisDiagram[];
};

const ANGKA = /^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d+)?$/;
/** Angka gaya Indonesia: "225.144" dan "85,33". Selain itu null, termasuk "78.76" yang tidak jelas maksudnya. */
export const angka = (s: string): number | null =>
  ANGKA.test(s) ? Number(s.replaceAll(".", "").replace(",", ".")) : null;

/** Lolos semua syarat, tetapi angkanya bertentangan dengan tahun lain atau satuannya salah di penyedia (diperiksa satu per
 *  satu, 31 Des 2026). Tabelnya tetap tampil. */
const TANPA_DIAGRAM: [slug: RegExp, sebab: string][] = [
  [
    /guru-(tk-berdasarkan|tk-menurut-kecamatan-berdsarkan|taman-kanak-kanak)/,
    "Batu Aji 5 guru TK, padahal 104 di tahun 2022",
  ],
  [/guru-sekolah-menengah-pertama/, "Sagulung 60 guru SMP, padahal 487 di tabel lain untuk tahun yang sama"],
  [/smp-berdsarkan-status-negeri-dan-swasta-tahun-2025$/, "Sagulung 6 SMP swasta, padahal 18 di tahun 2023"],
  [
    /siswa-(tk|taman-kanak-kanak)-.*(2023|semester-1)|siswa-tk-berdasarkan/,
    "Sagulung 72 siswa TK, padahal 2.143 di tahun 2022",
  ],
  [/^statistik-jumlah-tk-menurut-kecamatan-tahun-2022$/, "Bulang 52 TK, tahun lain 2 atau 3"],
  [
    /sekolah-(dasar-sd|menengah-pertama-smp)-di-kota-batam-semester-1/,
    "Batu Aji berbeda dengan tabel lain untuk tahun yang sama",
  ],
  [/terdaftar-menurut-jenis-kelamin--5$/, "lulusan SMP melonjak dari 417 menjadi 13.559"],
  [/terdaftar-menurut-jenis-kecamatan-tah-2$/, "Batam Kota 140 orang, padahal ribuan di tahun lain"],
  [/laki-laki-menurut-pekerjaan-di-kota-batam$/, "jenis pekerjaannya tidak disebut"],
  [/fasilitas-kesehatan-menurut-jenisnya/, "satuannya orang, padahal isinya bangunan"],
  [/panjang-jalan-kondisi-baik-di-kota-batam-tahun-2023/, "satuannya unit, padahal isinya kilometer"],
  [/^produksi-tanaman-buah-buahan/, "satuannya hektare, padahal isinya hasil panen"],
  [/produksi-tanaman-palawija-di-kota-batam/, "ubi jalar 408, tanaman lain 1 sampai 11"],
  [/produktivitas-tanaman/, "satuannya hektare atau ton, padahal isinya hasil per hektare"],
  [/nilai-produksi-perikanan-budidaya-air-tawar/, "satuannya rupiah, padahal nilainya ratusan"],
  [/bpp-wkpp/, "barisnya mencampur balai, wilayah, orang, dan kelompok"],
];

const SATUAN: Record<string, string> = {
  "km koridor": "Kilometer",
  "%": "Persen",
  ha: "Hektare",
  "kw/ha": "Kuintal per hektare",
  km: "Kilometer",
  rp: "Rupiah",
  usd: "Dolar AS",
  kelomok: "Kelompok",
};
/** Satuan dari penyedia dengan huruf besar yang seragam: "jiwa" menjadi "Jiwa", "Ha" menjadi "Hektare". */
export const satuanRapi = (s?: string | null) => {
  const t = s?.replace(/\s+/g, " ").trim();
  return t && t !== "Jumlah" ? (SATUAN[t.toLowerCase()] ?? t.charAt(0).toUpperCase() + t.slice(1)) : null;
};

/** Satuan yang wajar bernilai pecahan. Untuk satuan lain (orang, unit, sekolah), "1,18" berarti 1.180 yang salah titik. */
const BISA_PECAHAN = /hektare|ton|kuintal|kilometer|meter|persen|rupiah|dolar/i;

type Waktu = { urut: number; semester: number; nama: string };
/** "Tahun 2024 Semester 1" atau "2024". Kolom yang memuat kata lain bukan kolom waktu. */
function waktuKolom(k: string): Waktu | null {
  const tahun = k.match(/(?<!\d)20[0-4]\d(?!\d)/g);
  if (tahun?.length !== 1) return null;
  const semester = Number(k.match(/semester\s*([12])/i)?.[1] ?? 0);
  if (/[a-z0-9]/i.test(k.replace(tahun[0], "").replace(/tahun|semester\s*[12]/gi, ""))) return null;
  return {
    urut: Number(tahun[0]) * 10 + semester,
    semester,
    nama: semester ? `semester ${semester} tahun ${tahun[0]}` : `tahun ${tahun[0]}`,
  };
}

// Dua kolom yang bila dijumlahkan menjadi keseluruhannya. Warnanya mengikuti nama, bukan urutan kolom di tabel.
const PASANGAN: [RegExp, SeriDiagram][][] = [
  [
    [/perempuan/i, { nama: "Perempuan", warna: 1 }],
    [/laki/i, { nama: "Laki-laki", warna: 2 }],
  ],
  [
    [/negeri/i, { nama: "Negeri", warna: 1 }],
    [/swasta/i, { nama: "Swasta", warna: 2 }],
  ],
  [
    [/tidak aktif/i, { nama: "Tidak Aktif", warna: 2 }],
    [/aktif/i, { nama: "Aktif", warna: 1 }],
  ],
];
function pasanganKolom(kolom: string[]): SeriDiagram[] | null {
  if (kolom.length !== 2) return null;
  for (const aturan of PASANGAN) {
    const seri = kolom.map((k) => aturan.find(([re]) => re.test(k))?.[1]);
    if (seri[0] && seri[1] && seri[0] !== seri[1]) return seri as SeriDiagram[];
  }
  return null;
}

/** Baris yang masing-masing mengukur hal lain, atau baris jumlah, tidak boleh dibandingkan panjang batangnya. */
const UKURAN_SENDIRI =
  /^(jumlah|total|persentase|rata-rata|rasio|cakupan|nilai|luas|indeks|volume|angka|ketersediaan|kota batam$)/i;
/** Urutan yang punya arti: bulan, umur, jenjang, golongan. Tidak diurutkan ulang menurut besarnya. */
const BERURUT =
  /^(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|tw|triwulan|golongan|eselon|esselon|[<>≥≤\d]|tidak.*sekolah|belum.*sekolah|sd\b|smp|sltp|sma|slta|smk|di\b|d-?[i1234]|s-?[123]\b)/i;

const jangkauan = (n: number[]) => {
  const isi = n.filter((v) => v > 0);
  return isi.length ? Math.max(...isi) / Math.min(...isi) : Infinity;
};
/** Tanda data yang salah salin di penyedia: banyak nol, nol di antara angka besar, angka besar yang sama persis di
 *  beberapa baris, angka yang ribuan kali angka lain, atau pecahan yang bercampur dengan ribuan. */
function wajar(n: number[], satuan: string | null): boolean {
  const isi = n.filter((v) => v > 0).sort((a, b) => a - b);
  if (isi.length < 3 || isi.length * 3 < n.length * 2) return false;
  if (isi.length < n.length && isi[Math.floor(isi.length / 2)] >= 20) return false;
  const kembar = (min: number, kali: number) => isi.some((v) => v >= min && isi.filter((x) => x === v).length >= kali);
  if (kembar(100, 2) || kembar(10, 3)) return false;
  // Rupiah miliaran tidak muat di ujung batang; lebih jelas dibaca di tabel.
  if (isi.at(-1)! >= 1e9 || (satuan === "Persen" && isi.at(-1)! > 100)) return false;
  return jangkauan(n) <= (n.some((v) => !Number.isInteger(v)) ? 400 : 1000);
}

const besarAwal = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tulis = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

export function diagramDari(
  d: Pick<Dataset, "slug" | "judul" | "jenis" | "penyedia" | "jumlah" | "periode" | "satuan" | "catatan">,
  p: Pratinjau | null,
): Diagram | null {
  // Hanya tabel Satu Data Kota Batam yang bentuknya seragam (rincian di kolom pertama, sisanya angka).
  if (!p || d.jenis !== "tabel" || d.penyedia !== "Satu Data Kota Batam" || p.baris.length !== d.jumlah) return null;
  if (d.catatan.length || TANPA_DIAGRAM.some(([re]) => re.test(d.slug))) return null;
  const kolom = p.kolom.slice(1);
  const seri = pasanganKolom(kolom);
  const satuan = satuanRapi(d.satuan) ?? (seri?.some((s) => s.nama === "Perempuan") ? "Orang" : null);
  if (!satuan || /,|\/.*\//.test(satuan)) return null;
  const isi = p.baris.map((b) => b.slice(1).map(angka));
  if (!kolom.length || isi.some((b) => b.some((v) => v === null))) return null;
  const n = isi as number[][];
  if (!BISA_PECAHAN.test(satuan) && n.some((b) => b.some((v) => !Number.isInteger(v)))) return null;
  const waktu = kolom.map(waktuKolom);
  const berwaktu = waktu.every((w) => w !== null) && new Set(waktu.map((w) => w!.semester)).size === 1;
  const urutan = berwaktu ? waktu.map((w, i) => ({ ...w!, i })).sort((a, b) => a.urut - b.urut) : [];
  const judul = (s: string | null) => [satuan, s].filter(Boolean).join(", ");

  // Satu ukuran sepanjang beberapa tahun.
  if (n.length === 1) {
    const deret = urutan.map((w) => n[0][w.i]);
    if (deret.length < 3 || urutan[0].semester || deret.some((v) => v <= 0) || jangkauan(deret) < 1.03) return null;
    if (deret.some((v, i) => i > 0 && jangkauan([v, deret[i - 1]]) > 4)) return null;
    const th = urutan.map((w) => String(Math.floor(w.urut / 10)));
    return {
      bentuk: "kolom",
      keterangan: judul(`${th[0]} sampai ${th.at(-1)}`),
      adaPeriodeLain: false,
      seri: [{ nama: besarAwal(p.baris[0][0].trim()), warna: 3 }],
      baris: th.map((t, i) => ({ nama: t, nilai: [deret[i]], teks: tulis(deret[i]) })),
    };
  }

  if (n.length < 3 || n.length > 20) return null;
  const nama = p.baris.map((b) => besarAwal(b[0].replace(/\s+/g, " ").trim()));
  if (new Set(nama).size < nama.length || nama.some((x) => !x || x.length > 44 || UKURAN_SENDIRI.test(x))) return null;

  let pakai: number[][];
  const semester = d.judul.match(/semester\s*([12])/i)?.[1];
  let kapan = d.periode
    ? `${semester ? `semester ${semester} ` : ""}tahun ${d.periode.replace("–", " sampai ")}`
    : null;
  if (seri) pakai = n;
  else if (berwaktu) {
    const akhir = urutan.at(-1)!;
    // Tahun terakhir hanya dipercaya bila sejalan dengan tahun sebelumnya.
    for (let i = 1; i < urutan.length; i++) {
      const [a, b] = [urutan[i - 1].i, urutan[i].i];
      const jumlah = (k: number) => n.reduce((s, r) => s + r[k], 0);
      if (jumlah(a) > 0 && jangkauan([jumlah(a), jumlah(b)]) > 3) return null;
      if (n.some((r) => Math.min(r[a], r[b]) >= 1 && Math.max(r[a], r[b]) >= 100 && jangkauan([r[a], r[b]]) > 6))
        return null;
    }
    pakai = n.map((r) => [r[akhir.i]]);
    kapan = akhir.nama;
  } else if (kolom.length === 1) pakai = n;
  else return null;

  const total = pakai.map((r) => r.reduce((a, b) => a + b, 0));
  if (!wajar(total, satuan) || new Set(total).size < 3) return null;
  const baris = pakai.map((nilai, i) => ({ nama: nama[i], nilai, teks: tulis(total[i]) }));
  if (nama.filter((x) => BERURUT.test(x)).length < 3) {
    const besar = new Map(baris.map((b, i) => [b, total[i]]));
    baris.sort((a, b) => besar.get(b)! - besar.get(a)!);
  }
  return {
    bentuk: "batang",
    keterangan: judul(kapan),
    adaPeriodeLain: berwaktu && urutan.length > 1,
    seri: seri ?? [{ nama: satuan, warna: 1 }],
    baris,
  };
}
