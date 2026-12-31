import { describe, expect, it } from "vitest";
import acara from "@/data/budaya/acara.json";
import tempat from "@/data/places.json";
import { daftarTradisi } from "@/features/budaya/data";
import { AGENDA_REPO } from "@/features/agenda/data";
import { bagiKolom, barisArtis, jangkarAcara, kartuTanggal, perBulan, sudahLewat, tanggalLama, tanggalSebaris } from "@/features/agenda/susun";
import { SkemaAgenda } from "@/features/konten/skema";
import type { BarisAgenda } from "@/features/konten/store";

const buat = (k: Partial<BarisAgenda>): BarisAgenda => ({
  ...SkemaAgenda.parse({ nama: "Uji", jenis: "seni", mulai: "2027-01-02", lokasi: "Batam", terbit: true }),
  id: "uji",
  ...k,
});
const cari = (nama: string) => AGENDA_REPO.find((a) => a.nama === nama)!;
const ID = (n: number) => `a9e2da00-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("data agenda bawaan", () => {
  it("bentuknya sama dengan isian dashboard, tanpa dobel", () => {
    for (const { id, ...a } of AGENDA_REPO) expect(SkemaAgenda.parse(a), id).toEqual(a);
    expect(new Set(AGENDA_REPO.map((a) => a.id)).size).toBe(AGENDA_REPO.length);
    expect(new Set(AGENDA_REPO.map((a) => jangkarAcara(a.nama))).size).toBe(AGENDA_REPO.length);
  });

  it("ke-34 acara dari hasil riset ada semua, di bulan yang sama dengan catatannya", () => {
    const tahunan = AGENDA_REPO.filter((a) => a.tahunan);
    expect(tahunan).toHaveLength(acara.length);
    for (const e of acara) {
      const nomor = e.id.startsWith("ev-t") ? 900 + Number(e.id.slice(4)) : 100 + Number(e.id.slice(3));
      const a = tahunan.find((x) => x.id === ID(nomor));
      expect(a, e.id).toBeDefined();
      expect(a!.mulai ? Number(a!.mulai.slice(5, 7)) : a!.bulan, e.id).toBe(e.bulan);
    }
  });

  it("tautan lokasi menunjuk tempat yang ada di direktori", () => {
    const id = new Set(tempat.map((t) => t.id));
    for (const a of AGENDA_REPO) if (a.tautan?.startsWith("/")) expect(id.has(a.tautan.replace("/info/tempat/", "")), a.nama).toBe(true);
  });

  it("teksnya bebas catatan penyusun, ikon, dan kontak", () => {
    const teks = JSON.stringify(AGENDA_REPO.map((a) => [a.nama, a.lokasi, a.keterangan, a.penyelenggara]));
    expect(teks).not.toMatch(/[\u26a0\u2705\u274c\u231b]|tahunan|Sumber:|perlu dicek|https?:|wa\.me|\b08\d{7,}/i);
  });

  it("tautan dari halaman budaya menunjuk acara yang ada", () => {
    const jangkar = AGENDA_REPO.map((a) => jangkarAcara(a.nama));
    for (const t of daftarTradisi()) if (t.acara) expect(jangkar).toContain(t.acara);
  });
});

describe("kartu tanggal", () => {
  const HARI = "2026-12-31";
  it("satu hari, beberapa hari, dan yang sedang berlangsung", () => {
    expect(kartuTanggal(cari("Melora Fest 1.0"), HARI)).toEqual({ atas: "22", tengah: "Mei", bawah: "2027" });
    expect(kartuTanggal(cari("Soundria Vol. 4"), HARI)).toEqual({ atas: "16\u201317", tengah: "Apr", bawah: "2027" });
    expect(kartuTanggal(cari("Batam Wonderfood & Art Ramadhan"), HARI)).toEqual({ atas: "17\u20131", tengah: "Feb\u2013Mar", bawah: "2026" });
    const pameran = cari("Organic Syntax dan Layers of Becoming");
    expect(kartuTanggal(pameran, HARI)).toEqual({ atas: "s.d. 28", tengah: "Feb", bawah: "2027" });
    expect(tanggalSebaris(pameran, HARI)).toBe("Sampai 28 Februari 2027");
    expect(tanggalSebaris(cari("Tak Sabar Run 2027"), HARI)).toBe("17 Januari 2027");
  });

  it("yang bukan tanggal Masehi tidak dikarang menjadi tanggal", () => {
    expect(kartuTanggal(cari("Festival Lampu Colok"), HARI)).toEqual({ atas: "27", tengah: "Ramadan" });
    expect(kartuTanggal(cari("Mandi Safar"), HARI)).toEqual({ atas: "Rabu akhir Safar" });
    expect(kartuTanggal(cari("Pesta Bona Taon Marga Batak"), HARI)).toEqual({ atas: "Jan\u2013Mar" });
    expect(kartuTanggal(cari("Batam Jazz & Fashion"), HARI)).toEqual({ atas: "Agu\u2013Sep", bawah: "2025" });
    expect(kartuTanggal(cari("Hari Jadi Batam: Ziarah dan Batam Bersepeda"), HARI)).toEqual({ atas: "12, 14", tengah: "Des", bawah: "2025" });
    expect(kartuTanggal(cari("Tour de Batam (UCI)"), HARI)).toEqual({ atas: "Batal" });
    expect(kartuTanggal(buat({ mulai: null, tahunan: true }), HARI)).toEqual({ atas: "Belum pasti" });
  });
});

describe("tanggal lama", () => {
  const acaraUji = (isi: Partial<BarisAgenda>) => ({ ...AGENDA_REPO[0], mulai: null, selesai: null, tulisan_tanggal: null, ...isi }) as BarisAgenda;

  it("menandai tanggal yang sudah lewat dan tahun yang sudah berganti", () => {
    expect(tanggalLama(acaraUji({ mulai: "2026-08-10" }), "2027-01-01")).toBe(true);
    expect(tanggalLama(acaraUji({ mulai: "2026-12-30", selesai: "2027-01-02" }), "2027-01-01")).toBe(false);
    expect(tanggalLama(acaraUji({ mulai: "2027-01-01" }), "2027-01-01")).toBe(false);
    expect(tanggalLama(acaraUji({ tulisan_tanggal: "Agustus 2026" }), "2027-01-01")).toBe(true);
    expect(tanggalLama(acaraUji({ tulisan_tanggal: "Agustus" }), "2027-01-01")).toBe(false);
  });
});

describe("susunan sepanjang tahun", () => {
  it("mulai bulan berjalan, yang tanpa bulan paling akhir, tidak ada yang hilang", () => {
    const b = perBulan(AGENDA_REPO, "2026-12-29");
    expect(b[0]).toMatchObject({ nama: "Desember", ini: true });
    expect(b[1]).toMatchObject({ nama: "Januari", ini: false });
    expect(b.at(-1)?.nama).toBe("Bulan Berubah-ubah");
    expect(b.flatMap((x) => x.isi)).toHaveLength(acara.length);
    expect(b.some((x) => x.isi.length === 0)).toBe(false);
  });

  it("acara bulan ini yang sudah lewat turun ke bawah", () => {
    const desember = perBulan(AGENDA_REPO, "2026-12-29")[0].isi;
    expect(desember.map((a) => sudahLewat(a, "2026-12-29"))).toEqual([false, true, true, true, true]);
    expect(desember[0].nama).toBe("Kenduri Akhir Tahun");
    expect(perBulan(AGENDA_REPO, "2026-12-13")[0].isi[0].nama).toBe("Hari Jadi Batam: Ziarah dan Batam Bersepeda");
    expect(sudahLewat(cari("Hari Jadi Batam: Upacara dan Airshow"), "2026-12-29")).toBe(true);
    expect(sudahLewat(cari("Hari Jadi Batam: Upacara dan Airshow"), "2026-12-18")).toBe(false);
    expect(sudahLewat(cari("Mandi Safar"), "2026-08-30")).toBe(false);
  });

  it("kolomnya seimbang di bulan apa pun, urutannya tetap", () => {
    for (let m = 1; m <= 12; m++) {
      const b = perBulan(AGENDA_REPO, `2026-${String(m).padStart(2, "0")}-15`);
      const k = bagiKolom(b);
      expect(k).toHaveLength(3);
      expect(k.flat()).toEqual(b);
      const tinggi = k.map((x) => x.reduce((n, y) => n + y.isi.length + 1, 0));
      expect(Math.max(...tinggi) - Math.min(...tinggi), `bulan ${m}`).toBeLessThanOrEqual(6);
    }
    expect(bagiKolom([])).toEqual([]);
    expect(bagiKolom(perBulan(AGENDA_REPO, "2026-12-15").slice(0, 2))).toHaveLength(2);
  });

  it("artis per hari dan tanpa hari", () => {
    expect(barisArtis("Cakra Khan")).toEqual([{ hari: null, nama: ["Cakra Khan"] }]);
    const s = barisArtis(cari("Soundria Vol. 4").artis!);
    expect(s.map((x) => [x.hari, x.nama.length])).toEqual([["Jumat", 5], ["Sabtu", 6]]);
  });
});
