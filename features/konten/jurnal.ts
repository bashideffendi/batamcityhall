// Bentuk tulisan Jurnal di dashboard: isi, status, jadwal, dan pemeriksaan sebelum terbit. Dipakai server dan peramban.
import { z } from "zod";
import { DOK_KOSONG, gambarDok, infografikDok, SkemaDok, SkemaGambar, tautanDok, teksBersih, teksDok } from "@/features/jurnal/dok";
import { tanggalTulisan } from "@/features/jurnal/data";
import { atasNamaRedaksi, TOPIK } from "@/features/jurnal/rubrik";
import { diKelompok, NAMA_RUBRIK } from "@/lib/rubrik";
import { KECAMATAN } from "@/lib/data/konstanta";
import { POLA_SLUG } from "./skema";

export const STATUS_JURNAL = ["draf", "tinjau", "terjadwal", "terbit", "ditarik"] as const;
export type StatusJurnal = (typeof STATUS_JURNAL)[number];
export const NAMA_STATUS: Record<StatusJurnal, string> = {
  draf: "Draf",
  tinjau: "Siap Tinjau",
  terjadwal: "Terjadwal",
  terbit: "Terbit",
  ditarik: "Ditarik",
};

/** Perpindahan status selain menerbitkan. Tulisan yang sudah terbit hanya bisa ditarik, tidak kembali menjadi draf diam-diam. */
export const PINDAH_STATUS: Record<StatusJurnal, StatusJurnal[]> = {
  draf: ["tinjau"],
  tinjau: ["draf"],
  terjadwal: ["tinjau", "draf"],
  terbit: ["ditarik"],
  ditarik: ["draf"],
};

const teks = (nama: string, maks: number) =>
  z
    .string()
    .transform((s) => teksBersih(s).trim())
    .pipe(z.string().max(maks, { error: `${nama} paling banyak ${maks} karakter.` }));

/** Penomoran dan tanda butir dibuang, karena halaman tulisan menomori sendiri. */
const barisRujukan = (s: string) => s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim();
export const pecahRujukan = (s: string) => s.split(/\r?\n/).map(barisRujukan).filter(Boolean);

/** Isi yang disunting. Longgar, supaya draf yang belum lengkap tetap tersimpan. Kelengkapannya diperiksa saat terbit. */
export const SkemaIsiJurnal = z.object({
  judul: teks("Judul", 160),
  slug: z
    .string()
    .trim()
    .max(80, { error: "Alamat paling banyak 80 karakter." })
    .refine((s) => !s || POLA_SLUG.test(s), { error: "Hanya huruf kecil, angka, dan tanda hubung." }),
  penulis: teks("Penulis", 80),
  // Kosong berarti belum dipilih.
  rubrik: z.enum(["", ...NAMA_RUBRIK], { error: "Pilih rubrik dari daftar." }),
  topik: z.enum(["", ...TOPIK], { error: "Pilih topik dari daftar." }),
  wilayah: z.enum(["", ...KECAMATAN], { error: "Pilih kecamatan dari daftar." }),
  ringkasan: teks("Ringkasan", 300),
  gambar: SkemaGambar.nullable(),
  dok: SkemaDok,
  rujukan: teks("Tiap rujukan", 600)
    .array()
    .max(40, { error: "Rujukan paling banyak 40." })
    .transform((d) => d.map(barisRujukan).filter(Boolean)),
  terkait: z
    .object({
      judul: teks("Judul bacaan", 200),
      href: z.string().max(300).regex(/^\/(?![/\\])[^\s"'<>\\]*$/, { error: "Baca Juga hanya halaman di situs ini." }),
      jenis: teks("Jenis bacaan", 40),
    })
    .array()
    .max(3, { error: "Baca Juga paling banyak tiga." }),
});
export type IsiJurnal = z.output<typeof SkemaIsiJurnal>;

export type BarisJurnal = {
  id: string;
  /** Naik satu tiap simpan. Simpanan dengan nomor lama ditolak, supaya dua tab tidak saling menimpa. */
  revisi: number;
  status: StatusJurnal;
  /** Waktu terbit WIB, misalnya "2026-12-29T08:00:00+07:00". */
  terbit_pada: string | null;
  /** Tanggal "Diperbarui" di halaman tulisan (YYYY-MM-DD). Hanya untuk perubahan isi yang berarti. */
  diperbarui: string | null;
  /** Alamat tulisan yang pernah terbit tidak berubah lagi, supaya tautan yang sudah dibagikan tetap jalan. */
  pernah_terbit: boolean;
  /** Yang sedang disunting. Simpan otomatis hanya mengubah bagian ini. */
  kerja: IsiJurnal;
  /** Yang dibaca pembaca, atau yang akan tampil pada jadwalnya. */
  tayang: IsiJurnal | null;
  dibuat: string;
  diubah: string;
};

export type JenisVersi = "otomatis" | "terbit" | "jadwal" | "kembali";
export type VersiJurnal = {
  id: string;
  jurnal_id: string;
  jenis: JenisVersi;
  /** Awal jendela simpan otomatis. */
  mulai: string;
  pada: string;
  isi: IsiJurnal;
};

/** Keadaan tulisan untuk layar penyuntingan, tanpa isinya. */
export type KeadaanJurnal = Omit<BarisJurnal, "kerja" | "tayang" | "dibuat"> & { ada_perubahan: boolean };
export type RingkasJurnal = KeadaanJurnal & { judul: string; slug_tayang: string | null };
export type RingkasVersi = Pick<VersiJurnal, "id" | "jenis" | "pada"> & { judul: string; kata: number };

/** Waktu setempat Batam (WIB, UTC+7) dalam bentuk yang bisa dibaca Date dan urut sebagai teks. */
export const kapanWib = (d: Date) => `${new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 19)}+07:00`;
export const gabungWib = (tanggal: string, jam: string) => `${tanggal}T${jam}:00+07:00`;
export const tanggalWib = (s: string) => s.slice(0, 10);
export const jamWib = (s: string) => s.slice(11, 16);
export const teksJam = (s: string) => `pukul ${jamWib(s).replace(":", ".")} WIB`;
export const teksWaktu = (s: string) => `${tanggalTulisan(tanggalWib(s))} ${teksJam(s)}`;

export const sudahLewat = (waktu: string, kini: Date) => Date.parse(waktu) <= kini.getTime();

/** Satu-satunya penentu apakah tulisan boleh dibaca publik. */
export const sudahTayang = (b: Pick<BarisJurnal, "status" | "terbit_pada" | "tayang">, kini: Date) =>
  Boolean(b.tayang && b.terbit_pada && (b.status === "terbit" || b.status === "terjadwal") && sudahLewat(b.terbit_pada, kini));

/** Tulisan terjadwal yang jamnya sudah lewat sudah terbit, walau belum ada yang membuka dashboard. */
export const segarkan = (b: BarisJurnal, kini: Date): BarisJurnal =>
  b.status === "terjadwal" && sudahTayang(b, kini) ? { ...b, status: "terbit", pernah_terbit: true } : b;

export type HasilPeriksa = { id: string; nama: string; lolos: boolean; pesan: string };

/**
 * Yang wajib lengkap sebelum tulisan terbit. Dipakai daftar periksa di layar dan ditegakkan lagi di server.
 * `infografikTerbit` berisi alamat infografik yang sudah terbit.
 */
export function periksaTerbit(isi: IsiJurnal, infografikTerbit: readonly string[]): HasilPeriksa[] {
  const di = gambarDok(isi.dok);
  const kurang = (kunci: "alt" | "kredit") => {
    const bagian = [
      ...(isi.gambar && !isi.gambar[kunci].trim() ? ["gambar utama"] : []),
      ...di.flatMap((g, i) => (g[kunci].trim() ? [] : [`gambar ke-${i + 1} di isi`])),
    ];
    return bagian.length ? `Belum ada di ${bagian.join(", ")}.` : "";
  };
  const alamatDiRujukan = isi.rujukan.findIndex((r) => /https?:|www\./i.test(r));
  const butir = (id: string, nama: string, pesan: string): HasilPeriksa => ({ id, nama, lolos: !pesan, pesan });
  const wajib = (ada: unknown, pesan: string) => (ada ? "" : pesan);
  const opini = diKelompok(isi.rubrik, "opini");
  const belumTerbit = infografikDok(isi.dok).filter((s) => !infografikTerbit.includes(s));

  return [
    butir("judul", "Judul", wajib(isi.judul, "Tulis judulnya.")),
    butir("slug", "Alamat", wajib(isi.slug, "Isi alamat tulisannya.")),
    butir("ringkasan", "Ringkasan", wajib(isi.ringkasan, "Tulis satu atau dua kalimat di bawah judul.")),
    butir(
      "penulis",
      "Penulis",
      wajib(isi.penulis, "Isi nama penulisnya.") || (opini && atasNamaRedaksi(isi.penulis) ? "Opini ditulis atas nama orang, bukan Redaksi." : ""),
    ),
    butir("rubrik", "Rubrik", wajib(isi.rubrik, "Pilih rubriknya.")),
    butir("topik", "Topik", wajib(isi.topik, "Pilih topiknya.")),
    butir("isi", "Isi", wajib(teksDok(isi.dok).length, "Isinya masih kosong.")),
    butir("gambar", "Gambar Utama", wajib(isi.gambar, "Unggah satu gambar.")),
    butir("alt", "Teks Alternatif", wajib(isi.gambar || di.length, "Menunggu gambar utama.") || kurang("alt")),
    butir("kredit", "Kredit Gambar", wajib(isi.gambar || di.length, "Menunggu gambar utama.") || kurang("kredit")),
    butir(
      "rujukan",
      "Rujukan",
      // Opini boleh tanpa rujukan, karena isinya pendapat penulisnya.
      wajib(opini || isi.rujukan.length, "Tulis paling sedikit satu dokumen atau narasumber.") ||
        (alamatDiRujukan >= 0 ? `Rujukan ke-${alamatDiRujukan + 1} memuat alamat situs. Tulis nama dokumennya saja.` : ""),
    ),
    ...(belumTerbit.length
      ? [butir("infografik", "Infografik", `Belum terbit atau sudah dihapus: ${belumTerbit.join(", ")}. Terbitkan infografiknya, atau hapus dari isi.`)]
      : []),
    // PEDOMAN 2.9: tulisan tidak menaut ke situs pemerintah. Butir ini hanya muncul bila ada yang perlu dibetulkan.
    ...(tautanDok(isi.dok).some((h) => /^https:\/\/([^/]+\.)?go\.id(?=[/:?#]|$)/i.test(h))
      ? [butir("tautan", "Tautan", "Ada tautan ke situs pemerintah. Pindahkan nama dokumennya ke Rujukan.")]
      : []),
  ];
}

export const isiKosong = (penulis: string): IsiJurnal => ({
  judul: "",
  slug: "",
  penulis,
  rubrik: "",
  topik: "",
  wilayah: "",
  ringkasan: "",
  gambar: null,
  dok: DOK_KOSONG,
  rujukan: [],
  terkait: [],
});
