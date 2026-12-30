import { describe, expect, it } from "vitest";
import { INFOGRAFIK_REPO, type Infografik } from "@/features/infografik/data";
import { TULISAN, type Tulisan } from "@/features/jurnal/data";
import { bersihkanDok } from "@/features/jurnal/dok";
import { labelTulisan, NAMA_RUBRIK, RUBRIK, TOPIK } from "@/features/jurnal/rubrik";
import { berinfografik, kartuInfografik, susunJurnal, tulisanPemuat } from "@/features/jurnal/susunan";
import { KECAMATAN } from "@/lib/data/konstanta";

const t = (slug: string, rubrik: string, hari: number, isi: string[] = []): Tulisan => ({
  slug,
  judul: `Judul ${slug}`,
  penulis: "Penulis Uji",
  tanggal: `2026-12-${String(hari).padStart(2, "0")}`,
  rubrik,
  topik: "Kota",
  ringkasan: "Ringkasan.",
  gambar: "/grafis/uji.webp",
  isi: [],
  dok: bersihkanDok({ type: "doc", content: isi.map((s) => ({ type: "infografik", attrs: { slug: s } })) }),
});
const g = (slug: string, hari: number): Infografik => ({
  slug,
  judul: `Grafik ${slug}`,
  topik: "Ekonomi",
  ringkasan: "Ringkasan.",
  tanggal: `2026-12-${String(hari).padStart(2, "0")}`,
  penulis: "Redaksi Uji",
});
const slug = (daftar: { slug: string }[]) => daftar.map((x) => x.slug);

describe("daftar tetap", () => {
  it("tulisan dan infografik bawaan memakai rubrik, topik, dan kecamatan dari daftarnya", () => {
    for (const x of TULISAN) {
      expect(NAMA_RUBRIK, x.slug).toContain(x.rubrik);
      expect(TOPIK, x.slug).toContain(x.topik);
      if (x.wilayah) expect(KECAMATAN, x.slug).toContain(x.wilayah);
    }
    for (const i of INFOGRAFIK_REPO) expect(TOPIK, i.slug).toContain(i.topik);
  });

  it("alamat rubrik unik", () => expect(new Set(RUBRIK.map((r) => r.id)).size).toBe(RUBRIK.length));

  it("topik yang tersirat dari rubriknya tidak diulang", () => {
    expect(labelTulisan({ rubrik: "Kuliner", topik: "Makanan" })).toBe("Kuliner");
    expect(labelTulisan({ rubrik: "Cerita Kota", topik: "Kota" })).toBe("Cerita Kota");
    expect(labelTulisan({ rubrik: "Berita", topik: "Makanan" })).toBe("Berita · Makanan");
    expect(labelTulisan({ rubrik: "Sejarah" })).toBe("Sejarah");
  });
});

describe("susunan halaman Jurnal", () => {
  it("tanpa tulisan tidak gagal", () => expect(susunJurnal([])).toEqual({ terbaru: [], baris: [], lain: [] }));

  it("selama isinya sedikit, semuanya satu daftar tanpa baris rubrik", () => {
    const semua = [t("a", "Opini", 9), t("b", "Sejarah", 8), t("c", "Opini", 7)];
    expect(susunJurnal(semua)).toEqual({ terbaru: semua, baris: [], lain: [] });
  });

  it("tiga tulisan membuka baris, dan barisnya tetap penuh", () => {
    const s = susunJurnal([t("k3", "Kuliner", 9), t("s1", "Sejarah", 8), t("k2", "Kuliner", 7), t("k1", "Kuliner", 6)]);
    expect(slug(s.terbaru)).toEqual(["k3"]);
    expect(s.baris.map((b) => [b.rubrik.id, slug(b.tulisan)])).toEqual([["kuliner", ["k3", "k2", "k1"]]]);
    expect(slug(s.lain)).toEqual(["s1"]);
  });

  it("tulisan terbaru tidak diulang bila barisnya sudah penuh tanpa itu", () => {
    const s = susunJurnal([4, 3, 2, 1].map((n) => t(`k${n}`, "Kuliner", n)));
    expect(slug(s.terbaru)).toEqual(["k4"]);
    expect(slug(s.baris[0].tulisan)).toEqual(["k3", "k2", "k1"]);
    expect(s.lain).toEqual([]);
  });

  it("setiap tulisan tampil di halaman ini atau ada di halaman rubrik yang punya baris", () => {
    const semua = Array.from({ length: 28 }, (_, n) => t(`x${n}`, NAMA_RUBRIK[(n * n) % 6], 28 - n));
    const s = susunJurnal(semua);
    const terjangkau = new Set([
      ...slug(s.terbaru),
      ...slug(s.lain),
      ...slug(semua.filter((x) => s.baris.some((b) => b.rubrik.nama === x.rubrik))),
    ]);
    expect(terjangkau.size).toBe(semua.length);
  });
});

describe("halaman Infografik", () => {
  const grafik = [g("satu", 1), g("dua", 2), g("tiga", 3)];

  it("tulisan yang memuat infografik menjadi satu kartu yang membuka tulisannya", () => {
    const tulisan = [t("berita-uji", "Berita", 9, ["dua", "satu"]), t("tanpa", "Berita", 8)];
    expect(kartuInfografik(grafik, tulisan).map((k) => [k.href, k.i.slug, k.label])).toEqual([
      ["/jurnal/berita-uji", "dua", "Berita · Kota"],
      ["/infografik/tiga", "tiga", "Ekonomi"],
    ]);
    expect([...berinfografik(grafik, tulisan)]).toEqual(["berita-uji"]);
    expect(slug(tulisanPemuat("satu", tulisan))).toEqual(["berita-uji"]);
  });

  it("infografik yang sudah tidak terbit tidak membuat kartu kosong", () => {
    const tulisan = [t("berita-uji", "Berita", 9, ["hilang"])];
    expect(kartuInfografik(grafik, tulisan).map((k) => k.href)).toEqual([
      "/infografik/tiga",
      "/infografik/dua",
      "/infografik/satu",
    ]);
    expect(berinfografik(grafik, tulisan).size).toBe(0);
  });
});
