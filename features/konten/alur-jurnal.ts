// Aturan main tulisan Jurnal: menyimpan, menerbitkan, menjadwalkan, menarik, dan mencatat versi. Hanya di server, dan
// tidak tahu cara penyimpanannya, jadi basis data apa pun di balik KontenStore memakai aturan yang sama.
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { infografikDok, teksDok } from "@/features/jurnal/dok";
import {
  kapanWib,
  NAMA_STATUS,
  periksaTerbit,
  PINDAH_STATUS,
  segarkan,
  sudahLewat,
  tanggalWib,
  type BarisJurnal,
  type IsiJurnal,
  type JenisVersi,
  type KeadaanJurnal,
  type RingkasJurnal,
  type StatusJurnal,
  type VersiJurnal,
} from "./jurnal";

/** Permintaan yang tidak sesuai aturan. Pesannya ditulis untuk pemilik. */
export class GalatAlur extends Error {
  constructor(
    pesan: string,
    readonly galat?: Record<string, string>,
  ) {
    super(pesan);
  }
}

const JENDELA_VERSI_MS = 10 * 60 * 1000;

const isiTerkunci = (lama: BarisJurnal, isi: IsiJurnal): IsiJurnal =>
  lama.pernah_terbit && lama.tayang ? { ...isi, slug: lama.tayang.slug } : isi;

export function simpanIsi(lama: BarisJurnal | null, isi: IsiJurnal, kini: Date): BarisJurnal {
  const pada = kapanWib(kini);
  if (!lama) {
    return {
      id: randomUUID(),
      revisi: 1,
      status: "draf",
      terbit_pada: null,
      diperbarui: null,
      pernah_terbit: false,
      kerja: isi,
      tayang: null,
      dibuat: pada,
      diubah: pada,
    };
  }
  const b = segarkan(lama, kini);
  return { ...b, revisi: b.revisi + 1, kerja: isiTerkunci(b, isi), diubah: pada };
}

/**
 * Menerbitkan yang sedang disunting. `waktu` kosong berarti sekarang, dan tulisan yang pernah terbit memakai tanggal
 * lamanya. Waktu yang belum lewat menjadikannya terjadwal.
 */
export function terbitkan(
  lama: BarisJurnal,
  o: { waktu: string | null; tandaiDiperbarui: boolean; infografikTerbit: readonly string[] },
  kini: Date,
): BarisJurnal {
  const b = segarkan(lama, kini);
  const kurang = periksaTerbit(b.kerja, o.infografikTerbit).filter((p) => !p.lolos);
  if (kurang.length) {
    throw new GalatAlur("Belum bisa terbit. Lengkapi dulu daftar periksanya.", Object.fromEntries(kurang.map((p) => [p.id, p.pesan])));
  }
  const lampau = b.terbit_pada && sudahLewat(b.terbit_pada, kini) ? b.terbit_pada : null;
  const terbit_pada = o.waktu ?? (b.pernah_terbit ? lampau : null) ?? kapanWib(kini);
  const nanti = !sudahLewat(terbit_pada, kini);
  if (nanti && b.status === "terbit") {
    throw new GalatAlur("Tulisan ini sudah terbit, jadi tidak bisa dijadwalkan. Tarik dulu bila perlu.", {
      waktu: "Pilih waktu yang sudah lewat.",
    });
  }
  return {
    ...b,
    revisi: b.revisi + 1,
    status: nanti ? "terjadwal" : "terbit",
    terbit_pada,
    diperbarui: o.tandaiDiperbarui && b.pernah_terbit ? tanggalWib(kapanWib(kini)) : b.diperbarui,
    pernah_terbit: b.pernah_terbit || !nanti,
    tayang: b.kerja,
    diubah: kapanWib(kini),
  };
}

export function ubahStatus(lama: BarisJurnal, ke: StatusJurnal, kini: Date): BarisJurnal {
  const b = segarkan(lama, kini);
  if (!PINDAH_STATUS[b.status].includes(ke)) {
    throw new GalatAlur(`Tulisan berstatus ${NAMA_STATUS[b.status]} tidak bisa diubah menjadi ${NAMA_STATUS[ke]}.`);
  }
  return { ...b, revisi: b.revisi + 1, status: ke, diubah: kapanWib(kini) };
}

/**
 * Versi yang dicatat untuk satu simpanan, atau null bila isinya sama dengan versi terakhir. Simpanan otomatis yang
 * berdekatan digabung supaya riwayatnya ringkas, kecuali bila isinya mendadak jauh lebih pendek: versi panjangnya
 * dipertahankan, karena itulah yang dicari saat ada teks terhapus.
 */
export function versiBerikut(terakhir: VersiJurnal | undefined, b: BarisJurnal, jenis: JenisVersi, kini: Date): VersiJurnal | null {
  const pada = kapanWib(kini);
  if (terakhir && jenis === "otomatis") {
    if (isDeepStrictEqual(terakhir.isi, b.kerja)) return null;
    const panjang = (i: IsiJurnal) => teksDok(i.dok).join("").length;
    const terpotong = panjang(terakhir.isi) - panjang(b.kerja) > Math.max(200, panjang(terakhir.isi) * 0.3);
    const dekat = kini.getTime() - Date.parse(terakhir.mulai) < JENDELA_VERSI_MS;
    if (terakhir.jenis === "otomatis" && dekat && !terpotong) return { ...terakhir, pada, isi: b.kerja };
  }
  return { id: randomUUID(), jurnal_id: b.id, jenis, mulai: pada, pada, isi: b.kerja };
}

/** Tulisan yang tayang atau terjadwal dan memuat infografik ini. */
export const pemakaiInfografik = (daftar: BarisJurnal[], slug: string): IsiJurnal[] =>
  daftar.flatMap((b) => ((b.status === "terbit" || b.status === "terjadwal") && b.tayang && infografikDok(b.tayang.dok).includes(slug) ? [b.tayang] : []));

export function keadaan(mentah: BarisJurnal, kini: Date): KeadaanJurnal {
  const b = segarkan(mentah, kini);
  return {
    id: b.id,
    revisi: b.revisi,
    status: b.status,
    terbit_pada: b.terbit_pada,
    diperbarui: b.diperbarui,
    pernah_terbit: b.pernah_terbit,
    diubah: b.diubah,
    ada_perubahan: b.tayang !== null && !isDeepStrictEqual(b.kerja, b.tayang),
  };
}

export const ringkas = (b: BarisJurnal, kini: Date): RingkasJurnal => ({
  ...keadaan(b, kini),
  judul: b.kerja.judul,
  slug_tayang: b.tayang?.slug ?? null,
});
