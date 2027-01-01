import { describe, expect, it } from "vitest";
import indeks from "@/public/info/direktori/indeks.json";
import { namaRingkas } from "@/lib/nama-ringkas";

describe("nama tempat di daftar", () => {
  it("kata promosi setelah garis tegak tidak ikut tampil", () => {
    expect(namaRingkas("Sambal Batam | Oleh Oleh Khas Batam Terdekat | Sambal Gonggong")).toBe("Sambal Batam");
    expect(namaRingkas("Casabella 2BR 203| Walk 5 Min to Grand Batam Mall")).toBe("Casabella 2BR 203");
  });
  it("bila bagian depannya hanya kata jualan, yang tampil nama usahanya", () => {
    expect(namaRingkas("Kost Exclusive di Batam | Plamo Garden")).toBe("Plamo Garden");
    expect(namaRingkas("Ai Retina Scan for Eye & Health Screening | Optik Melawai - Nongsa")).toBe("Optik Melawai - Nongsa");
  });
  it("nama pendek dan nama tanpa garis tegak tidak disentuh", () => {
    expect(namaRingkas("Indomaret | Sagulung Kota")).toBe("Indomaret | Sagulung Kota");
    const panjang = "Kantor Perwakilan Ombudsman Republik Indonesia Provinsi Kepulauan Riau";
    expect(namaRingkas(panjang)).toBe(panjang);
  });
  it("tidak ada nama di direktori yang menjadi kosong atau tinggal singkatan", () => {
    for (const { nama } of indeks as { nama: string }[]) expect(namaRingkas(nama).length, nama).toBeGreaterThanOrEqual(Math.min(nama.length, 7));
  });
});
