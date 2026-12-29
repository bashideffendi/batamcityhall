// Antarmuka penyimpanan kiriman warga, dengan dua implementasi:
// - store-basisdata.ts: PostgreSQL. Hanya di server.
// - store-contoh.ts: data fiktif di memori, untuk dev dan e2e.
// Mode "mati" tidak punya store sama sekali: lihat modeKiriman().
import { ambilBasisData } from "@/lib/basisdata";
import type { HasilSyarat, StatusModerasi, TukangPublik } from "./aturan";
import { modeKiriman, type Env } from "./mode";
import type { AksiModerasi, InputFoto, InputKontak, InputKoreksi, InputRekomendasi } from "./skema";
import { storeTukangBasisData } from "./store-basisdata";
import { storeContoh } from "./store-contoh";

export { GalatTidakAda } from "./galat";

export type TukangAdmin = {
  id: string;
  nama: string;
  jasa: string;
  areaKecamatan: string[];
  areaCatatan: string | null;
  panggilan: boolean;
  caraHubungi: string;
  statusModerasi: StatusModerasi;
  izinTukangAt: string | null;
  kontakBolehTampil: boolean;
  disembunyikan: boolean;
  terakhirDicek: string | null;
  syarat: HasilSyarat;
  rekomendasi: {
    id: string;
    cerita: string;
    tag: string[];
    kapanDipakai: string;
    /** Versi tersamar. Kontak lengkap tidak pernah dikirim ke browser, termasuk browser moderator. */
    kontakSamaran: string | null;
    statusModerasi: StatusModerasi;
  }[];
};

export type LaporanAdmin = {
  id: string;
  tukangId: string;
  tukangNama: string;
  jenis: "sudah_pindah" | "masalah";
  alasan: string | null;
  dibuatAt: string;
};

export type KoreksiAdmin = {
  id: string;
  jenis: string;
  tempatId: string | null;
  tukangId: string | null;
  isi: string;
  kontakSamaran: string | null;
  /** Data lain dari kontak yang sama, yang ikut terhapus lewat hapus_data_pengirim. */
  seKontak: SeKontak;
  dibuatAt: string;
};

export type SeKontak = { rekomendasi: number; koreksi: number; foto: number; newsletter: boolean };

export type FotoAdmin = {
  id: string;
  judul: string;
  lokasi: string;
  perkiraanTahun: string;
  cerita: string | null;
  kredit: string;
  kontakSamaran: string | null;
  dibuatAt: string;
};

export type Antrean = {
  tukang: TukangAdmin[];
  laporan: LaporanAdmin[];
  koreksi: KoreksiAdmin[];
  foto: FotoAdmin[];
};

export interface TukangStore {
  readonly jenis: "basisdata" | "contoh";
  daftarPublik(): Promise<TukangPublik[]>;
  kirimRekomendasi(input: InputRekomendasi): Promise<void>;
  kirimSinyal(tukangId: string, jenis: "masih_buka" | "sudah_pindah"): Promise<void>;
  /** Menyembunyikan entri sampai ditinjau moderator. */
  laporkanMasalah(tukangId: string, alasan: string): Promise<void>;
  kirimKoreksi(input: InputKoreksi): Promise<void>;
  kirimFoto(input: InputFoto): Promise<void>;
  antrean(): Promise<Antrean>;
  moderasi(aksi: AksiModerasi): Promise<void>;
  /** Kontak lengkap satu pengirim koreksi atau foto, untuk menghubunginya. Kontak perekomendasi tidak bisa dibuka. */
  bacaKontak(jenis: InputKontak["jenis"], id: string): Promise<string>;
  /** Alamat yang sudah tercatat diterima diam-diam: tidak membocorkan siapa yang berlangganan. */
  langganan(email: string): Promise<void>;
  pelanggan(): Promise<Pelanggan[]>;
  hapusPelanggan(email: string): Promise<void>;
}

export type Pelanggan = { email: string; dibuatAt: string };

/** null = mode mati, yang berarti belum menerima kiriman. */
export function ambilStore(env: Env = process.env): TukangStore | null {
  if (modeKiriman(env) === "contoh") return storeContoh();
  const db = ambilBasisData(env);
  return db && storeTukangBasisData(db);
}
