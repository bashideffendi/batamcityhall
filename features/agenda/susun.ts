// Menyusun acara untuk halaman Things to Do. Tanpa impor data, jadi bisa dites dan dipakai komponen klien.
import { BULAN, BULAN_SINGKAT } from "@/lib/rapi-teks";
import type { BarisAgenda } from "@/features/konten/store";

export type KartuTanggal = { atas: string; tengah?: string; bawah?: string };

const pecah = (iso: string) => {
  const [t, b, h] = iso.split("-").map(Number);
  return { t: String(t), b: BULAN_SINGKAT[b - 1] as string, h: String(h), urut: b };
};

/** Isi kartu tanggal: angka besar, bulan, tahun. Tanggal yang bukan Masehi atau belum pasti memakai tulisan dari datanya. */
export function kartuTanggal(a: BarisAgenda, hariIni: string): KartuTanggal {
  if (a.batal) return { atas: "Batal" };
  if (a.mulai) {
    const m = pecah(a.mulai);
    if (!a.selesai || a.selesai === a.mulai) return { atas: m.h, tengah: m.b, bawah: m.t };
    const s = pecah(a.selesai);
    // Yang sedang berlangsung: yang perlu diketahui tinggal sampai kapan.
    if (a.mulai < hariIni && a.selesai >= hariIni) return { atas: `s.d. ${s.h}`, tengah: s.b, bawah: s.t };
    return { atas: `${m.h}\u2013${s.h}`, tengah: m.b === s.b ? m.b : `${m.b}\u2013${s.b}`, bawah: s.t };
  }
  const teks = (a.tulisan_tanggal ?? "Belum pasti").replaceAll("\u2014", "\u2013");
  const [, isi, tahun] = teks.match(/^(.*?)(?:\s+(\d{4}))?$/) as RegExpMatchArray;
  const [, angka, bulan] = isi.match(/^(.*\d)\s+(\D+)$/) ?? [];
  return { atas: angka ?? isi, ...(bulan ? { tengah: bulan } : {}), ...(tahun ? { bawah: tahun } : {}) };
}

const panjang = (iso: string) => `${Number(iso.slice(8))} ${BULAN[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Satu baris untuk beranda: "17 Januari 2027", atau "Sampai 28 Februari 2027" bila sedang berlangsung. */
export const tanggalSebaris = (a: BarisAgenda, hariIni: string) =>
  a.mulai && a.selesai && a.mulai < hariIni ? `Sampai ${panjang(a.selesai)}` : a.mulai ? panjang(a.mulai) : (a.tulisan_tanggal ?? "");

const bulanAcara = (a: BarisAgenda) => (a.mulai ? Number(a.mulai.slice(5, 7)) : (a.bulan ?? null));

const hariAwal = (a: BarisAgenda) => (a.mulai ? Number(a.mulai.slice(8)) : Number(a.tulisan_tanggal?.match(/\d+/)?.[0] ?? 99));

const HARI_BULAN = new RegExp(`(\\d{1,2})\\s+(${BULAN_SINGKAT.join("|")})`);

/** Hari terakhirnya sebagai "12-14", dari tanggal atau dari tulisan seperti "12, 14 Des 2025". */
function hariAkhir(a: BarisAgenda): string | null {
  if (a.mulai) return (a.selesai ?? a.mulai).slice(5);
  const m = a.tulisan_tanggal?.match(HARI_BULAN);
  return m ? [BULAN_SINGKAT.findIndex((b) => b === m[2]) + 1, m[1]].map((n) => String(n).padStart(2, "0")).join("-") : null;
}

/** Acara bulan berjalan yang harinya sudah lewat. Tanpa tanggal Masehi, tidak pernah dianggap lewat. */
export function sudahLewat(a: BarisAgenda, hariIni: string): boolean {
  const akhir = hariAkhir(a);
  return akhir !== null && bulanAcara(a) === Number(hariIni.slice(5, 7)) && akhir < hariIni.slice(5);
}

/** Tanggalnya dari penyelenggaraan yang sudah lewat, jadi belum tentu jadwal berikutnya. */
export function tanggalLama(a: BarisAgenda, hariIni: string): boolean {
  if (a.mulai) return (a.selesai ?? a.mulai) < hariIni;
  const tahun = a.tulisan_tanggal?.match(/\b\d{4}\b/)?.[0];
  return tahun !== undefined && tahun < hariIni.slice(0, 4);
}

export type BulanAcara = { kode: string; nama: string; ini: boolean; isi: BarisAgenda[] };

/** Acara sepanjang tahun per bulan, mulai bulan berjalan. Di bulan ini yang masih akan datang lebih dulu. */
export function perBulan(daftar: BarisAgenda[], hariIni: string): BulanAcara[] {
  const ini = Number(hariIni.slice(5, 7));
  const urutan: (number | null)[] = [...BULAN.map((_, i) => ((ini - 1 + i) % 12) + 1), null];
  return urutan.flatMap((b) => {
    const isi = daftar
      .filter((a) => a.tahunan && bulanAcara(a) === b)
      .sort((x, y) => Number(sudahLewat(x, hariIni)) - Number(sudahLewat(y, hariIni)) || hariAwal(x) - hariAwal(y) || x.nama.localeCompare(y.nama, "id"));
    return isi.length ? [{ kode: b ? String(b) : "lain", nama: b ? BULAN[b - 1] : "Bulan Berubah-ubah", ini: b === ini, isi }] : [];
  });
}

/** Membagi bulan ke tiga kolom yang tingginya paling seimbang, tanpa mengubah urutannya. */
export function bagiKolom<T extends { isi: unknown[] }>(bulan: T[]): T[][] {
  if (bulan.length <= 3) return bulan.map((b) => [b]);
  // Judul bulan dan jaraknya kira-kira setinggi satu acara.
  const tinggi = (k: T[]) => k.reduce((n, b) => n + b.isi.length + 1, 0);
  let terbaik: T[][] = [];
  let selisih = Infinity;
  for (let i = 1; i < bulan.length - 1; i++) {
    for (let j = i + 1; j < bulan.length; j++) {
      const kolom = [bulan.slice(0, i), bulan.slice(i, j), bulan.slice(j)];
      // Jumlah tingginya tetap, jadi jumlah kuadrat terkecil berarti paling rata.
      const nilai = kolom.reduce((n, k) => n + tinggi(k) ** 2, 0);
      if (nilai < selisih) [terbaik, selisih] = [kolom, nilai];
    }
  }
  return terbaik;
}

/** "Jumat: Perunggu, Barasuara" menjadi hari dan nama-namanya. Baris tanpa hari hanya berisi nama. */
export const barisArtis = (artis: string) =>
  artis.split("\n").flatMap((b) => {
    const m = b.trim().match(/^(?:([^:,]+):\s*)?(.+)$/);
    return m ? [{ hari: m[1] ?? null, nama: m[2].split(",").map((n) => n.trim()).filter(Boolean) }] : [];
  });

/** Nama artis semua hari dalam satu baris, paling banyak `batas` nama: "Perunggu, Nadin Amizah, dan 9 lainnya". */
export function artisRingkas(artis: string, batas = 4): string {
  const nama = barisArtis(artis).flatMap((b) => b.nama);
  if (nama.length <= batas + 1) return nama.join(", ");
  return `${nama.slice(0, batas).join(", ")}, dan\u00a0${nama.length - batas}\u00a0lainnya`;
}

/** Alamat acara di halaman ini: /things-to-do#cap-go-meh. */
export const jangkarAcara = (nama: string) =>
  nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
