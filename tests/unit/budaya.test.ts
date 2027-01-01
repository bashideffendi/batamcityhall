import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import acara from "@/data/budaya/acara.json";
import kamus from "@/data/budaya/kamus.json";
import komunitas from "@/data/komunitas/daftar.json";
import tradisi from "@/data/budaya/tradisi_melayu.json";
import warisan from "@/data/budaya/warisan_takbenda.json";
import { buatPencariKata, hurufDari } from "@/features/budaya/cari";
import {
  belumDiperiksaPenutur,
  CERITA_TRADISI,
  daftarKata,
  daftarTradisi,
  ISTILAH_ETNIS_LAMA,
  adaKonteksKata,
  daftarWarisan,
  KATEGORI_BUDAYA,
} from "@/features/budaya/data";
import { KELOMPOK_KATA } from "@/features/budaya/label";
import { tulisanAda } from "./gambar-ada";

const baca = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// Yang tidak boleh sampai ke warga: ikon sebagai status, dan kalimat untuk penyusun.
const IKON = /[⚠✅❌⌛]/;
const INSTRUKSI =
  /jangan dimasukkan|jangan kunci|pakai versi|rekomendasi konten|catatan_laporan|asal_data|\bseed\b|perlu dicek ke|laporan \d|\bTODO\b/i;

const idSama = (a: { id: string }[], b: { id: string }[]) =>
  expect(a.map((x) => x.id).sort()).toEqual(b.map((x) => x.id).sort());

describe("data mentah", () => {
  it("bebas emoji status", () => {
    for (const isi of [
      acara.map((a) => [a.nama, a.lokasi, a.penyelenggara, a.tabel.map((t) => [t.status, t.lokasi])]),
      tradisi,
    ]) {
      expect(JSON.stringify(isi)).not.toMatch(IKON);
    }
  });
});

describe("kamus", () => {
  const daftar = daftarKata();

  it("semua kata di file data tampil", () => {
    expect(daftar).toHaveLength(kamus.length);
    idSama(daftar, kamus);
  });

  it("urut alfabet dan setiap entri punya huruf", () => {
    const kata = daftar.map((k) => k.kata.toLowerCase());
    expect(kata).toEqual([...kata].sort((a, b) => a.localeCompare(b, "id")));
    for (const k of daftar) expect(hurufDari(k.kata)).toMatch(/^[A-Z]$/);
  });

  it("entri bertanda [P] diberi tanda bintang, termasuk yang artinya saja", () => {
    expect(daftar.filter((k) => k.belumDiperiksa)).toHaveLength(kamus.filter((k) => k.catatan.includes("[P]")).length);
    expect(belumDiperiksaPenutur("[P] kasual")).toBe(true);
    expect(belumDiperiksaPenutur("[S] istilah; arti [P]")).toBe(true);
    expect(belumDiperiksaPenutur("[S]")).toBe(false);
    expect(belumDiperiksaPenutur("[S] istilah lama")).toBe(false);
  });

  it("arti ditulis tanpa garis miring, contoh tanpa tanda seru", () => {
    for (const k of daftar) {
      expect(k.arti, k.id).not.toMatch(/\//);
      expect(k.contoh ?? "", k.id).not.toContain("!");
    }
    expect(daftar.find((k) => k.id === "k-001")?.arti).toBe("rumah liar");
  });

  it("enam kelompok terisi semua", () => {
    const dipakai = new Set(daftar.map((k) => k.kelompok));
    expect([...dipakai].sort()).toEqual(KELOMPOK_KATA.map((k) => k.slug).sort());
  });

  it("label asal: Melayu Kepri hanya bila data menulis begitu", () => {
    const label = (kata: string) => daftar.find((k) => k.kata === kata)?.labelRagam;
    expect(label("pompong")).toBe("Melayu Kepri");
    expect(label("tekong")).toBe("Melayu");
    expect(label("ruli")).toBe("Bahasa Batam");
    expect(label("kopitiam")).toBe("Bahasa Batam");
  });

  it("istilah etnis lama yang merendahkan tidak tampil tanpa konteks", () => {
    for (const k of kamus) {
      if (ISTILAH_ETNIS_LAMA.test(`${k.kata} ${k.arti} ${k.contoh}`)) expect(adaKonteksKata(k.id), k.id).toBe(true);
    }
  });

  it("pencarian menemukan kata, arti, dan salah ketik kecil", () => {
    const cari = buatPencariKata(daftar);
    expect(cari("pompong").has("k-003")).toBe(true);
    expect(cari("ayo").has("k-050")).toBe(true);
    expect(cari("pompng").has("k-003")).toBe(true);
    expect(cari("hokkien").size).toBeGreaterThan(0);
    expect(cari("xyzzy").size).toBe(0);
  });

  it("bebas ikon dan tanda mentah", () => {
    const teks = JSON.stringify(daftar);
    expect(teks).not.toMatch(IKON);
    expect(teks).not.toMatch(/\[[SP]\]/);
  });
});

describe("budaya Melayu", () => {
  const daftar = daftarTradisi();

  it("semua tradisi tampil", () => {
    expect(daftar).toHaveLength(tradisi.length);
    idSama(daftar, tradisi);
  });

  it("tiap entri berkategori, punya sumber di data, dan sumbernya tidak ikut ke halaman", () => {
    const kategori: string[] = KATEGORI_BUDAYA.map((k) => k.slug);
    for (const x of tradisi) {
      expect(kategori, x.nama).toContain(x.kategori);
      expect(x.sumber_url.length, x.nama).toBeGreaterThan(0);
      for (const u of x.sumber_url) expect(u, x.nama).toMatch(/^https:\/\//);
    }
    for (const k of kategori) expect(tradisi.some((x) => x.kategori === k), k).toBe(true);
    expect(JSON.stringify([daftar, daftarWarisan()])).not.toMatch(/https?:|\.go\.id/);
  });

  it("tiap gambar ada dalam dua ukuran dan punya keterangan", () => {
    for (const t of daftar) {
      if (!t.gambar) continue;
      expect(t.alt, t.nama).toBeTruthy();
      for (const a of ["", "-kecil"]) expect(existsSync(join(process.cwd(), "public/grafis/budaya", `${t.gambar}${a}.webp`)), t.gambar).toBe(true);
    }
  });

  it("tautan ke tulisan menunjuk tradisi dan tulisan yang ada", () => {
    for (const [id, slug] of Object.entries(CERITA_TRADISI)) {
      expect(tradisi.some((x) => x.id === id), id).toBe(true);
      tulisanAda(id, slug);
    }
  });

  it("semua entri dipasang di halaman, masing-masing sekali", () => {
    const isi = baca("app/cerita/budaya/page.tsx").split("const ISI")[1];
    for (const t of daftar) expect(isi, t.nama).toContain(`"${t.id}"`);
  });

  it("warisan takbenda urut tahun dan bersumber", () => {
    const tahun = warisan.map((w) => w.tahun);
    expect(tahun).toEqual([...tahun].sort((x, y) => x - y));
    for (const w of warisan) expect(w.sumber_url.length, w.nama).toBeGreaterThan("unesco" in w ? 1 : 0);
  });

  it("instruksi penyusun tidak ikut tampil", () => {
    const teks = JSON.stringify(daftar);
    expect(teks).not.toMatch(IKON);
    expect(teks).not.toMatch(INSTRUKSI);
  });

  it("tidak mengklaim asli Batam", () => {
    expect(JSON.stringify(daftar)).not.toMatch(/asli Batam/i);
  });
});

describe("komunitas", () => {
  it("tiap kartu punya logo di repo dan akun yang tidak berulang", () => {
    expect(new Set(komunitas.map((k) => k.id)).size).toBe(komunitas.length);
    expect(new Set(komunitas.map((k) => k.instagram)).size).toBe(komunitas.length);
    for (const k of komunitas) expect(existsSync(join(process.cwd(), "public", k.logo)), k.nama).toBe(true);
  });

  it("tidak ada nomor HP, email, WhatsApp, atau emoji", () => {
    const teks = JSON.stringify(komunitas.map((k) => [k.nama, k.kegiatan, k.instagram]));
    expect(teks).not.toMatch(/(\+62|\b08)\d{7,}/);
    expect(teks).not.toMatch(/[\w.]+@[\w-]+\.[a-z]{2,}/i);
    expect(teks).not.toMatch(/wa\.me|whatsapp/i);
    expect(teks).not.toMatch(IKON);
  });

  it("sumber_rekomendasi_warga.json tidak dipakai halaman mana pun", () => {
    for (const berkas of [
      "features/budaya/data.ts",
      "features/komunitas/data.ts",
      "app/komunitas/page.tsx",
      "app/things-to-do/page.tsx",
      "app/cerita/kamus/page.tsx",
      "app/cerita/budaya/page.tsx",
    ]) {
      expect(baca(berkas)).not.toMatch(/sumber_rekomendasi_warga/);
    }
  });
});
