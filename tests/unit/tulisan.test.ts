import { describe, expect, it } from "vitest";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { angkaKe, sorotanPoster, tabelPoster } from "@/features/infografik/sorotan";
import { bacaJuga, TULISAN, type Tulisan } from "@/features/jurnal/data";
import { pecahParagraf, pisahRujukan } from "@/features/konten/skema";
import { artikel, kumpulanData, remahLd } from "@/lib/data-terstruktur";

const T: Tulisan = {
  slug: "satu",
  judul: "Satu",
  penulis: "Redaksi Barelang.co",
  tanggal: "2026-12-01",
  rubrik: "Sejarah",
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
});

describe("rujukan dari dashboard", () => {
  it("memisahkan bagian Rujukan di akhir tulisan dan membuang penomoran", () => {
    const { isi, rujukan } = pisahRujukan("Paragraf satu.\n\nParagraf dua.\n\nRujukan\n1. Perda 4/2009\n- Buku B, 1999\n\n");
    expect(pecahParagraf(isi)).toEqual(["Paragraf satu.", "Paragraf dua."]);
    expect(rujukan).toEqual(["Perda 4/2009", "Buku B, 1999"]);
  });

  it("menerima baris Windows dan titik dua", () => {
    expect(pisahRujukan("Isi.\r\n\r\nRUJUKAN:\r\nDokumen A").rujukan).toEqual(["Dokumen A"]);
  });

  it("tidak salah memotong kata rujukan di tengah kalimat atau tanpa isi", () => {
    for (const isi of ["RSUD menjadi rujukan\nbagi warga.", "Isi.\n\nRujukan\n", "Rujukan\nDokumen A"]) {
      expect(pisahRujukan(isi)).toEqual({ isi, rujukan: [] });
    }
  });
});

describe("Baca Juga", () => {
  const info = [
    { slug: "a", judul: "A" },
    { slug: "b", judul: "B" },
  ];

  it("mendahulukan pilihan redaksi, lalu rubrik yang sama, tanpa tulisan itu sendiri", () => {
    const semua = [T, { ...T, slug: "dua", rubrik: "Makanan" }, { ...T, slug: "tiga" }];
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
});

describe("isi infografik dalam teks", () => {
  const poster = INFOGRAFIK_REPO.flatMap((i) => (i.poster ? [i.poster] : []));

  it.each(poster)("tabel %s lengkap dan angka sorotannya terisi", (id) => {
    const { kepala, baris } = tabelPoster(id);
    expect(baris.length).toBeGreaterThan(1);
    for (const b of baris) {
      expect(b).toHaveLength(kepala.length);
      for (const sel of b) expect(sel).not.toMatch(/^$|NaN|undefined/);
    }
    expect(sorotanPoster(id).angka).toMatch(/\d/);
  });

  it("jumlah kunjungan per negara sama dengan totalnya", () => {
    const nilai = tabelPoster("wisman").baris.map((b) => angkaKe(b[1]));
    expect(nilai.slice(0, -1).reduce((a, b) => a + b, 0)).toBe(nilai.at(-1));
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
