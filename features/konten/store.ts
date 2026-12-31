// Penyimpanan konten admin. Hanya di server. Mengikuti modeKiriman, sama dengan Tukang Langganan:
// basisdata = PostgreSQL, contoh = memori (dev dan e2e), mati = tidak ada (situs memakai berkas repo saja).
import { randomUUID } from "node:crypto";
import { AGENDA_REPO } from "@/features/agenda/data";
import { KOMUNITAS_REPO } from "@/features/komunitas/data";
import { modeKiriman, type Env } from "@/features/tukang/mode";
import { ambilBasisData } from "@/lib/basisdata";
import type { BarisJurnal, VersiJurnal } from "./jurnal";
import type { InputAgenda, InputFoto, InputInfografik, InputKomunitas, InputLoker, InputUbahanFoodCourt, InputUbahanMakan } from "./skema";
import type { BarisUbahan, BarisUbahanFoodCourt } from "./ubahan";

export type BarisFoto = InputFoto & { id: string };
export type BarisAgenda = InputAgenda & { id: string };
export type BarisLoker = InputLoker & { id: string };
export type BarisKomunitas = InputKomunitas & { id: string };
export type BarisInfografik = InputInfografik & { id: string };

export interface KontenStore {
  /** Semua tulisan apa pun statusnya. Yang boleh dibaca publik ditentukan sudahTayang() di jurnal.ts. */
  jurnal(): Promise<BarisJurnal[]>;
  satuJurnal(id: string): Promise<BarisJurnal | null>;
  /**
   * Menyimpan baris dan versinya sekaligus. `dasar` adalah revisi yang dibaca sebelum diubah, atau null untuk tulisan
   * baru. Bila barisnya sudah berubah sejak itu, GalatRevisi. Versi dengan id yang sudah ada diperbarui.
   */
  simpanJurnal(b: BarisJurnal, dasar: number | null, versi: VersiJurnal | null): Promise<void>;
  /** Terbaru lebih dulu. */
  versiJurnal(id: string, batas?: number): Promise<VersiJurnal[]>;
  satuVersi(jurnalId: string, versiId: string): Promise<VersiJurnal | null>;
  /** Tulisan beserta semua versinya. */
  hapusJurnal(id: string): Promise<void>;
  foto(): Promise<BarisFoto[]>;
  tambahFoto(d: InputFoto): Promise<void>;
  hapusFoto(id: string): Promise<void>;
  agenda(semua: boolean): Promise<BarisAgenda[]>;
  simpanAgenda(d: InputAgenda): Promise<void>;
  hapusAgenda(id: string): Promise<void>;
  /** Urut nama. */
  komunitas(semua: boolean): Promise<BarisKomunitas[]>;
  simpanKomunitas(d: InputKomunitas): Promise<void>;
  hapusKomunitas(id: string): Promise<void>;
  loker(semua: boolean): Promise<BarisLoker[]>;
  simpanLoker(d: InputLoker): Promise<void>;
  hapusLoker(id: string): Promise<void>;
  ubahanMakan(): Promise<BarisUbahan[]>;
  simpanUbahanMakan(d: InputUbahanMakan): Promise<void>;
  hapusUbahanMakan(tempatId: string): Promise<void>;
  ubahanFoodCourt(): Promise<BarisUbahanFoodCourt[]>;
  simpanUbahanFoodCourt(d: InputUbahanFoodCourt): Promise<void>;
  hapusUbahanFoodCourt(foodCourtId: string): Promise<void>;
  infografik(semua: boolean): Promise<BarisInfografik[]>;
  simpanInfografik(d: InputInfografik): Promise<void>;
  hapusInfografik(id: string): Promise<void>;
  /** Mengembalikan alamat publik berkas. */
  unggah(nama: string, isi: Buffer, tipe: string): Promise<string>;
  /** Isi berkas unggahan, untuk penyimpanan yang tidak punya alamat publik sendiri. Selain itu null. */
  berkas(nama: string): Promise<Berkas | null>;
}

type Berkas = { isi: Buffer; tipe: string };

export type Memori = {
  jurnal: BarisJurnal[];
  versi: VersiJurnal[];
  berkas: Map<string, Berkas>;
  foto: BarisFoto[];
  agenda: BarisAgenda[];
  komunitas: BarisKomunitas[];
  loker: BarisLoker[];
  makan: BarisUbahan[];
  foodcourt: BarisUbahanFoodCourt[];
  infografik: BarisInfografik[];
};

export const memoriKosong = (): Memori => ({
  jurnal: [],
  versi: [],
  berkas: new Map(),
  foto: [],
  agenda: [],
  komunitas: [],
  loker: [],
  makan: [],
  foodcourt: [],
  infografik: [],
});

function memori(): Memori {
  const g = globalThis as unknown as { __bchKonten?: Memori };
  // Sama dengan basis data yang baru disiapkan: daftar komunitas dan agenda dari repo sudah ada di dalamnya.
  return (g.__bchKonten ??= { ...memoriKosong(), agenda: [...AGENDA_REPO], komunitas: [...KOMUNITAS_REPO] });
}

/** Alamat berkas unggahan yang disajikan situs ini sendiri (app/api/konten/gambar). */
export const AWALAN_BERKAS = "/api/konten/gambar/";

/** Urutan nama menurut abjad Indonesia, tanpa bergantung pada pengaturan basis data. */
export const urutNama = <T extends { nama: string }>(daftar: T[]) => [...daftar].sort((a, b) => a.nama.localeCompare(b.nama, "id"));

/** Yang bertanggal lebih dulu, lalu nama. */
export const urutAgenda = (a: BarisAgenda, b: BarisAgenda) =>
  (a.mulai ?? "9999").localeCompare(b.mulai ?? "9999") || a.nama.localeCompare(b.nama, "id");

const pasang = <T extends { id: string }>(daftar: T[], baris: T) => {
  const i = daftar.findIndex((x) => x.id === baris.id);
  if (i >= 0) daftar[i] = baris;
  else daftar.push(baris);
};

export function storeContoh(m: Memori = memori()): KontenStore {
  return {
    jurnal: async () => [...m.jurnal],
    satuJurnal: async (id) => m.jurnal.find((j) => j.id === id) ?? null,
    simpanJurnal: async (b, dasar, versi) => {
      const kini = m.jurnal.find((j) => j.id === b.id);
      if ((kini?.revisi ?? null) !== dasar) throw new GalatRevisi(kini?.revisi ?? 0);
      // Draf boleh beralamat sama. Yang harus unik adalah alamat yang dibaca atau akan dibaca publik.
      if (b.tayang && m.jurnal.some((j) => j.id !== b.id && j.tayang?.slug === b.tayang?.slug)) throw new GalatSlugGanda();
      pasang(m.jurnal, b);
      if (versi) pasang(m.versi, versi);
    },
    // Versi baru selalu ditambahkan di akhir.
    versiJurnal: async (id, batas = Infinity) =>
      m.versi
        .filter((v) => v.jurnal_id === id)
        .reverse()
        .slice(0, batas),
    satuVersi: async (jurnalId, versiId) => m.versi.find((v) => v.jurnal_id === jurnalId && v.id === versiId) ?? null,
    hapusJurnal: async (id) => {
      m.jurnal = m.jurnal.filter((j) => j.id !== id);
      m.versi = m.versi.filter((v) => v.jurnal_id !== id);
    },
    foto: async () => [...m.foto],
    tambahFoto: async (d) => void m.foto.push({ ...d, id: randomUUID() }),
    hapusFoto: async (id) => void (m.foto = m.foto.filter((f) => f.id !== id)),
    agenda: async (semua) => m.agenda.filter((a) => semua || a.terbit).sort(urutAgenda),
    simpanAgenda: async (d) => pasang(m.agenda, { ...d, id: d.id ?? randomUUID() }),
    hapusAgenda: async (id) => void (m.agenda = m.agenda.filter((a) => a.id !== id)),
    komunitas: async (semua) => urutNama(m.komunitas.filter((k) => semua || k.terbit)),
    simpanKomunitas: async (d) => pasang(m.komunitas, { ...d, id: d.id ?? randomUUID() }),
    hapusKomunitas: async (id) => void (m.komunitas = m.komunitas.filter((k) => k.id !== id)),
    loker: async (semua) => m.loker.filter((l) => semua || l.terbit).sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    simpanLoker: async (d) => pasang(m.loker, { ...d, id: d.id ?? randomUUID() }),
    hapusLoker: async (id) => void (m.loker = m.loker.filter((l) => l.id !== id)),
    ubahanMakan: async () => [...m.makan],
    simpanUbahanMakan: async (d) => {
      const { tempat_id, baru, ...data } = d;
      m.makan = [...m.makan.filter((u) => u.tempat_id !== tempat_id), { tempat_id, baru, data }];
    },
    hapusUbahanMakan: async (tempatId) => void (m.makan = m.makan.filter((u) => u.tempat_id !== tempatId)),
    ubahanFoodCourt: async () => [...m.foodcourt],
    simpanUbahanFoodCourt: async (d) => {
      const { foodcourt_id, baru, ...data } = d;
      m.foodcourt = [...m.foodcourt.filter((u) => u.foodcourt_id !== foodcourt_id), { foodcourt_id, baru, data }];
    },
    hapusUbahanFoodCourt: async (id) => void (m.foodcourt = m.foodcourt.filter((u) => u.foodcourt_id !== id)),
    infografik: async (semua) => m.infografik.filter((i) => semua || i.terbit).sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    simpanInfografik: async (d) => {
      if (m.infografik.some((i) => i.slug === d.slug && i.id !== d.id)) throw new GalatSlugGanda();
      pasang(m.infografik, { ...d, id: d.id ?? randomUUID() });
    },
    hapusInfografik: async (id) => void (m.infografik = m.infografik.filter((i) => i.id !== id)),
    // Tidak ada penyimpanan berkas di mode contoh: gambarnya di memori dan disajikan situs ini sendiri.
    unggah: async (nama, isi, tipe) => {
      m.berkas.set(nama, { isi, tipe });
      return AWALAN_BERKAS + nama;
    },
    berkas: async (nama) => m.berkas.get(nama) ?? null,
  };
}

export class GalatSlugGanda extends Error {
  constructor() {
    super("Alamat tulisan sudah dipakai.");
  }
}

/** Tulisan sudah berubah sejak dibaca, misalnya disunting di tab lain. */
export class GalatRevisi extends Error {
  constructor(readonly revisi: number) {
    super("Tulisan ini diubah di tab atau perangkat lain. Yang di sini belum disimpan.");
  }
}

export async function ambilKonten(env: Env = process.env): Promise<KontenStore | null> {
  if (modeKiriman(env) === "contoh") return storeContoh();
  const db = ambilBasisData(env);
  if (!db) return null;
  const { storeBasisData } = await import("./store-basisdata");
  return storeBasisData(db);
}
