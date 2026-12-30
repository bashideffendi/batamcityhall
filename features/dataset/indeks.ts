// Baris ringkas untuk daftar dan pencarian dataset. Dipakai di server dan di peramban, jadi tanpa impor katalog.
import { cariDi } from "@/features/cari/cocok";

/** Nama pendek karena dikirim ke peramban untuk ratusan dataset sekaligus. */
export type BarisDataset = {
  /** alamat */
  s: string;
  /** judul */
  j: string;
  /** nama tema */
  t: string;
  /** penyedia */
  p: string;
  /** produsen data */
  d: string;
  /** tahun, kosong bila penyedia tidak menyebutnya */
  h: string;
  /** isi, misalnya "12 baris" */
  i: string;
};

/** Kata yang dipakai warga untuk judul yang ditulis dengan istilah kantor. */
const KATA_LAIN: [judul: RegExp, kata: string][] = [
  [/\b(sd|smp|sma|smk|slb|tk|paud|skb|mts|madrasah)\b/i, "sekolah"],
  [/wisman|mancanegara/i, "wisman turis wisatawan"],
  [/kapal penumpang|pelabuhan/i, "feri"],
  [/\bakt[ae]\b/i, "akta akte"],
  [/trans batam/i, "bus"],
  [/puskesmas|pustu/i, "faskes klinik"],
  [/\bikm\b|\bumkm\b|industri kecil/i, "ikm umkm usaha kecil"],
];

/** "2021–2023" menjadi [2021, 2022, 2023]. */
export function tahunDari(h: string): number[] {
  const th = (h.match(/\d{4}/g) ?? []).map(Number);
  if (!th.length) return [];
  const [awal, akhir] = [th[0], th[th.length - 1]];
  return Array.from({ length: Math.max(0, akhir - awal) + 1 }, (_, i) => awal + i);
}

/** Nama kantor hanya ikut dicari bila kantornya yang disebut. Tanpa ini "penduduk" menemukan semua data dari Dinas
 *  Kependudukan, termasuk yang isinya bukan penduduk. */
const CARI_KANTOR = /\b(dinas|badan|bagian|kantor|sekretariat|satuan|kecamatan)\s+\S/i;

export const cariBaris = (baris: BarisDataset[], q: string): BarisDataset[] => {
  const kantor = CARI_KANTOR.test(q);
  return cariDi(baris, q, (b) => [
    b.j,
    KATA_LAIN.flatMap(([judul, kata]) => (judul.test(b.j) ? kata : [])).join(" "),
    b.p,
    kantor ? b.d : "",
    tahunDari(b.h).join(" "),
  ]);
};
