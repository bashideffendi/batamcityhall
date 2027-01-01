import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { bacaJuga, TULISAN, type Tulisan } from "@/features/jurnal/data";
import { teksDok } from "@/features/jurnal/dok";
import { artikel, kumpulanData, remahLd } from "@/lib/data-terstruktur";
import { lebarSebaris } from "@/features/infografik/jajar";
import { salinanKecil } from "@/lib/gambar-kecil";

const T: Tulisan = {
  slug: "satu",
  judul: "Satu",
  penulis: "Redaksi Barelang.co",
  tanggal: "2026-12-01",
  rubrik: "Asal-Usul",
  ringkasan: "",
  gambar: "",
  isi: ["A"],
};

describe("tulisan Jurnal di repo", () => {
  it.each(TULISAN.map((t) => [t.slug, t] as const))("%s punya rujukan dan keterangan gambar", (_, t) => {
    expect(t.rujukan?.length).toBeGreaterThan(0);
    for (const r of t.rujukan ?? []) expect(r, "rujukan berupa teks tanpa tautan").not.toMatch(/https?:|www\./);
    expect(t.ketGambar).toBeTruthy();
  });

  // Pemilik, 31 Des 2026: media lain tidak disebut. Koran Singapura 1980-an dan RRI sebagai radio zaman itu boleh (arsip).
  const MEDIA = /\b(?:Batam ?Pos|Tribun(?:news| ?Batam)?|Kompas|detik(?:com|News|Inet|Sumut)|ANTARA|CNN|CNBC|Liputan ?6|Kumparan|Tirto|Republika|GoWest|Ulasan\.co|RRI|Jakarta Post|Batamnews|Teras Batam|Suara ?Batam|Batambanget|Harian Lingga|Indotren|Good News From Indonesia|GNFI)\b/;
  it("tidak menyebut media lain di Rujukan dan baris sumber infografik", () => {
    const baris = [...TULISAN.flatMap((t) => t.rujukan ?? []), ...INFOGRAFIK_REPO.map((i) => i.sumber ?? "")];
    expect(baris.filter((b) => MEDIA.test(b))).toEqual([]);
  });
});

describe("infografik di tulisan repo", () => {
  it("disisipkan menurut alamatnya, sudah terbit, dan tidak ikut terbaca sebagai paragraf", () => {
    const slug = new Set(INFOGRAFIK_REPO.map((i) => i.slug));
    const berinfografik = TULISAN.filter((t) => t.dok);
    expect(berinfografik.length).toBeGreaterThan(0);
    for (const t of berinfografik) {
      for (const b of t.dok!.content) if (b.type === "infografik") expect(slug, t.slug).toContain(b.attrs.slug);
      // Judul daftar (Bumbu Halus) ditulis tebal dan bukan paragraf isi.
      const paragraf = t.dok!.content.flatMap((b) => (b.type === "paragraph" && !b.content.some((s) => s.type === "text" && s.marks) ? [b] : []));
      expect(paragraf).toHaveLength(t.isi.length);
      expect(t.isi.every((p) => typeof p === "string")).toBe(true);
    }
  });
});

describe("gambar di dalam tulisan repo", () => {
  it("berkasnya ada, ukurannya sesuai, dan punya teks alternatif serta kredit", async () => {
    const gambar = TULISAN.flatMap((t) => t.dok?.content.flatMap((b) => (b.type === "gambar" ? [b.attrs] : [])) ?? []);
    expect(gambar.length).toBeGreaterThan(0);
    for (const g of gambar) {
      const m = await sharp(`public${g.src}`).metadata();
      expect([m.width, m.height], g.src).toEqual([g.w, g.h]);
      expect(g.alt).toBeTruthy();
      expect(g.kredit).toBeTruthy();
    }
  });
});

describe("resep di tulisan repo", () => {
  it("bahan menjadi daftar, langkah bernomor, dan keterangan belum diuji tetap ada", () => {
    const t = TULISAN.find((x) => x.slug === "resep-roti-kirai")!;
    const daftar = t.dok!.content.flatMap((b) => (b.type === "daftar" ? [b] : []));
    expect(daftar.map((b) => [b.attrs.urut, b.content.length])).toEqual([[false, 6], [true, 7], [false, 3]]);
    expect(t.dok!.content.filter((b) => b.type === "heading")).toHaveLength(4);
    expect(teksDok(t.dok!)).toContain("150 g tepung terigu");
    expect(t.isi.at(-1)).toContain("belum kami coba di dapur");
  });
});

describe("Baca Juga", () => {
  const info = [
    { slug: "a", judul: "A" },
    { slug: "b", judul: "B" },
  ];

  it("mendahulukan pilihan redaksi, lalu rubrik yang sama, tanpa tulisan itu sendiri", () => {
    const semua = [T, { ...T, slug: "dua", rubrik: "Kuliner" }, { ...T, slug: "tiga" }];
    const pilihan = { judul: "Kampung Tua", href: "/cerita/kampung-tua", jenis: "Kampung Tua" };
    expect(bacaJuga({ ...T, terkait: [pilihan] }, semua, info).map((b) => b.href)).toEqual([
      "/cerita/kampung-tua",
      "/jurnal/tiga",
      "/jurnal/dua",
    ]);
  });

  it("mengisi sisanya dengan infografik dan tidak mengulang alamat", () => {
    const ganda = { judul: "A", href: "/infografik/a", jenis: "Infografik" };
    expect(bacaJuga({ ...T, terkait: [ganda] }, [T], info).map((b) => b.href)).toEqual(["/infografik/a", "/infografik/b"]);
  });

  it("tidak menawarkan infografik yang sudah tampil di dalam tulisannya", () => {
    const dok: Tulisan["dok"] = { type: "doc", content: [{ type: "infografik", attrs: { slug: "a" } }] };
    expect(bacaJuga({ ...T, dok }, [T], info).map((b) => b.href)).toEqual(["/infografik/b"]);
  });

  it("pilihan yang sudah ditarik tidak tampil, dan yang berganti judul memakai judul terbaru", () => {
    const pilihan = [
      { judul: "Sudah Ditarik", href: "/jurnal/hilang", jenis: "Asal-Usul" },
      { judul: "Judul Lama", href: "/jurnal/dua", jenis: "Asal-Usul" },
    ];
    const semua = [T, { ...T, slug: "dua", judul: "Judul Baru" }];
    expect(bacaJuga({ ...T, terkait: pilihan }, semua, []).map((b) => b.judul)).toEqual(["Judul Baru"]);
  });
});

describe("deretan infografik", () => {
  it("poster sebaris sama tinggi dan muat sebaris, baris terakhir tidak melebar sendiri", () => {
    const rasio = [0.341, 0.245, 0.283, 0.302, 0.206, 0.176];
    const lebar = lebarSebaris(rasio, 4);
    const tinggi = lebar.map((l, n) => l / rasio[n]);
    expect(lebar.slice(0, 4).reduce((a, l) => a + l, 0)).toBeLessThanOrEqual(1);
    expect(Math.max(...tinggi) / Math.min(...tinggi)).toBeLessThan(1.01);
    // Satu poster sendirian memakai seperempat baris.
    expect(lebarSebaris([0.3], 4)[0]).toBeCloseTo(0.25, 2);
  });
});

describe("infografik di repo", () => {
  it.each(INFOGRAFIK_REPO.map((i) => [i.slug, i] as const))("%s: berkasnya ada, ukurannya benar, salinan kecilnya utuh, isinya ada dalam teks", async (_, i) => {
    const { w, h, src, deskripsi } = i.gambar;
    // Semua seukuran 9:16 (pemilik, 30 Des 2026).
    expect([w, h]).toEqual([1080, 1920]);
    expect(await sharp(`public${src}`).metadata()).toMatchObject({ width: w, height: h });
    const kecil = await sharp(`public${salinanKecil(src)}`).metadata();
    expect(kecil.width / kecil.height).toBeCloseTo(w / h, 2);
    expect(deskripsi.length).toBeGreaterThan(80);
    expect(i.sumber).toBeTruthy();
  });
});

describe("data terstruktur baru", () => {
  it("jejak halaman berurutan, dan halaman terakhir tanpa alamat", () => {
    const r = remahLd([{ nama: "Jurnal", href: "/jurnal" }, { nama: "Satu" }]) as { itemListElement: Record<string, unknown>[] };
    expect(r.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    expect(String(r.itemListElement[0].item)).toMatch(/\/jurnal$/);
    expect(r.itemListElement[1]).not.toHaveProperty("item");
  });

  it("tanggal artikel tidak dikarang, dan tanggal perubahan ikut bila ada", () => {
    const dasar = { judul: "J", ringkasan: "R", alamat: "/x", penulis: "Redaksi Barelang.co" };
    expect(artikel(dasar)).not.toHaveProperty("datePublished");
    expect(artikel({ ...dasar, diperbarui: "2026-12-02" })).not.toHaveProperty("dateModified");
    expect(artikel({ ...dasar, tanggal: "2026-11-05" }).dateModified).toBe("2026-11-05");
    expect(
      artikel({ ...dasar, jenis: "NewsArticle", tanggal: "2026-11-05", diperbarui: "2026-12-02", gambar: ["/a.jpg", "/b.jpg"] }),
    ).toMatchObject({ "@type": "NewsArticle", dateModified: "2026-12-02", image: [/a\.jpg$/, /b\.jpg$/].map((r) => expect.stringMatching(r)) });
  });

  it("dataset hanya menulis periode berupa tahun, tanpa lisensi", () => {
    const d = { judul: "D", keterangan: "K", alamat: "/dataset/d", penyedia: "BPS" };
    expect(kumpulanData({ ...d, periode: "2021-2025" }).temporalCoverage).toBe("2021/2025");
    expect(kumpulanData({ ...d, periode: "Semester 1 2024" })).not.toHaveProperty("temporalCoverage");
    expect(kumpulanData(d)).not.toHaveProperty("license");
  });
});
