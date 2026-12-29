// Pembacaan konten untuk halaman publik. Hanya di server. Bila basis data bermasalah, situs tetap tampil dari
// berkas repo: daftar dari basis data dianggap kosong dan galatnya dicatat.
import { INFOGRAFIK_REPO, type Infografik } from "@/features/infografik/data";
import { KET_ILUSTRASI, TULISAN, type Tulisan } from "@/features/jurnal/data";
import type { Foto } from "@/features/makan/lib/foto";
import { ketDanKredit, teksDok } from "@/features/jurnal/dok";
import { sudahTayang, tanggalWib, type BarisJurnal, type IsiJurnal } from "./jurnal";
import { ambilKonten, AWALAN_BERKAS, type BarisAgenda, type BarisInfografik, type BarisLoker } from "./store";

const GAMBAR_JURNAL = "/grafis/bagian/jurnal.webp";

async function aman<T>(ambil: () => Promise<T>, cadangan: T): Promise<T> {
  try {
    return await ambil();
  } catch (e) {
    console.error("Konten tidak terbaca:", e instanceof Error ? e.message : "galat tidak dikenal");
    return cadangan;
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

export async function semuaTulisan(): Promise<Tulisan[]> {
  const db = await aman(async () => (await (await ambilKonten())?.jurnal()) ?? [], [] as BarisJurnal[]);
  return gabungTulisan(TULISAN, tulisanTayang(db, new Date()));
}

/** Gambar untuk kartu bagikan. Unggahan yang disajikan situs ini sendiri dibaca langsung dari penyimpanannya. */
export async function sumberGambar(src: string): Promise<string | Buffer> {
  if (!src.startsWith(AWALAN_BERKAS)) return src;
  return aman(async () => (await (await ambilKonten())?.berkas(src.slice(AWALAN_BERKAS.length)))?.isi ?? src, src);
}

/** Acara yang belum lewat, menurut tanggal WIB. Terdekat lebih dulu. */
export const agendaBelumLewat = (daftar: BarisAgenda[], hariIni: string) =>
  daftar.filter((a) => (a.selesai ?? a.mulai) >= hariIni).sort((a, b) => a.mulai.localeCompare(b.mulai));

const hariIniWib = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export async function agendaMendatang(): Promise<BarisAgenda[]> {
  const semua = await aman(async () => (await (await ambilKonten())?.agenda(false)) ?? [], [] as BarisAgenda[]);
  return agendaBelumLewat(semua, hariIniWib());
}

/** Lowongan yang batas lamarannya belum lewat. Terbaru lebih dulu. */
export const lokerBelumLewat = (daftar: BarisLoker[], hariIni: string) =>
  daftar.filter((l) => !l.batas || l.batas >= hariIni).sort((a, b) => b.tanggal.localeCompare(a.tanggal));

export async function lokerAktif(): Promise<BarisLoker[]> {
  const semua = await aman(async () => (await (await ambilKonten())?.loker(false)) ?? [], [] as BarisLoker[]);
  return lokerBelumLewat(semua, hariIniWib());
}

/** Foto per tempat, untuk ditambahkan ke foto yang ada di repo. */
/** Kunci cacheRespons untuk /api/konten/foto. Dilupakan saat admin menambah atau menghapus foto. */
export const KUNCI_CACHE_FOTO = "konten-foto";

export async function petaFoto(): Promise<Record<string, Foto[]>> {
  const semua = await aman(async () => (await (await ambilKonten())?.foto()) ?? [], []);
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
  rubrik: b.rubrik,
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
  const db = await aman(async () => (await (await ambilKonten())?.infografik(false)) ?? [], [] as BarisInfografik[]);
  return gabungInfografik(INFOGRAFIK_REPO, db.map(infografikDariBaris));
}
