import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import alihan from "@/data/dataset/alihan.json";
import katalog from "@/data/dataset/katalog.json";
import { DATASET, dataPilihan, IKON_TEMA, INDEKS, serupa, tanggalRilis, TEMA } from "@/features/dataset/data";
import { angka, diagramDari } from "@/features/dataset/diagram";
import { cariBaris, tahunDari } from "@/features/dataset/indeks";
import nextConfig from "@/next.config";

// Menu Dataset (keputusan pemilik 9 Nov 2026): penyedia sebagai teks tanpa tautan, tanpa data pribadi dan pajak.
const DIR = join(process.cwd(), "data", "dataset", "pratinjau");
const K = katalog as {
  tema: { id: string; nama: string }[];
  dataset: { slug: string; judul: string; tema: string; penyedia: string; jumlah: number; kolom: number }[];
};
const pratinjau = readdirSync(DIR).map((f) => ({ f, isi: readFileSync(join(DIR, f), "utf8") }));

describe("katalog Dataset", () => {
  it("slug unik, tiap dataset punya tema dikenal dan berkas pratinjau", () => {
    const slug = K.dataset.map((d) => d.slug);
    expect(new Set(slug).size).toBe(slug.length);
    const tema = new Set(K.tema.map((t) => t.id));
    for (const d of K.dataset) {
      expect(tema.has(d.tema), d.slug).toBe(true);
      expect(existsSync(join(DIR, `${d.slug}.json`)), d.slug).toBe(true);
      expect(d.jumlah, d.slug).toBeGreaterThan(0);
    }
    expect(pratinjau).toHaveLength(K.dataset.length);
  });

  it("tidak ada tautan, alamat situs pemerintah, atau tag HTML di katalog dan pratinjau", () => {
    const pola = /https?:\/\/|\.go\.id\b|<[a-z][^>]*>/i;
    expect(JSON.stringify(K)).not.toMatch(pola);
    expect(pratinjau.filter((p) => pola.test(p.isi)).map((p) => p.f)).toEqual([]);
  });

  it("tidak ada kolom data pribadi atau pajak", () => {
    const pribadi =
      /^(nik|nip|no_?kk|kk|ktp|no_?ktp|nama_?kk|kepala_?kel|no_?hp|hp|telp|telepon|email|no_?kontak|kontak|pemilik)$/i;
    const pajak = /pajak|pbjt|retribusi|npwpd|sspd|sptpd/i;
    for (const p of pratinjau) {
      const { kolom } = JSON.parse(p.isi) as { kolom: string[] };
      expect(
        kolom.filter((k) => pribadi.test(k) || pajak.test(k)),
        p.f,
      ).toEqual([]);
    }
    expect(K.dataset.filter((d) => /pajak|pbjt|retribusi/i.test(d.judul)).map((d) => d.judul)).toEqual([]);
  });

  it("dataset yang sensitif secara sosial tidak diterbitkan", () => {
    expect(
      K.dataset.filter((d) => /pekerja liar|penertiban|unjuk rasa|ruli|bnba/i.test(d.judul)).map((d) => d.judul),
    ).toEqual([]);
  });

  it("pratinjau paling banyak 50 baris dan lebar baris sama dengan jumlah kolom", () => {
    for (const p of pratinjau) {
      const { kolom, baris } = JSON.parse(p.isi) as { kolom: string[]; baris: string[][] };
      expect(baris.length, p.f).toBeLessThanOrEqual(50);
      expect(
        baris.every((b) => b.length === kolom.length),
        p.f,
      ).toBe(true);
    }
  });

  it("tidak ada dua dataset yang penyedia, judul, dan isinya sama persis", () => {
    const isi = new Map(pratinjau.map((p) => [p.f.replace(".json", ""), p.isi]));
    const kunci = K.dataset.map((d) => `${d.penyedia}|${d.judul}|${d.jumlah}|${isi.get(d.slug)}`);
    // Tiga pasang "(Bagian 2)" berjudul beda, jadi tidak ikut terhitung di sini.
    expect(new Set(kunci).size).toBe(kunci.length);
  });

  it("alamat dataset kembar yang dilepas dialihkan ke dataset yang masih ada", async () => {
    const ada = new Set(K.dataset.map((d) => d.slug));
    const pasangan = Object.entries(alihan as Record<string, string>);
    expect(pasangan.length).toBeGreaterThan(100);
    expect(pasangan.filter(([lama, baru]) => ada.has(lama) || !ada.has(baru))).toEqual([]);
    const rute = new Map((await nextConfig.redirects!()).map((r) => [r.source, r.destination]));
    expect(pasangan.filter(([lama, baru]) => rute.get(`/dataset/${lama}`) !== `/dataset/${baru}`)).toEqual([]);
  });
});

describe("tampilan Dataset", () => {
  it("dataset terbaru lebih dulu, dan tiap tema punya gambar yang ada berkasnya", () => {
    const th = DATASET.map((d) => tahunDari(d.periode ?? "").at(-1) ?? 0);
    expect(th).toEqual([...th].sort((a, b) => b - a));
    for (const t of TEMA)
      expect(existsSync(join(process.cwd(), "public/grafis/komik/kecil", `${IKON_TEMA[t.id]}.webp`)), t.id).toBe(true);
  });

  it("rentang tahun dan tanggal rilis penyedia", () => {
    expect(tahunDari("2021–2023")).toEqual([2021, 2022, 2023]);
    expect(tahunDari("2024")).toEqual([2024]);
    expect(tahunDari("")).toEqual([]);
    expect(tanggalRilis("05 Aug 2024")).toBe("5 Agustus 2024");
    expect(tanggalRilis("21 Feb 2023")).toBe("21 Februari 2023");
    expect(tanggalRilis("30 Dec 2022")).toBe("30 Desember 2022");
    expect(tanggalRilis(undefined)).toBeNull();
    for (const d of DATASET)
      if (d.rilis)
        expect(tanggalRilis(d.rilis), d.slug).toMatch(
          /^[1-9]\d? (Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)[a-z]* \d{4}$/,
        );
  });

  it("pencarian: istilah sehari-hari menemukan judul yang memakai istilah kantor", () => {
    const judul = (q: string) => cariBaris(INDEKS, q).map((b) => b.j);
    expect(judul("sekolah").length).toBeGreaterThan(40);
    expect(judul("sekolah").some((j) => /\bSMP\b/.test(j) && !/sekolah/i.test(j))).toBe(true);
    expect(judul("feri").some((j) => /kapal penumpang/i.test(j))).toBe(true);
    expect(judul("turis").some((j) => /mancanegara/i.test(j))).toBe(true);
    expect(judul("penduduk 2024").every((j) => /penduduk/i.test(j))).toBe(true);
    for (const q of ["puskesmas", "air bersih", "ekspor", "wisatawan"]) expect(judul(q).length, q).toBeGreaterThan(0);
    expect(judul("dinas kesehatan").length).toBeGreaterThan(30);
    expect(judul("zzzz")).toEqual([]);
  });

  it("dataset serupa tidak memuat dirinya sendiri, setema, dan paling banyak empat", () => {
    for (const d of DATASET.filter((_, i) => i % 40 === 0)) {
      const s = serupa(d);
      expect(s.length).toBeLessThanOrEqual(4);
      expect(
        s.every((x) => x.slug !== d.slug && x.tema === d.tema),
        d.slug,
      ).toBe(true);
    }
  });
});

describe("diagram Dataset", () => {
  const tabel = (kolom: string[], baris: string[][], d = {}) =>
    diagramDari(
      {
        slug: "uji",
        judul: "Uji",
        jenis: "tabel",
        penyedia: "Satu Data Kota Batam",
        jumlah: baris.length,
        periode: "2024",
        satuan: "Orang",
        catatan: [],
        ...d,
      },
      { kolom, baris },
    );
  const K1 = ["Wilayah atau Rincian", "Tahun 2024"];

  it("angka gaya Indonesia, dan yang meragukan ditolak", () => {
    expect(angka("225.144")).toBe(225144);
    expect(angka("85,33")).toBe(85.33);
    expect(angka("0")).toBe(0);
    for (const s of ["78.76", "1,234.5", "", "-", "12 orang", "007"]) expect(angka(s), s).toBeNull();
  });

  it("tabel bersih digambar dari yang terbesar", () => {
    const g = tabel(K1, [
      ["Nongsa", "120"],
      ["Sagulung", "1.300"],
      ["Galang", "60"],
    ]);
    expect(g?.bentuk).toBe("batang");
    expect(g?.baris.map((b) => b.nama)).toEqual(["Sagulung", "Nongsa", "Galang"]);
    expect(g?.baris[0].teks).toBe("1.300");
  });

  it("deret tahun menjadi kolom", () => {
    const g = tabel(
      ["Wilayah atau Rincian", "Tahun 2022", "Tahun 2023", "Tahun 2024"],
      [["Peserta", "10", "20", "30"]],
    );
    expect(g?.bentuk).toBe("kolom");
    expect(g?.baris.map((b) => b.nama)).toEqual(["2022", "2023", "2024"]);
  });

  it("yang meragukan tetap tabel saja", () => {
    const bersih = [
      ["Nongsa", "120"],
      ["Sagulung", "1.300"],
      ["Galang", "60"],
    ];
    expect(
      tabel(K1, [
        ["Nongsa", "120"],
        ["Sagulung", "1,18"],
        ["Galang", "60"],
      ]),
    ).toBeNull();
    expect(
      tabel(K1, [
        ["Nongsa", "120"],
        ["Sagulung", "0"],
        ["Galang", "60"],
        ["Bulang", "80"],
      ]),
    ).toBeNull();
    expect(
      tabel(K1, [
        ["Nongsa", "450"],
        ["Sagulung", "450"],
        ["Galang", "60"],
      ]),
    ).toBeNull();
    expect(
      tabel(K1, [
        ["Jumlah Guru", "120"],
        ["Sagulung", "1.300"],
        ["Galang", "60"],
      ]),
    ).toBeNull();
    expect(tabel(K1, bersih, { satuan: undefined })).toBeNull();
    expect(tabel(K1, bersih, { jumlah: 90 })).toBeNull();
    expect(tabel(K1, bersih, { catatan: ["Angkanya sama dengan tahun lalu."] })).toBeNull();
    expect(tabel(K1, bersih, { penyedia: "Geoportal BP Batam" })).toBeNull();
  });

  it("katalog: cukup banyak yang digambar, dan Data Pilihan bisa digambar semua", () => {
    const n = DATASET.filter((d) => {
      const p = pratinjau.find((x) => x.f === `${d.slug}.json`);
      return p && diagramDari(d, JSON.parse(p.isi));
    }).length;
    expect(n).toBeGreaterThan(90);
    expect(dataPilihan().map((c) => c.diagram.baris.length)).toEqual([12, 12, 5]);
  });
});
