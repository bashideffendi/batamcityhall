import { describe, expect, it } from "vitest";
import { INFOGRAFIK_REPO, type Infografik } from "@/features/infografik/data";
import { TULISAN, type Tulisan } from "@/features/jurnal/data";
import { bersihkanDok } from "@/features/jurnal/dok";
import { labelTulisan, TOPIK } from "@/features/jurnal/rubrik";
import { berinfografik, kartuInfografik, tulisanPemuat } from "@/features/jurnal/susunan";
import { KECAMATAN } from "@/lib/data/konstanta";
import { cariRubrik, diKelompok, LIPUTAN, NAMA_RUBRIK, RUBRIK } from "@/lib/rubrik";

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
  gambar: { src: "/grafis/uji.webp", w: 1080, h: 3000, deskripsi: "Isi." },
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

  it("rubrik: Berita, sebelas rubrik Liputan, dan Opini; alamatnya unik", () => {
    expect(LIPUTAN).toHaveLength(11);
    expect(RUBRIK).toHaveLength(13);
    expect(new Set(RUBRIK.map((r) => r.id)).size).toBe(RUBRIK.length);
    expect(new Set(RUBRIK.map((r) => r.href)).size).toBe(RUBRIK.length);
    expect(cariRubrik("Kuliner")?.href).toBe("/liputan/kuliner");
    expect(cariRubrik("Sejarah")?.href).toBe("/liputan/sejarah");
    expect(cariRubrik("Tokoh")?.href).toBe("/liputan/tokoh");
    expect(cariRubrik("Asal-Usul")?.href).toBe("/liputan/asal-usul");
    expect(cariRubrik("Telaah")).toBeUndefined();
    expect(diKelompok("Musik & Film", "liputan")).toBe(true);
    expect(diKelompok("Opini", "liputan")).toBe(false);
  });

  it("topik hanya disebut bila rubriknya belum menyebutnya", () => {
    expect(labelTulisan({ rubrik: "Kuliner", topik: "Makanan" })).toBe("Kuliner");
    expect(labelTulisan({ rubrik: "Asal-Usul", topik: "Kota" })).toBe("Asal-Usul");
    expect(labelTulisan({ rubrik: "Berita", topik: "Makanan" })).toBe("Berita · Makanan");
    expect(labelTulisan({ rubrik: "Opini", topik: "Transportasi" })).toBe("Opini · Transportasi");
    expect(labelTulisan({ rubrik: "Berita" })).toBe("Berita");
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
