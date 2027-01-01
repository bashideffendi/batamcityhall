// Pembacaan konten untuk halaman publik. Hanya di server. Bila basis data bermasalah, situs tetap tampil: lihat aman().
import { AGENDA_REPO } from "@/features/agenda/data";
import { KOMUNITAS_REPO } from "@/features/komunitas/data";
import { INFOGRAFIK_REPO, type Infografik } from "@/features/infografik/data";
import { PAKAI_CONTOH, TULISAN_CONTOH } from "@/features/jurnal/contoh";
import { KET_ILUSTRASI, TULISAN, type Tulisan } from "@/features/jurnal/data";
import type { Foto } from "@/features/makan/lib/foto";
import { ketDanKredit, teksDok } from "@/features/jurnal/dok";
import { repoTayang } from "@/lib/jadwal-repo";
import { diKelompok, type Kelompok } from "@/lib/rubrik";
import { sudahTayang, tanggalWib, type BarisJurnal, type IsiJurnal } from "./jurnal";
import {
  ambilKonten,
  AWALAN_BERKAS,
  urutAgenda,
  urutNama,
  type BarisAgenda,
  type BarisInfografik,
  type BarisKomunitas,
  type BarisLoker,
  type KontenStore,
} from "./store";

const GAMBAR_JURNAL = "/grafis/sampul-komik/tulisan.webp";

type GlobalBacaan = typeof globalThis & { __bchBacaan?: Map<string, unknown> };
const bacaanTerakhir = () => ((globalThis as GlobalBacaan).__bchBacaan ??= new Map());

/**
 * Basis data yang putus sebentar tidak boleh membuat tulisan hilang dari situs. Urutannya: bacaan terakhir yang
 * berhasil, lalu galat, supaya Next terus menyajikan halaman yang sudah jadi dan tidak menyimpan halaman kosong.
 * Saat build belum ada halaman yang jadi, jadi situs dibangun dari berkas repo saja. `repo` adalah isi berkas itu, untuk
 * data yang seluruhnya diatur dari dashboard begitu ada basis data.
 */
export async function aman<T>(kunci: string, ambil: (s: KontenStore) => Promise<T[]>, repo: T[] = []): Promise<T[]> {
  const simpanan = bacaanTerakhir();
  try {
    const store = await ambilKonten();
    if (!store) return repo;
    const hasil = await ambil(store);
    simpanan.set(kunci, hasil);
    return hasil;
  } catch (e) {
    console.error(`Konten tidak terbaca (${kunci}):`, e instanceof Error ? e.message : "galat tidak dikenal");
    if (simpanan.has(kunci)) return simpanan.get(kunci) as T[];
    if (process.env.NEXT_PHASE === "phase-production-build") return repo;
    throw e;
  }
}

/** `waktu` adalah waktu terbit WIB. */
export const tulisanDariIsi = (isi: IsiJurnal, waktu: string, diperbarui: string | null): Tulisan => ({
  slug: isi.slug,
  judul: isi.judul,
  penulis: isi.penulis,
  tanggal: tanggalWib(waktu),
  waktu,
  rubrik: isi.rubrik,
  ...(isi.topik ? { topik: isi.topik } : {}),
  ...(isi.wilayah ? { wilayah: isi.wilayah } : {}),
  ringkasan: isi.ringkasan,
  // Draf di pratinjau boleh belum punya gambar. Tulisan yang terbit selalu punya.
  ...(isi.gambar
    ? { gambar: isi.gambar.src, ketGambar: ketDanKredit(isi.gambar), altGambar: isi.gambar.alt, ukuranGambar: { w: isi.gambar.w, h: isi.gambar.h } }
    : { gambar: GAMBAR_JURNAL, ketGambar: KET_ILUSTRASI }),
  isi: teksDok(isi.dok),
  dok: isi.dok,
  ...(diperbarui ? { diperbarui } : {}),
  ...(isi.rujukan.length ? { rujukan: isi.rujukan } : {}),
  ...(isi.terkait.length ? { terkait: isi.terkait } : {}),
});

/** Hanya tulisan yang sudah waktunya terbit, dengan isi yang diterbitkan, bukan yang sedang disunting. */
export const tulisanTayang = (baris: BarisJurnal[], kini: Date): Tulisan[] =>
  baris.flatMap((b) => (sudahTayang(b, kini) && b.tayang && b.terbit_pada ? [tulisanDariIsi(b.tayang, b.terbit_pada, b.diperbarui)] : []));

const waktuTerbit = (t: Tulisan) => t.waktu ?? t.tanggal;

/** Tulisan di basis data menang bila alamatnya sama dengan tulisan di repo. Terbaru lebih dulu. */
export function gabungTulisan(repo: Tulisan[], db: Tulisan[]): Tulisan[] {
  const slugDb = new Set(db.map((t) => t.slug));
  return [...db, ...repo.filter((t) => !slugDb.has(t.slug))].sort((a, b) => waktuTerbit(b).localeCompare(waktuTerbit(a)));
}

/** Tulisan yang benar-benar terbit, dari repo dan basis data. Dipakai sitemap, RSS, dan dashboard. */
export async function tulisanTerbit(): Promise<Tulisan[]> {
  const db = await aman("jurnal", (s) => s.jurnal());
  const kini = new Date();
  return gabungTulisan(repoTayang(TULISAN, kini), tulisanTayang(db, kini));
}

/** Tulisan untuk halaman pembaca. Di laptop bisa ditambah tulisan contoh, lihat features/jurnal/contoh.ts. */
export async function semuaTulisan(): Promise<Tulisan[]> {
  const terbit = await tulisanTerbit();
  return PAKAI_CONTOH ? gabungTulisan(TULISAN_CONTOH, terbit) : terbit;
}

/** Tulisan satu kelompok rubrik, terbaru lebih dulu. */
export const tulisanKelompok = async (kelompok: Kelompok) =>
  (await semuaTulisan()).filter((t) => diKelompok(t.rubrik, kelompok));

/** Gambar untuk kartu bagikan. Unggahan yang disajikan situs ini sendiri dibaca langsung dari penyimpanannya. */
export async function sumberGambar(src: string): Promise<string | Buffer> {
  if (!src.startsWith(AWALAN_BERKAS)) return src;
  return (await (await ambilKonten())?.berkas(src.slice(AWALAN_BERKAS.length)))?.isi ?? src;
}

/** Yang sudah mulai dihitung dari hari terakhirnya, sama dengan yang tertulis di kartunya. */
const tanggalPenentu = (a: BarisAgenda, hariIni: string) => (a.mulai && a.mulai < hariIni ? a.selesai : a.mulai) ?? "";

/** Acara yang belum lewat, menurut tanggal WIB. Terdekat lebih dulu. */
export const agendaBelumLewat = (daftar: BarisAgenda[], hariIni: string) =>
  daftar
    .filter((a) => a.mulai && !a.batal && (a.selesai ?? a.mulai) >= hariIni)
    .sort((a, b) => tanggalPenentu(a, hariIni).localeCompare(tanggalPenentu(b, hariIni)) || urutAgenda(a, b));

export const hariIniWib = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export const semuaAgenda = (): Promise<BarisAgenda[]> =>
  aman("agenda", (s) => s.agenda(false), AGENDA_REPO.filter((a) => a.terbit));

export const agendaMendatang = async (): Promise<BarisAgenda[]> => agendaBelumLewat(await semuaAgenda(), hariIniWib());

/** Urut nama. */
export const daftarKomunitas = (): Promise<BarisKomunitas[]> =>
  aman("komunitas", (s) => s.komunitas(false), urutNama(KOMUNITAS_REPO.filter((k) => k.terbit)));

/** Lowongan yang batas lamarannya belum lewat. Terbaru lebih dulu. */
export const lokerBelumLewat = (daftar: BarisLoker[], hariIni: string) =>
  daftar.filter((l) => !l.batas || l.batas >= hariIni).sort((a, b) => b.tanggal.localeCompare(a.tanggal));

export async function lokerAktif(): Promise<BarisLoker[]> {
  const semua = await aman("loker", (s) => s.loker(false));
  return lokerBelumLewat(semua, hariIniWib());
}

/** Foto per tempat, untuk ditambahkan ke foto yang ada di repo. */
/** Kunci cacheRespons untuk /api/konten/foto. Dilupakan saat admin menambah atau menghapus foto. */
export const KUNCI_CACHE_FOTO = "konten-foto";

export async function petaFoto(): Promise<Record<string, Foto[]>> {
  const semua = await aman("foto", (s) => s.foto());
  const peta: Record<string, Foto[]> = {};
  for (const f of semua) {
    (peta[f.tempat_id] ??= []).push({
      src: f.src,
      w: f.w,
      h: f.h,
      alt: f.alt ?? undefined,
      kredit: f.kredit ?? undefined,
    });
  }
  return peta;
}

export const infografikDariBaris = (b: BarisInfografik): Infografik => ({
  slug: b.slug,
  judul: b.judul,
  ringkasan: b.ringkasan,
  topik: b.topik,
  sumber: b.sumber,
  tanggal: b.tanggal,
  penulis: "Redaksi Barelang.co",
  gambar: { src: b.gambar, w: b.lebar, h: b.tinggi, deskripsi: b.deskripsi },
});

/** Infografik di basis data menang bila alamatnya sama dengan bawaan repo. Terbaru lebih dulu. */
export function gabungInfografik(repo: Infografik[], db: Infografik[]): Infografik[] {
  const slugDb = new Set(db.map((i) => i.slug));
  return [...db, ...repo.filter((i) => !slugDb.has(i.slug))].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export async function semuaInfografik(): Promise<Infografik[]> {
  const db = await aman("infografik", (s) => s.infografik(false));
  return gabungInfografik(repoTayang(INFOGRAFIK_REPO, new Date()), db.map(infografikDariBaris));
}
