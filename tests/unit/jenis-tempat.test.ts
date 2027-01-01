import { describe, expect, it } from "vitest";
import dibuang from "@/data/tempat-google-dibuang.json";
import googleRaw from "@/data/tempat-google.json";
import {
  alamatJenisLama,
  bacaJenis,
  barisKategori,
  DAFTAR_KATEGORI,
  jenisDiKategori,
  kelompokJenis,
  labelJenis,
  TEMPAT,
  tautanJenis,
  tempatDiKategori,
  tempatPerId,
  cariTempat,
} from "@/features/direktori/data";
import { jenisDariNama, LAINNYA } from "@/features/direktori/jenis";
import { susunUbin } from "@/features/direktori/susun-ubin";
import { KOREKSI_GOOGLE, namaUmum } from "@/features/direktori/terbuka";

const GOOGLE = new Map((googleRaw as { tempat: { id: string; nama: string }[] }).tempat.map((t) => [t.id, t.nama]));

describe("jenis tempat di halaman kategori", () => {
  it("tidak ada kategori dengan puluhan jenis, dan Lainnya selalu kecil dan paling akhir", () => {
    for (const k of DAFTAR_KATEGORI) {
      const jenis = jenisDiKategori(k.kategori);
      expect(jenis.length, k.nama).toBeLessThanOrEqual(16);
      const lain = jenis.findIndex((j) => j.id === LAINNYA);
      if (lain >= 0) expect(lain, k.nama).toBe(jenis.length - 1);
      const total = tempatDiKategori(k.kategori).length;
      if (jenis.length && total > 200) expect((jenis[lain]?.jumlah ?? 0) / total, k.nama).toBeLessThan(0.06);
    }
  });

  it("nama jenis bukan alamat, dan tidak ada dua jenis bernama sama", () => {
    for (const k of DAFTAR_KATEGORI) {
      const nama = jenisDiKategori(k.kategori).map((j) => j.nama);
      expect(new Set(nama).size, k.nama).toBe(nama.length);
      for (const n of nama) expect(n, k.nama).not.toMatch(/\d|\bblok\b|\bkomp\b|\bno\b/i);
    }
  });

  it("jenis yang tampil di baris tidak pernah berupa alamat atau terjemahan janggal", () => {
    for (const p of TEMPAT) expect(labelJenis(p), p.id).not.toMatch(/\bBlok\b|\bKomp\b|\bHvac\b|\bAc\b|\bLsm\b|\bBah\b|Saran Konsumen|^Lainnya$/);
  });

  it("alamat jenis lama dialihkan ke gabungannya", () => {
    expect(bacaJenis("jasa", "bengkel")).toMatchObject({ jenis: { id: "bengkel" } });
    expect(bacaJenis("jasa", "kontraktor-hvac")).toEqual({ alih: "servis-elektronik" });
    expect(bacaJenis("kesehatan", "dokter-gigi")).toEqual({ alih: "klinik-gigi" });
    expect(bacaJenis("kesehatan", "rs-tipe-b")).toEqual({ alih: "rumah-sakit" });
    expect(bacaJenis("pemerintahan", "bpjs-kes")).toEqual({ alih: "bpjs" });
    expect(bacaJenis("jasa", "warnet")).toEqual({ alih: "" });
    expect(bacaJenis("budaya", "museum")).toEqual({ alih: "" });
    expect(bacaJenis("jasa", "tidak-ada")).toBeNull();
  });

  it("semua jenis di data punya alamat yang hidup", () => {
    for (const k of DAFTAR_KATEGORI) {
      for (const p of tempatDiKategori(k.kategori)) {
        if (p.subkategori) expect(bacaJenis(k.kategori, p.subkategori.replace(/_/g, "-")), `${k.kategori}/${p.subkategori}`).not.toBeNull();
      }
    }
    expect(tautanJenis("pertanahan_hukum", "notaris_ppat")).toBe("/info/direktori/pertanahan-hukum/ppat");
    expect(tautanJenis("layanan_publik", "bpjs_kes")).toBe("/info/direktori/pemerintahan/bpjs");
  });

  it("semua alamat jenis lama dibuat di awal, termasuk kategori yang sudah diganti namanya", () => {
    const lama = new Set(alamatJenisLama().map((a) => `${a.kategori}/${a.sub}`));
    for (const a of ["jasa/warnet", "jasa/kontraktor-hvac", "layanan-publik/bpjs-kes", "layanan-publik/bpjs", "kesehatan/dokter-anak"]) expect(lama.has(a), a).toBe(true);
    expect(lama.has("jasa/bengkel")).toBe(false);
  });

  it("baris ringkas memuat semua tempat dan jenisnya sama dengan ubinnya", () => {
    for (const k of DAFTAR_KATEGORI) {
      const baris = barisKategori(k.kategori);
      expect(baris).toHaveLength(tempatDiKategori(k.kategori).length);
      for (const j of jenisDiKategori(k.kategori)) expect(baris.filter((b) => b.g === j.id)).toHaveLength(j.jumlah);
    }
  });
});

describe("koreksi data Google", () => {
  it("nama yang hanya berisi kawasan atau jenis ditaruh paling akhir", () => {
    for (const n of ["Batam", "Musholla", "Toko", "Nongsa"]) expect(namaUmum(n), n).toBe(true);
    for (const n of ["Batam Jaya Motor", "Toko Lim", "RSUD", "ABC"]) expect(namaUmum(n), n).toBe(false);
    const ibadah = tempatDiKategori("ibadah").map((p) => namaUmum(p.nama));
    expect(ibadah.indexOf(true)).toBe(ibadah.filter((u) => !u).length);
  });

  it("setiap koreksi menunjuk tempat yang ada dengan nama yang sama", () => {
    for (const [id, k] of KOREKSI_GOOGLE) {
      expect(GOOGLE.get(id), id).toBe(k.nama);
      if (k.kategori) expect(tempatPerId.get(id)?.kategori, id).toBe(k.kategori);
    }
  });

  it("kantor yang tercatat dua kali tampil sekali, dan alamat lamanya tetap menemukan tempatnya", () => {
    for (const [id, k] of KOREKSI_GOOGLE) {
      if (!k.ganda) continue;
      expect(tempatPerId.has(id), k.nama).toBe(false);
      expect(cariTempat(id)?.id, k.nama).toBe(k.ganda);
    }
  });

  it("koreksi memakai jenis yang dikenal", () => {
    for (const [id, k] of KOREKSI_GOOGLE) {
      const p = tempatPerId.get(id);
      if (k.sub && p && !["lainnya", "satpol_pp", "perawatan_hewan", "pembibitan_tanaman"].includes(k.sub)) {
        expect(kelompokJenis(p.kategori === "layanan_publik" ? "pemerintahan" : p.kategori, k.sub).id, `${k.nama} ${k.sub}`).not.toBe(LAINNYA);
      }
    }
  });

  it("hanya tempat yang namanya rumah sakit yang masuk Rumah Sakit", () => {
    const j = (nama: string, sub = "rumah_sakit") => jenisDariNama("kesehatan", sub, nama);
    expect(j("RS Budi Kemuliaan Batam")).toBe("rumah_sakit");
    expect(j("Bidan Suratmi")).toBe("bidan");
    expect(j("Batam Medical Centre")).toBe("klinik");
    expect(j("Lab KF RSB Graha Hermine")).toBe("laboratorium");
    expect(j("Posyandu Manula")).toBe("posyandu");
    expect(j("Pustu Bengkong Indah", "klinik")).toBe("puskesmas");
    const rs = tempatDiKategori("kesehatan").filter((p) => p.subkategori === "rumah_sakit" && p.atribut.sumber_terbuka === "google");
    for (const p of rs) expect(p.nama).toMatch(/rumah sakit|\bRS|hospital/i);
  });

  it("rumah pribadi dan tempat yang tidak bisa dikenali tidak ada lagi di data, dan tidak ikut terimpor lagi", () => {
    for (const id of dibuang) {
      expect(GOOGLE.has(id), id).toBe(false);
      expect(KOREKSI_GOOGLE.has(id), id).toBe(false);
    }
    for (const nama of GOOGLE.values()) expect(nama).toMatch(/\p{L}|\p{N}/u);
  });

  it("jenjang sekolah dibaca dari namanya hanya bila tepat satu", () => {
    const j = (nama: string, sub = "sekolah_menengah") => jenisDariNama("pendidikan", sub, nama);
    expect(j("SDN 005 Sekupang")).toBe("sd");
    expect(j("MTs Negeri 1 Batam")).toBe("smp");
    expect(j("Madrasah Aliyah Al Jabar")).toBe("sma");
    expect(j("SMP dan SMA Kartini")).toBe("sekolah");
    expect(j("SMAN 3 Batam", "sma")).toBe("sma");
    expect(j("Salon Ra", "kursus")).toBe("kursus");
  });
});

describe("ubin jenis", () => {
  it("selalu mengisi barisnya sampai penuh", () => {
    for (const pilihan of [[4, 5, 6], [3, 4]]) {
      for (let n = 2; n <= 20; n++) {
        const u = susunUbin(n, pilihan);
        expect((n - 2 + u.awal + u.akhir) % u.kolom, `${n} ubin`).toBe(0);
        expect(Math.max(u.awal, u.akhir), `${n} ubin`).toBeLessThanOrEqual(u.kolom);
      }
    }
  });
});
