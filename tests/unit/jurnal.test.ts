import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { TULISAN } from "@/features/jurnal/data";
import { bersihkanDok, gambarDok, hrefAman, infografikDok, jumlahKata, ketDanKredit, MAKS_KARAKTER, SkemaDok, teksDok, type Dok, type GambarTulisan } from "@/features/jurnal/dok";
import IsiDok from "@/features/jurnal/IsiDok";
import { GalatAlur, keadaan, pemakaiInfografik, simpanIsi, terbitkan, ubahStatus, versiBerikut } from "@/features/konten/alur-jurnal";
import { gabungTulisan, tulisanDariIsi, tulisanTayang } from "@/features/konten/baca";
import {
  gabungWib,
  isiKosong,
  kapanWib,
  pecahRujukan,
  periksaTerbit,
  segarkan,
  SkemaIsiJurnal,
  sudahTayang,
  teksWaktu,
  type BarisJurnal,
  type IsiJurnal,
  type VersiJurnal,
} from "@/features/konten/jurnal";
import { umpanRss } from "@/features/konten/rss";
import { GalatRevisi, GalatSlugGanda, memoriKosong, storeContoh } from "@/features/konten/store";
import { srcSetUnggahan, unggahanBerukuran, versiUkuran } from "@/lib/gambar-unggahan";

const SRC = "/api/konten/gambar/jurnal/0f8b7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b-besar.webp";
const GAMBAR: GambarTulisan = { src: SRC, w: 1600, h: 1000, alt: "Kapal di dermaga", ket: "Dermaga uji", kredit: "Foto: Redaksi" };
const p = (text: string) => ({ type: "paragraph" as const, content: [{ type: "text" as const, text }] });
const dok = (...content: unknown[]) => ({ type: "doc", content });

const LENGKAP: IsiJurnal = SkemaIsiJurnal.parse({
  ...isiKosong("Redaksi Barelang.co"),
  judul: "Tulisan Uji",
  slug: "tulisan-uji",
  rubrik: "Asal-Usul",
  topik: "Kota",
  ringkasan: "Ringkasan uji.",
  gambar: GAMBAR,
  dok: dok(p("Paragraf pertama.")),
  rujukan: ["Dokumen Uji, 2026"],
});
const KINI = new Date("2026-12-29T03:00:00Z"); // 10.00 WIB
const geser = (menit: number) => new Date(KINI.getTime() + menit * 60_000);
const draf = (isi: Partial<IsiJurnal> = {}) => simpanIsi(null, { ...LENGKAP, ...isi }, KINI);
const terbitSekarang = (b: BarisJurnal, kini = KINI) => terbitkan(b, { waktu: null, tandaiDiperbarui: false, infografikTerbit: [] }, kini);

describe("isi tulisan dibersihkan di server", () => {
  it("hanya simpul, tanda, dan atribut yang dikenal yang tersisa", () => {
    const kotor = dok(
      { type: "heading", attrs: { level: 1, onclick: "x" }, content: [{ type: "text", text: "Subjudul" }] },
      { type: "script", content: [{ type: "text", text: "alert(1)" }] },
      { type: "iframe", attrs: { src: "https://jahat.test" } },
      {
        type: "paragraph",
        attrs: { style: "position:fixed" },
        content: [
          { type: "text", text: "Klik", marks: [{ type: "link", attrs: { href: "javascript:alert(1)", onmouseover: "x" } }, { type: "bold" }] },
          { type: "text", text: " di sini", marks: [{ type: "link", attrs: { href: "https://contoh.test/a", target: "_top" } }, { type: "textStyle", attrs: { color: "red" } }] },
        ],
      },
    );
    expect(SkemaDok.parse(kotor)).toEqual(
      dok(
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Subjudul" }] },
        p("alert(1)"),
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Klik", marks: [{ type: "bold" }] },
            { type: "text", text: " di sini", marks: [{ type: "link", attrs: { href: "https://contoh.test/a" } }] },
          ],
        },
      ),
    );
  });

  it.each([null, "teks", 7, [], {}, { type: "doc" }, { content: "x" }, { content: [null, 3, { type: "paragraph", content: {} }] }])("masukan rusak %j menjadi dokumen kosong", (x) => {
    expect(SkemaDok.parse(x)).toEqual({ type: "doc", content: [] });
  });

  it("hasil yang sudah bersih tidak berubah lagi", () => {
    const sekali = bersihkanDok(dok(p("A"), { type: "blockquote", content: [p("B")] }, { type: "gambar", attrs: GAMBAR }));
    expect(bersihkanDok(sekali)).toEqual(sekali);
  });

  it("daftar dan tabel tempelan menjadi paragraf, teksnya tidak hilang", () => {
    const daftar = { type: "bulletList", content: [{ type: "listItem", content: [p("Satu")] }, { type: "listItem", content: [p("Dua")] }] };
    expect(teksDok(bersihkanDok(dok(daftar)))).toEqual(["Satu", "Dua"]);
  });

  it("gambar di dalam kutipan dipindah ke bawahnya", () => {
    const d = bersihkanDok(dok({ type: "blockquote", content: [p("Kutipan"), { type: "gambar", attrs: GAMBAR }] }));
    expect(d.content.map((b) => b.type)).toEqual(["blockquote", "gambar"]);
  });

  it("susunan yang terlalu dalam dan paragraf kosong dibuang", () => {
    let n: unknown = p("dalam");
    for (let i = 0; i < 50; i++) n = { type: "div", content: [n] };
    expect(bersihkanDok(dok(n, { type: "paragraph" }, p("  "))).content).toEqual([]);
  });

  it("isi yang terlalu panjang ditolak", () => {
    expect(SkemaDok.safeParse(dok(p("a".repeat(MAKS_KARAKTER)))).success).toBe(true);
    expect(SkemaDok.safeParse(dok(p("a".repeat(MAKS_KARAKTER + 1)))).success).toBe(false);
  });

  it.each([
    ["https://contoh.test/a?b=1", true],
    ["/jurnal/satu#dua", true],
    ["http://contoh.test", false],
    ["//contoh.test", false],
    ["/\\contoh.test", false],
    ["javascript:alert(1)", false],
    ["data:text/html,x", false],
    ["https://pengguna:sandi@contoh.test", false],
    ["https://contoh.test/a b", false],
    ["", false],
  ])("tautan %s", (href, boleh) => {
    expect(hrefAman(href) !== null).toBe(boleh);
  });

  it("gambar dari situs lain ditolak, karena bisa menjadi pelacak", () => {
    for (const src of ["https://pelacak.test/a.gif", "data:image/png;base64,AAAA", "javascript:x", "//pelacak.test/x"]) {
      expect(gambarDok(bersihkanDok(dok({ type: "gambar", attrs: { ...GAMBAR, src } }))), src).toEqual([]);
      expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, gambar: { ...GAMBAR, src } }).success, src).toBe(false);
    }
    expect(gambarDok(bersihkanDok(dok({ type: "gambar", attrs: GAMBAR })))).toEqual([GAMBAR]);
  });
});

describe("gambar unggahan", () => {
  it("alamat ukuran lain diturunkan dari ukuran besar", () => {
    expect(unggahanBerukuran(SRC)).toBe(true);
    expect(unggahanBerukuran("https://berkas.test/jurnal/0f8b7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b-besar.webp")).toBe(true);
    expect(unggahanBerukuran("/grafis/cerita-nongsa.webp")).toBe(false);
    expect(versiUkuran(SRC, "kecil")).toMatch(/-kecil\.webp$/);
  });

  it("srcSet hanya memuat ukuran yang lebih kecil dari aslinya", () => {
    expect(srcSetUnggahan(SRC, 1600).match(/\d+w/g)).toEqual(["480w", "960w", "1600w"]);
    expect(srcSetUnggahan(SRC, 700).match(/\d+w/g)).toEqual(["480w", "700w"]);
    expect(srcSetUnggahan(SRC, 300).match(/\d+w/g)).toEqual(["300w"]);
  });
});

describe("tampilan isi di halaman publik", () => {
  const html = (d: Dok) => renderToStaticMarkup(createElement(IsiDok, { dok: d, infografik: INFOGRAFIK_REPO }));

  it("subjudul, kutipan, tautan, gambar, keterangan, kredit, dan teks alternatif", () => {
    const h = html(
      bersihkanDok(
        dok(
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Sub" }] },
          { type: "blockquote", content: [p("Kutip")] },
          { type: "paragraph", content: [{ type: "text", text: "Tautan", marks: [{ type: "link", attrs: { href: "https://contoh.test/a" } }] }] },
          { type: "gambar", attrs: GAMBAR },
        ),
      ),
    );
    expect(h).toContain("<h2>Sub</h2>");
    expect(h).toContain("<blockquote><p>Kutip</p></blockquote>");
    expect(h).toContain('<a href="https://contoh.test/a" target="_blank" rel="noopener noreferrer">Tautan</a>');
    expect(h).toContain('alt="Kapal di dermaga"');
    expect(h).toContain("<figcaption>Dermaga uji. Foto: Redaksi</figcaption>");
  });

  it("infografik tampil dengan judul dan isinya sebagai teks, yang tidak dikenal dilewati", () => {
    const h = html(bersihkanDok(dok({ type: "infografik", attrs: { slug: INFOGRAFIK_REPO[0].slug } }, { type: "infografik", attrs: { slug: "sudah-dihapus" } })));
    expect(h.match(/<figure/g)).toHaveLength(1);
    expect(h).toContain(`href="/infografik/${INFOGRAFIK_REPO[0].slug}"`);
    expect(h).toContain("<summary>Isi Infografik dalam Teks</summary>");
    expect(h).toContain(INFOGRAFIK_REPO[0].gambar.deskripsi);
  });

  it("teks berisi tanda HTML tidak menjadi HTML", () => {
    expect(html(bersihkanDok(dok(p("<img src=x onerror=alert(1)>"))))).toBe("<p>&lt;img src=x onerror=alert(1)&gt;</p>");
  });

  it("keterangan tanpa kredit dan sebaliknya", () => {
    expect(ketDanKredit({ ket: "Dermaga.", kredit: "" })).toBe("Dermaga.");
    expect(ketDanKredit({ ket: "", kredit: "Foto: Redaksi" })).toBe("Foto: Redaksi");
  });
});

describe("infografik di dalam isi", () => {
  const sisip = (slug: unknown) => ({ type: "infografik", attrs: { slug, onclick: "x" } });

  it("hanya alamat yang sah yang tersisa, tanpa atribut lain", () => {
    const d = bersihkanDok(dok(sisip("grafik-satu"), sisip("../admin"), sisip(null), p("A"), sisip("grafik-satu")));
    expect(d.content[0]).toEqual({ type: "infografik", attrs: { slug: "grafik-satu" } });
    expect(d.content).toHaveLength(3);
    expect(infografikDok(d)).toEqual(["grafik-satu"]);
    expect(jumlahKata(d)).toBe(1);
  });

  it("di dalam kutipan dipindah ke bawahnya", () => {
    const d = bersihkanDok(dok({ type: "blockquote", content: [p("Kutip"), sisip("grafik-satu")] }));
    expect(d.content.map((b) => b.type)).toEqual(["blockquote", "infografik"]);
  });

  it("pemakainya hanya tulisan yang tayang atau terjadwal", () => {
    const b = draf({ dok: bersihkanDok(dok(p("A"), sisip("grafik-satu"))) });
    const terbit = terbitkan(b, { waktu: null, tandaiDiperbarui: false, infografikTerbit: ["grafik-satu"] }, KINI);
    const judul = (x: BarisJurnal, slug = "grafik-satu") => pemakaiInfografik([x], slug).map((i) => i.judul);
    expect(judul(b)).toEqual([]);
    expect(judul(terbit)).toEqual(["Tulisan Uji"]);
    expect(judul(terbit, "grafik-dua")).toEqual([]);
    expect(judul(ubahStatus(terbit, "ditarik", KINI))).toEqual([]);
  });
});

describe("isian Jurnal", () => {
  it("rubrik, topik, dan kecamatan hanya dari daftarnya", () => {
    for (const isi of [{ rubrik: "Uji" }, { topik: "Uji" }, { wilayah: "Uji" }]) expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, ...isi }).success).toBe(false);
    expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, rubrik: "Kuliner", topik: "Makanan", wilayah: "Bengkong" }).success).toBe(true);
  });

  it("draf kosong boleh disimpan, isian yang salah bentuk tidak", () => {
    expect(SkemaIsiJurnal.safeParse(isiKosong("")).success).toBe(true);
    expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, slug: "Bukan Alamat" }).success).toBe(false);
    expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, judul: "a".repeat(161) }).success).toBe(false);
    expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, terkait: [{ judul: "X", href: "https://luar.test", jenis: "Y" }] }).success).toBe(false);
    expect(SkemaIsiJurnal.safeParse({ ...LENGKAP, terkait: [{ judul: "X", href: "//luar.test", jenis: "Y" }] }).success).toBe(false);
  });

  it("rujukan satu per baris, tanpa penomoran dan baris kosong", () => {
    expect(pecahRujukan("1. Perda 4/2009\r\n\r\n- Buku B, 1999\n")).toEqual(["Perda 4/2009", "Buku B, 1999"]);
  });

  it("karakter tak terlihat dari dokumen lain dibuang", () => {
    expect(SkemaIsiJurnal.parse({ ...LENGKAP, judul: "\u200bNong\u00adsa\u202e" }).judul).toBe("Nongsa");
  });

  it("jumlah kata dari semua blok", () => {
    expect(jumlahKata(bersihkanDok(dok(p("satu dua"), { type: "blockquote", content: [p("tiga")] })))).toBe(3);
  });
});

describe("pemeriksaan sebelum terbit", () => {
  const kurang = (isi: Partial<IsiJurnal>) => periksaTerbit({ ...LENGKAP, ...isi }, ["ada"]).flatMap((x) => (x.lolos ? [] : x.id));

  it("tulisan lengkap lolos", () => expect(kurang({})).toEqual([]));

  it.each([
    ["ringkasan", { ringkasan: "" }],
    ["penulis", { penulis: "" }],
    ["rubrik", { rubrik: "" }],
    ["topik", { topik: "" }],
    ["isi", { dok: { type: "doc" as const, content: [] } }],
    ["alt", { gambar: { ...GAMBAR, alt: " " } }],
    ["kredit", { gambar: { ...GAMBAR, kredit: "" } }],
    ["rujukan", { rujukan: [] }],
  ])("%s kosong menahan terbit", (id, isi) => expect(kurang(isi as Partial<IsiJurnal>)).toEqual([id]));

  it("tanpa gambar, ketiga butir gambar menahan", () => expect(kurang({ gambar: null })).toEqual(["gambar", "alt", "kredit"]));

  it("gambar di dalam isi ikut diperiksa", () => {
    const d = bersihkanDok(dok(p("A"), { type: "gambar", attrs: { ...GAMBAR, alt: "" } }));
    expect(periksaTerbit({ ...LENGKAP, dok: d }, []).find((x) => x.id === "alt")?.pesan).toContain("gambar ke-1 di isi");
  });

  it("tautan ke situs pemerintah dan alamat situs di Rujukan menahan terbit", () => {
    const ke = (href: string) => bersihkanDok(dok({ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }] }));
    expect(kurang({ dok: ke("https://jdih.batam.go.id/x") })).toEqual(["tautan"]);
    expect(kurang({ dok: ke("https://contoh.test/go.id") })).toEqual([]);
    expect(kurang({ rujukan: ["Lihat www.contoh.test"] })).toEqual(["rujukan"]);
  });

  it("Opini ditulis atas nama orang, dan boleh tanpa rujukan", () => {
    expect(kurang({ rubrik: "Opini" })).toEqual(["penulis"]);
    expect(kurang({ rubrik: "Opini", penulis: "Penulis Uji", rujukan: [] })).toEqual([]);
    expect(kurang({ rubrik: "Opini", penulis: "Penulis Uji", rujukan: ["Lihat www.contoh.test"] })).toEqual(["rujukan"]);
  });

  it("infografik yang belum terbit menahan terbit", () => {
    const isi = (slug: string) => bersihkanDok(dok(p("A"), { type: "infografik", attrs: { slug } }));
    expect(kurang({ dok: isi("ada") })).toEqual([]);
    expect(kurang({ dok: isi("tidak-ada") })).toEqual(["infografik"]);
    expect(() => terbitSekarang(draf({ dok: isi("tidak-ada") }))).toThrow(GalatAlur);
  });

  it("ditegakkan juga di server, bukan hanya di layar", () => {
    expect(() => terbitSekarang(draf({ ringkasan: "" }))).toThrow(GalatAlur);
  });
});

describe("status dan jadwal", () => {
  const publik = (b: BarisJurnal, kini: Date) => tulisanTayang([b], kini);

  it("draf, siap tinjau, dan ditarik tidak terbaca publik", () => {
    const b = draf();
    expect(publik(b, geser(9999))).toEqual([]);
    const tinjau = ubahStatus(b, "tinjau", KINI);
    expect(publik(tinjau, geser(9999))).toEqual([]);
    const terbit = terbitSekarang(tinjau);
    expect(publik(terbit, KINI)).toHaveLength(1);
    expect(publik(ubahStatus(terbit, "ditarik", KINI), geser(9999))).toEqual([]);
  });

  it("terjadwal baru terbaca pada jamnya, tanpa tindakan apa pun", () => {
    const b = terbitkan(draf(), { waktu: gabungWib("2026-12-29", "11:30"), tandaiDiperbarui: false, infografikTerbit: [] }, KINI);
    expect(b.status).toBe("terjadwal");
    expect(publik(b, geser(89))).toEqual([]);
    expect(publik(b, geser(90))).toMatchObject([{ slug: "tulisan-uji", tanggal: "2026-12-29", waktu: "2026-12-29T11:30:00+07:00" }]);
    expect(segarkan(b, geser(89)).status).toBe("terjadwal");
    expect(segarkan(b, geser(90))).toMatchObject({ status: "terbit", pernah_terbit: true });
  });

  it("jadwal yang dibatalkan tidak jadi tampil", () => {
    const b = terbitkan(draf(), { waktu: gabungWib("2026-12-30", "08:00"), tandaiDiperbarui: false, infografikTerbit: [] }, KINI);
    expect(publik(ubahStatus(b, "tinjau", KINI), geser(99999))).toEqual([]);
  });

  it("tanggal terbit mengikuti WIB, juga saat UTC masih hari sebelumnya", () => {
    const subuh = new Date("2026-12-31T18:30:00Z");
    expect(kapanWib(subuh)).toBe("2027-01-01T01:30:00+07:00");
    expect(tulisanTayang([terbitSekarang(draf(), subuh)], subuh)[0].tanggal).toBe("2027-01-01");
    expect(teksWaktu("2027-01-01T01:30:00+07:00")).toBe("1 Januari 2027 pukul 01.30 WIB");
  });

  it("perubahan sesudah terbit baru terbaca setelah diterbitkan lagi, dan tanggal terbitnya tetap", () => {
    const terbit = terbitSekarang(draf());
    const ubah = simpanIsi(terbit, { ...LENGKAP, judul: "Judul Baru" }, geser(60));
    expect(keadaan(ubah, geser(60)).ada_perubahan).toBe(true);
    expect(publik(ubah, geser(60))[0].judul).toBe("Tulisan Uji");
    const lagi = terbitkan(ubah, { waktu: null, tandaiDiperbarui: true, infografikTerbit: [] }, geser(60 * 24));
    expect(publik(lagi, geser(60 * 24))[0]).toMatchObject({ judul: "Judul Baru", tanggal: "2026-12-29", diperbarui: "2026-12-30" });
    expect(keadaan(lagi, geser(60 * 24)).ada_perubahan).toBe(false);
  });

  it("alamat tidak berubah lagi setelah pernah terbit", () => {
    const terbit = terbitSekarang(draf());
    expect(simpanIsi(terbit, { ...LENGKAP, slug: "alamat-lain" }, KINI).kerja.slug).toBe("tulisan-uji");
    const ditarik = ubahStatus(terbit, "ditarik", KINI);
    expect(simpanIsi(ditarik, { ...LENGKAP, slug: "alamat-lain" }, KINI).kerja.slug).toBe("tulisan-uji");
    expect(simpanIsi(draf(), { ...LENGKAP, slug: "alamat-lain" }, KINI).kerja.slug).toBe("alamat-lain");
  });

  it("perpindahan status yang tidak dikenal ditolak", () => {
    expect(() => ubahStatus(draf(), "terbit", KINI)).toThrow(GalatAlur);
    expect(() => ubahStatus(terbitSekarang(draf()), "draf", KINI)).toThrow(GalatAlur);
    expect(() => terbitkan(terbitSekarang(draf()), { waktu: gabungWib("2027-01-01", "08:00"), tandaiDiperbarui: false, infografikTerbit: [] }, KINI)).toThrow(GalatAlur);
  });

  it("tulisan tanpa salinan tayang tidak pernah terbaca, apa pun statusnya", () => {
    expect(sudahTayang({ status: "terbit", terbit_pada: "2020-01-01T00:00:00+07:00", tayang: null }, KINI)).toBe(false);
    expect(sudahTayang({ status: "terbit", terbit_pada: null, tayang: LENGKAP }, KINI)).toBe(false);
  });
});

describe("riwayat versi", () => {
  const versi = (v: VersiJurnal | undefined, b: BarisJurnal, menit: number, jenis: VersiJurnal["jenis"] = "otomatis") => versiBerikut(v, b, jenis, geser(menit));
  const isi = (teks: string) => draf({ dok: bersihkanDok(dok(p(teks))) });

  it("simpanan otomatis yang berdekatan digabung, yang berjauhan menjadi versi baru", () => {
    const a = versi(undefined, isi("satu"), 0)!;
    const b = versi(a, isi("satu dua"), 5)!;
    expect(b.id).toBe(a.id);
    expect(b.isi.dok).toEqual(isi("satu dua").kerja.dok);
    expect(versi(b, isi("satu dua tiga"), 11)!.id).not.toBe(a.id);
    expect(versi(b, isi("satu dua"), 30)).toBeNull();
  });

  it("teks panjang yang mendadak terhapus tetap punya versinya", () => {
    const a = versi(undefined, isi("a".repeat(1000)), 0)!;
    expect(versi(a, isi("a"), 1)!.id).not.toBe(a.id);
  });

  it("terbit selalu mencatat versi sendiri dan tidak tertimpa simpanan berikutnya", () => {
    const a = versi(undefined, isi("satu"), 0)!;
    const t = versi(a, isi("satu"), 1, "terbit")!;
    expect(t.id).not.toBe(a.id);
    expect(versi(t, isi("dua"), 2)!.id).not.toBe(t.id);
  });
});

describe("penyimpanan contoh", () => {
  it("menolak simpanan yang berdasar revisi lama", async () => {
    const s = storeContoh(memoriKosong());
    const b = draf();
    await s.simpanJurnal(b, null, null);
    const dua = simpanIsi(b, { ...LENGKAP, judul: "Dua" }, KINI);
    await s.simpanJurnal(dua, 1, null);
    await expect(s.simpanJurnal(simpanIsi(b, { ...LENGKAP, judul: "Tiga" }, KINI), 1, null)).rejects.toMatchObject({ revisi: 2 });
    await expect(s.simpanJurnal(b, null, null)).rejects.toBeInstanceOf(GalatRevisi);
    expect((await s.satuJurnal(b.id))?.kerja.judul).toBe("Dua");
  });

  it("alamat yang tayang tidak boleh ganda, draf boleh", async () => {
    const s = storeContoh(memoriKosong());
    const satu = terbitSekarang(draf());
    await s.simpanJurnal(satu, null, null);
    const dua = draf();
    await s.simpanJurnal(dua, null, null);
    await expect(s.simpanJurnal(terbitSekarang(dua), 1, null)).rejects.toBeInstanceOf(GalatSlugGanda);
  });

  it("versi terbaru lebih dulu, dan ikut terhapus bersama tulisannya", async () => {
    const s = storeContoh(memoriKosong());
    const b = draf();
    const a = versiBerikut(undefined, b, "otomatis", KINI)!;
    const t = versiBerikut(a, b, "terbit", KINI)!;
    await s.simpanJurnal(b, null, a);
    await s.simpanJurnal({ ...b, revisi: 2 }, 1, t);
    expect((await s.versiJurnal(b.id)).map((v) => v.id)).toEqual([t.id, a.id]);
    expect(await s.versiJurnal(b.id, 1)).toHaveLength(1);
    await s.hapusJurnal(b.id);
    expect(await s.versiJurnal(b.id)).toEqual([]);
    expect(await s.satuJurnal(b.id)).toBeNull();
  });

  it("berkas unggahan bisa dibaca lagi lewat alamatnya", async () => {
    const s = storeContoh(memoriKosong());
    expect(await s.unggah("jurnal/a.webp", Buffer.from("x"), "image/webp")).toBe("/api/konten/gambar/jurnal/a.webp");
    expect(await s.berkas("jurnal/a.webp")).toMatchObject({ tipe: "image/webp" });
    expect(await s.berkas("jurnal/b.webp")).toBeNull();
  });
});

describe("gabungan dengan tulisan di repo", () => {
  const t = tulisanDariIsi(LENGKAP, "2026-12-29T08:00:00+07:00", null);

  it("tulisan dashboard menang bila alamatnya sama, urut terbaru", () => {
    const hasil = gabungTulisan(TULISAN, [t, { ...t, slug: TULISAN[0].slug, judul: "Versi Baru" }]);
    expect(hasil.filter((x) => x.slug === TULISAN[0].slug).map((x) => x.judul)).toEqual(["Versi Baru"]);
    const pagi = { ...t, slug: "pagi" };
    const siang = { ...t, slug: "siang", waktu: "2026-12-29T13:00:00+07:00" };
    const urut = gabungTulisan(TULISAN, [pagi, siang]).map((x) => x.slug).filter((x) => x === "siang" || x === "pagi");
    expect(urut).toEqual(["siang", "pagi"]);
  });

  it("gambar, keterangan, dan teks alternatif terbawa ke halaman", () => {
    expect(t).toMatchObject({ gambar: SRC, altGambar: "Kapal di dermaga", ketGambar: "Dermaga uji. Foto: Redaksi", ukuranGambar: { w: 1600, h: 1000 }, isi: ["Paragraf pertama."] });
  });

  it("RSS memakai jam terbit yang sebenarnya", () => {
    const umpan = umpanRss({
      judul: "Uji",
      deskripsi: "Uji",
      situs: "https://contoh.test",
      alamatUmpan: "/rss.xml",
      item: [{ judul: t.judul, ringkasan: t.ringkasan, tanggal: t.tanggal, waktu: t.waktu, alamat: `/jurnal/${t.slug}` }],
    });
    expect(umpan).toContain("<pubDate>Tue, 29 Dec 2026 01:00:00 GMT</pubDate>");
  });
});
