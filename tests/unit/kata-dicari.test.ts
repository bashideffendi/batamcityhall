import { describe, expect, it } from "vitest";
import { cariSiap, siapkan } from "@/features/cari/cocok";
import { barisIndeks, TEMPAT } from "@/features/direktori/data";
import { cariPin } from "@/features/peta/CariPeta";
import type { PinPeta } from "@/features/peta/lapisan";
import { betulkan, cariBertahap, KATA_DIPAKAI, susunKosakata, varianKata } from "@/lib/kata-dicari";

const baris = siapkan(TEMPAT.map(barisIndeks), (b) => [b.nama, b.alt.join(" "), (b.m ?? []).join(" "), b.sl, b.c ?? "", b.l ?? "", b.kk]);
const kosakata = susunKosakata(baris.map((b) => b.semua));
const cari = (q: string) => cariBertahap(q, (v) => cariSiap(baris, v), (h) => h.length > 0, () => kosakata);

describe("kata yang dipakai warga", () => {
  it("setiap padanan benar-benar menemukan tempat di data", () => {
    const kosong = KATA_DIPAKAI.filter((k) => !cariSiap(baris, [k]).length);
    expect(kosong).toEqual([]);
  });

  it.each([
    ["potong rambut", /pangkas rambut/i],
    ["cukur rambut nagoya", /pangkas rambut/i],
    ["cuci baju", /binatu/i],
    ["ganti oli", /bengkel/i],
    ["sakit gigi", /gigi/i],
    ["isi bensin", /spbu/i],
    ["kirim paket", /ekspedisi|pos/i],
    ["tempat gym terdekat", /kebugaran/i],
    ["servis ac", /ac/i],
    ["mushola", /musala|mushol/i],
    ["restoran jepang", /jepang/i],
  ])("%s menemukan jenis yang tepat", (q, jenis) => {
    const { hasil, untuk } = cari(q);
    expect(hasil.length).toBeGreaterThan(0);
    expect(untuk).toBeUndefined();
    const tepat = hasil.slice(0, 20).filter((b) => jenis.test(`${b.nama} ${b.sl}`));
    expect(tepat.length).toBeGreaterThanOrEqual(Math.min(hasil.length, 20) * 0.8);
  });

  it("kata lain di sekitarnya tetap ikut menyaring", () => {
    expect(varianKata("potong rambut nagoya")).toEqual(["potong rambut nagoya", "pangkas rambut nagoya"]);
    const semua = cari("potong rambut").hasil.length;
    const bengkong = cari("potong rambut di bengkong").hasil;
    expect(bengkong.length).toBeGreaterThan(0);
    expect(bengkong.length).toBeLessThan(semua);
  });

  it("nama yang persis tetap lebih dulu daripada padanannya", () => {
    const { hasil } = cari("barbershop");
    expect(hasil[0].nama).toMatch(/barbershop/i);
  });

  it("belum selesai diketik tidak mengosongkan hasil", () => {
    for (const q of ["potong", "potong r", "potong ram", "potong rambut"]) expect(cari(q).hasil.length, q).toBeGreaterThan(0);
  });

  it("satu kata yang punya arti sendiri tidak ditebak menjadi frasa lain", () => {
    expect(varianKata("toko")).toEqual(["toko"]);
    expect(varianKata("ban")).toEqual(["ban"]);
  });
});

describe("salah ketik", () => {
  it.each([
    ["potog rambut", "potong rambut"],
    ["fotokopy", "fotokopi"],
    ["seafod", "seafood"],
    ["rumah skait", "rumah sakit"],
  ])("%s dibetulkan menjadi %s", (q, betul) => {
    expect(betulkan(q, kosakata) ?? q).toBe(betul);
  });

  it("menyebut kata yang akhirnya dicari", () => {
    const { hasil, untuk } = cari("potog rambut");
    expect(untuk).toBe("potong rambut");
    expect(hasil.filter((b) => b.sl === "Salon dan Pangkas Rambut").length).toBeGreaterThan(500);
  });

  it("kata pendek tidak ditebak", () => {
    expect(betulkan("wifi", kosakata)).toBeUndefined();
  });

  it("kata asal tetap kosong, tidak dipaksa menjadi sesuatu", () => {
    expect(cari("zzqxkvw")).toEqual({ hasil: [] });
  });
});

describe("kotak cari di peta", () => {
  const pin = (id: string, nama: string, sl: string, lokasi: string) => ({ id, nama, sl, lokasi, lain: [] }) as unknown as PinPeta;
  const pins = [
    pin("a", "Kapten Barbershop", "Salon dan Pangkas Rambut", "Lubuk Baja"),
    pin("b", "Salon Rini", "Salon dan Pangkas Rambut", "Bengkong"),
    pin("c", "RS Awal Bros", "Rumah Sakit", "Lubuk Baja"),
  ];
  const id = (q: string) => cariPin(pins, q).map((p) => p.id);
  it("mengenali jenis, kecamatan, dan padanan kata", () => {
    expect(id("potong rambut")).toEqual(["a", "b"]);
    expect(id("barbershop lubuk baja")).toEqual(["a"]);
    expect(id("rs awal")).toEqual(["c"]);
  });
});
