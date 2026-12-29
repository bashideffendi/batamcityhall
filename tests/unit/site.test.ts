import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cariDi, halamanSitus, menuCocok } from "@/features/cari/cocok";
import { placeSchema, statsSchema } from "@/lib/data/schema";
import { KATA_TUGAS_EN, kaidahJudul } from "@/lib/judul";
import { BAGIAN, bagianDiAlamat, KAKI_KETERANGAN, MENU, menuDiAlamat } from "@/lib/site";

const baca = (p: string): unknown => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));

describe("teks wajib", () => {
  it("kaki halaman singkat", () => {
    expect(KAKI_KETERANGAN).toBe("Proyek independen warga Batam. Tanpa iklan.");
  });
});

describe("menu", () => {
  it("enam kelompok, berlabel pendek supaya muat di ponsel", () => {
    expect(MENU.map((m) => m.nama)).toEqual(["Hari Ini", "Makan", "Jelajah", "Layanan", "Baca", "Data"]);
    for (const m of MENU) expect(m.nama.length, m.nama).toBeLessThanOrEqual(8);
  });

  it("semua halaman yang ada di 13 bagian lama tetap ada di menu, masing-masing sekali", () => {
    const lama = BAGIAN.flatMap((b) => [b.href, ...b.isi.map((s) => s.href)]);
    const menu = MENU.flatMap((m) => m.isi.map((s) => s.href));
    expect([...menu].sort()).toEqual([...new Set(lama)].sort());
    expect(new Set(menu).size).toBe(menu.length);
  });

  it("setiap alamat di menu punya halaman", () => {
    for (const s of MENU.flatMap((m) => m.isi)) {
      expect(existsSync(join(process.cwd(), "app", ...s.href.split("/").filter(Boolean), "page.tsx")), s.href).toBe(true);
    }
  });

  it("alamat menunjuk kelompok dan butir yang benar", () => {
    const di = (p: string) => {
      const x = menuDiAlamat(p);
      return x && [x.menu.id, x.href];
    };
    expect(di("/cuaca/hujan")).toEqual(["hari-ini", "/cuaca/hujan"]);
    expect(di("/jalan/feri/panduan")).toEqual(["hari-ini", "/jalan/feri/panduan"]);
    expect(di("/makan/tempat/golden-prawn")).toEqual(["makan", "/makan"]);
    expect(di("/cerita/sejarah")).toEqual(["baca", "/cerita/sejarah"]);
    expect(di("/cerita/angka")).toEqual(["data", "/cerita/angka"]);
    expect(di("/berita")).toEqual(["baca", "/berita"]);
    expect(di("/info/darurat")).toEqual(["layanan", "/info/darurat"]);
    expect(di("/makanan-lain")).toBeUndefined();
    expect(di("/")).toBeUndefined();
  });

  it("urutan bagian sesuai keputusan pemilik", () => {
    // Urutan menurut keperluan pembaca (9 Nov 2026). Info Loker hanya ada saat formulir aktif, termasuk di tes.
    expect(BAGIAN.map((b) => b.nama)).toEqual([
      "Cuaca",
      "CCTV",
      "Transportasi",
      "Layanan Warga",
      "Makanan",
      "Tempat dan Kegiatan",
      "Dari Media Lain",
      "Jurnal",
      "Infografik",
      "Dataset",
      "Sejarah dan Budaya",
      "Komunitas",
      "Tukang Langganan",
      "Info Loker",
    ]);
  });

  it("setiap nama menu dan submenu memakai Title Case", () => {
    for (const b of BAGIAN) {
      expect(kaidahJudul(b.nama), b.nama).toBe(b.nama);
      for (const s of b.isi) expect(kaidahJudul(s.label), s.label).toBe(s.label);
    }
  });

  it("peta transportasi di ujung submenu, tidak di antara Trans Batam dan Feri", () => {
    const isi = BAGIAN.find((b) => b.id === "transportasi")?.isi.map((s) => s.label) ?? [];
    expect(isi.slice(0, 3)).toEqual(expect.arrayContaining(["Trans Batam", "Feri"]));
    expect(isi.indexOf("Feri") - isi.indexOf("Trans Batam")).toBe(1);
    expect(isi.at(-1)).toBe("Peta Transportasi");
  });

  it("alamat menunjuk bagian yang benar", () => {
    expect(bagianDiAlamat("/cuaca/hujan")?.id).toBe("cuaca");
    expect(bagianDiAlamat("/cctv")?.id).toBe("cctv");
    expect(bagianDiAlamat("/kartu-pos")?.id).toBe("budaya");
    expect(bagianDiAlamat("/jalan/feri/panduan")?.id).toBe("transportasi");
    expect(bagianDiAlamat("/makanan-lain")).toBeUndefined();
    expect(bagianDiAlamat("/")).toBeUndefined();
  });
});

describe("pencarian situs", () => {
  const halaman = halamanSitus(BAGIAN);

  it("menemukan halaman dan tidak peka huruf besar", () => {
    expect(cariDi(halaman, "TRANS BATAM", (h) => [h.nama, h.bagian])[0].href).toBe("/jalan/trans-batam");
    expect(cariDi(halaman, "nomor darurat", (h) => [h.nama, h.bagian])[0].href).toBe("/info/darurat");
  });

  it("semua kata harus ada, dan nama yang diawali kata itu lebih dulu", () => {
    const d = [{ n: "Masjid Raya" }, { n: "Raya Bakso" }, { n: "Bakso" }];
    expect(cariDi(d, "raya", (x) => [x.n]).map((x) => x.n)).toEqual(["Raya Bakso", "Masjid Raya"]);
    expect(cariDi(d, "bakso raya", (x) => [x.n]).map((x) => x.n)).toEqual(["Raya Bakso"]);
    expect(cariDi(d, "   ", (x) => [x.n])).toEqual([]);
  });

  it("ejaan mi dan mie, sop dan sup, dianggap sama", () => {
    const d = [{ n: "Kedai Mi Lendir" }, { n: "Mie Tarempa Asli" }, { n: "Ayam Minang" }, { n: "Sop Ikan Aliang" }];
    const cari = (q: string) => cariDi(d, q, (x) => [x.n]).map((x) => x.n);
    expect(cari("mie lendir")).toEqual(["Kedai Mi Lendir"]);
    expect(cari("mi lendir")).toEqual(["Kedai Mi Lendir"]);
    expect(cari("mi tarempa")).toEqual(["Mie Tarempa Asli"]);
    expect(cari("sup ikan")).toEqual(["Sop Ikan Aliang"]);
    // "mi" yang diikuti kata lain adalah kata utuh. Kata yang masih diketik tetap boleh separuh.
    expect(cari("mi ayam")).toEqual([]);
    expect(cari("ayam mi")).toEqual(["Ayam Minang"]);
  });

  it("baris hasil menyebut menu yang membuatnya ditemukan", () => {
    const menu = ["Mi Lendir", "Nasi Kari", "Kopi Tarik"];
    expect(menuCocok("mie lendir", "Kedai Kopi Harum Manis", menu)).toBe("Mi Lendir");
    expect(menuCocok("nasi kari lubuk baja", "Kedai Kopi Harum Manis", menu)).toBe("Nasi Kari");
    // Nama yang sudah memuat katanya tidak perlu penjelasan.
    expect(menuCocok("kopi", "Kedai Kopi Harum Manis", menu)).toBeUndefined();
    expect(menuCocok("apotek", "Apotek Sehat")).toBeUndefined();
  });
});

describe("data tempat", () => {
  const places = placeSchema.array().parse(baca("data/places.json"));
  const stats = statsSchema.parse(baca("data/places_stats.json")) as {
    total_tempat: number;
    per_status_koordinat: Record<string, number>;
  };

  it("jumlah cocok dengan statistik", () => {
    expect(places.length).toBe(stats.total_tempat);
  });

  it("status koordinat cocok dengan statistik", () => {
    const hitung: Record<string, number> = {};
    for (const p of places) hitung[p.status_koordinat] = (hitung[p.status_koordinat] ?? 0) + 1;
    expect(hitung).toEqual(stats.per_status_koordinat);
  });

  it("tempat tanpa koordinat berstatus perlu_diisi_user, tidak ada koordinat tebakan", () => {
    const tanpa = places.filter((p) => p.lat == null || p.lng == null);
    expect(tanpa.every((p) => p.status_koordinat === "perlu_diisi_user")).toBe(true);
  });

  it("tidak ada kolom pajak di data hotel", () => {
    const kepala = readFileSync(join(process.cwd(), "data/akomodasi/hotel.csv"), "utf8").split("\n")[0].toLowerCase();
    expect(kepala).not.toMatch(/npwpd|\bnop\b|sspd|sptpd|pajak/);
  });
});

describe("kaidah judul", () => {
  it("Title Case, kata tugas tetap kecil, kapital yang ada tidak diubah", () => {
    expect(kaidahJudul("Martabak dan Prata")).toBe("Martabak dan Prata");
    expect(kaidahJudul("Oleh-Oleh dan Kue")).toBe("Oleh-Oleh dan Kue");
    expect(kaidahJudul("Dim Sum dan Masakan Tionghoa")).toBe("Dim Sum dan Masakan Tionghoa");
    expect(kaidahJudul("Udang mentega/sereal")).toBe("Udang Mentega/Sereal");
    expect(kaidahJudul("Telaga Punggur—Tanjung Uban (kapal cepat)")).toBe("Telaga Punggur—Tanjung Uban (Kapal Cepat)");
    expect(kaidahJudul("Hari Jadi ke-196")).toBe("Hari Jadi ke-196");
    expect(kaidahJudul("Tour de Batam (UCI)")).toBe("Tour de Batam (UCI)");
    expect(kaidahJudul("di atas laut")).toBe("Di Atas Laut");
    expect(kaidahJudul("Seafood and gonggong", KATA_TUGAS_EN)).toBe("Seafood and Gonggong");
  });
});
