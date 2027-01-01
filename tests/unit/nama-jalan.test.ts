import { validateStyleMin } from "@maplibre/maplibre-gl-style-spec";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import jalanRaw from "@/data/tokoh/jalan.json";
import penamaanRaw from "@/data/tokoh/penamaan.json";
import relasiRaw from "@/data/tokoh/relasi.json";
import tokohRaw from "@/data/tokoh/tokoh.json";
import { TEMPAT } from "@/features/direktori/data";
import {
  CATATAN_HIKAYAT,
  JALAN_PETA,
  penamaanTokoh,
  PENAMAAN,
  RELASI,
  relasiTokoh,
  statusTokoh,
  TOKOH,
  tokohPerId,
  uraiProfil,
} from "@/features/nama-jalan/data";
import { GUGUS, H, LEBAR, W } from "@/features/nama-jalan/DiagramRelasi";
import { KISAH_TOKOH, NAMA_PENDEK } from "@/features/nama-jalan/kisah";
import { gayaNamaJalan, kotakJalan, LAYER_KLIK, warnaNama } from "@/features/nama-jalan/peta-lapisan";
import { baseStyle, MAP_BOUNDS, PALET } from "@/features/peta/style";
import { gambarAda, tulisanAda } from "./gambar-ada";

// Kalimat yang ditujukan ke penyusun kartu. Tidak boleh sampai ke warga.
const CATATAN_PENYUSUN =
  /untuk sementara|sebaiknya|tampilkan sebagai|perlu catatan di UI|dipisah dari baris|tabel menggabungkan|\bp1[0-9]\b|bisa merujuk/i;
const CATATAN_KERJA = /perlu dicek|perlu konfirmasi|belum kami tulis/i;

describe("tokoh", () => {
  it("semua 46 tokoh tampil", () => {
    expect(TOKOH).toHaveLength(tokohRaw.length);
    expect(TOKOH).toHaveLength(46);
    expect(TOKOH.filter((t) => t.ringkas)).toHaveLength(17);
  });

  it("tanpa catatan penyusun", () => {
    for (const t of TOKOH) {
      const teks = [t.gelar, t.masaHidup, t.ringkasan, t.kisah, t.kaitan, t.tempatTeks, t.statusTeks, ...t.catatan];
      expect(teks.join(" "), t.id).not.toMatch(CATATAN_PENYUSUN);
      const tampil = [t.gelar, t.masaHidup, t.ringkasan, t.kisah, t.kaitan, t.tempatTeks, ...t.catatan];
      expect(tampil.join(" "), t.id).not.toMatch(CATATAN_KERJA);
    }
  });

  it("satu label per kartu, hikayat tidak disamakan dengan sejarah", () => {
    const sah = ["Tercatat", "Berbeda Versi", "Belum Terverifikasi", "Cerita Rakyat"];
    for (const t of TOKOH) expect(sah, t.id).toContain(t.status.teks);
    expect(statusTokoh("hikayat")).toMatchObject({ grup: "hikayat", teks: "Cerita Rakyat", hikayat: true });
    expect(statusTokoh("semi_historis")).toMatchObject({ teks: "Belum Terverifikasi", hikayat: true });
    expect(statusTokoh("terverifikasi")).toMatchObject({ teks: "Tercatat", hikayat: false, nada: "ok" });
    expect(statusTokoh("perlu_dicek").teks).toBe("Belum Terverifikasi");
    expect(statusTokoh(null).teks).toBe("Belum Terverifikasi");
    expect(tokohPerId.get("hang_nadim")?.catatan.join(" ")).toContain("Perlawanannya terhadap Portugis tercatat");
  });

  it("tokoh ringkas tidak diberi biografi karangan", () => {
    const k = tokohPerId.get("katamso");
    expect(k?.ringkas).toBe(true);
    expect(k?.kisah).toBeNull();
    expect(k?.gelar).toBeNull();
    expect(k?.sumber).toEqual([]);
  });

  it("Dang Anom dan Laksamana Bintan tidak diarang", () => {
    expect(tokohPerId.get("dang_anom")?.ringkasan).toMatch(/perempuan istana atau dayang/);
    expect(tokohPerId.get("dang_anom")?.statusTeks).not.toMatch(/kartu/);
    expect(tokohPerId.get("laksamana_bintan")?.ringkasan).toMatch(/jabatan panglima laut/);
    expect(tokohPerId.get("laksamana_bintan")?.catatan.join(" ")).toMatch(/bukan klaim/);
  });

  it("julukan Harimau Padri hanya di Tuanku Tambusai", () => {
    for (const t of TOKOH) {
      const teks = [t.ringkasan, t.kisah, ...t.catatan].join(" ");
      if (t.id === "tuanku_tambusai") expect(teks).toContain("Harimau Padri dari Rokan");
      else expect(teks, t.id).not.toContain("Harimau Padri");
    }
  });

  it("Nong Isa, Sultan Abdul Rachman, dan Brickworks memakai kata beda versi", () => {
    expect(tokohPerId.get("nong_isa")?.status.grup).toBe("beda_versi");
    expect(tokohPerId.get("sultan_abdul_rahman_1")?.catatan.join(" ")).toContain("I atau II, belum dipastikan");
    expect(tokohPerId.get("raja_ali_kelana")?.catatan.join(" ")).toContain("berbeda versi");
  });

  it("kisah dan nama pendek menunjuk tokoh yang ada, gambarnya lengkap dengan salinannya", () => {
    for (const id of [...Object.keys(KISAH_TOKOH), ...Object.keys(NAMA_PENDEK)]) expect(tokohPerId.has(id), id).toBe(true);
    for (const [id, k] of Object.entries(KISAH_TOKOH)) {
      gambarAda(id, k.gambar);
      tulisanAda(id, k.tulisan);
    }
  });

  it("catatan hikayat menyebut dua versi", () => {
    expect(CATATAN_HIKAYAT.join(" ")).toMatch(/Hang Kasturi.*Hang Jebat/);
  });
});

describe("profil_tokoh.md", () => {
  const md = readFileSync("data/tokoh/profil_tokoh.md", "utf8");

  it("24 judul, semuanya terpetakan", () => {
    const { judul, peta } = uraiProfil(md);
    expect(judul).toHaveLength(24);
    expect(peta.size).toBe(27);
    for (const id of peta.keys()) expect(tokohPerId.has(id), id).toBe(true);
  });

  it("isi kartu terurai, termasuk Keppres dan sumber", () => {
    const raja = tokohPerId.get("raja_haji_fisabilillah");
    expect(raja?.kisah).toContain("Keppres No. 072/TK/1997");
    expect(raja?.sumber.length).toBeGreaterThanOrEqual(3);
    expect(tokohPerId.get("engku_haji_tua")?.statusTeks).toBe("Terverifikasi sebagai tokoh (sumber ensiklopedis)");
  });

  it("satu profil gabungan dibagi ke empat sahabat Hang Tuah", () => {
    for (const id of ["hang_jebat", "hang_kasturi", "hang_lekir", "hang_lekiu"]) {
      expect(tokohPerId.get(id)?.kisah, id).toContain("sahabat Hang Tuah");
    }
  });
});

describe("penamaan", () => {
  it("semua 61 tampil dan semua tokohnya ada", () => {
    expect(PENAMAAN).toHaveLength(penamaanRaw.length);
    expect(PENAMAAN).toHaveLength(61);
    for (const p of PENAMAAN) expect(tokohPerId.has(p.tokohId), p.id).toBe(true);
  });

  it("lokasi perlu dicek bila kecamatan kosong atau bertanda", () => {
    const perId = new Map(PENAMAAN.map((p) => [p.id, p]));
    expect(perId.get("p29")?.lokasiPerluDicek).toBe(true);
    expect(perId.get("p14")?.lokasiPerluDicek).toBe(true);
    expect(perId.get("p01")?.lokasiPerluDicek).toBe(false);
  });

  it("tempat ditautkan lewat penamaan_id dan tiap tempat bertokoh tertangkap", () => {
    const bertokoh = TEMPAT.filter((p) => p.atribut.tokoh_id);
    expect(bertokoh).toHaveLength(18);
    expect(PENAMAAN.filter((p) => p.tempat)).toHaveLength(18);
    for (const p of bertokoh) {
      const baris = PENAMAAN.find((x) => x.tempat?.id === p.id);
      expect(baris?.tokohId, p.id).toBe(p.atribut.tokoh_id);
    }
  });

  it("catatan yang tampil bebas catatan kerja", () => {
    for (const p of PENAMAAN) {
      if (p.catatan) expect(p.catatan, p.id).not.toMatch(CATATAN_PENYUSUN);
    }
    expect(PENAMAAN.find((p) => p.id === "pt01")?.catatan).toBeNull();
    expect(PENAMAAN.find((p) => p.id === "p24")?.catatan).toContain("I atau II, belum dipastikan");
    expect(PENAMAAN.find((p) => p.id === "p27")?.catatan).toContain("masih asumsi");
    for (const p of PENAMAAN) {
      expect(`${p.letak} ${p.catatan ?? ""}`, p.id).not.toMatch(CATATAN_KERJA);
    }
  });

  it("sumber hanya tautan yang sah", () => {
    for (const p of PENAMAAN) if (p.sumber) expect(p.sumber, p.id).toMatch(/^https?:\/\//);
  });

  it("penamaanTokoh mengumpulkan semua nama", () => {
    expect(penamaanTokoh("engku_putri").map((p) => p.id)).toEqual(["p11", "p12", "p13", "pt02"]);
  });
});

describe("peta jalan", () => {
  const luminans = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const kontras = (a: string, b: string) => {
    const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  it("34 jalan, semuanya jenis jalan yang ada di daftar", () => {
    expect(JALAN_PETA).toHaveLength(34);
    expect(new Set(JALAN_PETA.map((j) => j.id)).size).toBe(34);
    for (const j of JALAN_PETA) {
      expect(PENAMAAN.find((p) => p.id === j.id)?.jenis, j.id).toBe("Jalan");
      expect(j.nama, j.id).not.toMatch(/^(Jl|Jalan)\b/);
      expect(j.ringkasan, j.id).not.toBe("");
      expect(tokohPerId.has(j.tokohId), j.id).toBe(true);
    }
  });

  it("tiap jalan punya warna sendiri di dua tema", () => {
    expect(new Set(JALAN_PETA.map((j) => j.terang)).size).toBe(34);
    expect(new Set(JALAN_PETA.map((j) => j.gelap)).size).toBe(34);
  });

  it("garisnya di Batam, Rempang, atau Galang, bukan jalan senama di Bintan", () => {
    const [[barat, selatan], [timur, utara]] = MAP_BOUNDS as [[number, number], [number, number]];
    for (const j of jalanRaw.jalan) {
      const [[x1, y1], [x2, y2]] = kotakJalan(j);
      expect(x1 > barat && x2 < timur && y1 > selatan && y2 < utara, j.id).toBe(true);
      expect(x2 > 104.19 && y2 > 0.98, j.id).toBe(false);
    }
  });

  it("nama jalan terbaca di dua tema", () => {
    for (const j of jalanRaw.jalan) {
      expect(kontras(warnaNama(j, "light"), PALET.light.land), `${j.id} terang`).toBeGreaterThanOrEqual(4.5);
      expect(kontras(warnaNama(j, "dark"), PALET.dark.land), `${j.id} gelap`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("nama jalan dan kawasan bawaan tidak ikut tampil", () => {
    const gaya = gayaNamaJalan(baseStyle("light", "https://contoh.test"), {
      theme: "light",
      jalan: jalanRaw.jalan,
      nama: new Map(JALAN_PETA.map((j) => [j.id, j.nama])),
      pilih: "p31",
    });
    expect(validateStyleMin(gaya).map((e) => e.message)).toEqual([]);
    const id = gaya.layers.map((l) => l.id);
    expect(id.filter((x) => /^(roads_labels|places_)/.test(x))).toEqual([]);
    expect(new Set(id).size).toBe(id.length);
    expect(id.at(-1)).toMatch(/^nj-/);
    expect(id).toContain(LAYER_KLIK);
    expect(Object.keys(gaya.sources)).toEqual(expect.arrayContaining(["nj-garis", "nj-nama"]));
  });
});

describe("relasi", () => {
  it("semua 23 relasi tampil, kedua ujungnya tokoh yang ada", () => {
    expect(RELASI).toHaveLength(relasiRaw.length);
    expect(RELASI).toHaveLength(23);
    for (const r of RELASI) {
      expect(tokohPerId.has(r.a), r.id).toBe(true);
      expect(tokohPerId.has(r.b), r.id).toBe(true);
    }
  });

  it("setiap relasi ada di tepat satu gugus diagram, dan simpulnya lengkap", () => {
    const hitung = new Map<string, number>();
    for (const g of GUGUS) {
      const simpul = new Set(g.simpul.map((s) => s.id));
      for (const t of g.tepi) {
        hitung.set(t.relasi, (hitung.get(t.relasi) ?? 0) + 1);
        const [a, b] = t.relasi.split(">");
        expect(simpul.has(a), `${g.id}: ${a}`).toBe(true);
        expect(simpul.has(b), `${g.id}: ${b}`).toBe(true);
      }
    }
    for (const r of RELASI) expect(hitung.get(r.id), r.id).toBe(1);
    expect(hitung.size).toBe(RELASI.length);
  });

  it("simpul diagram tetap di dalam kanvas", () => {
    for (const g of GUGUS) {
      for (const s of g.simpul) {
        expect(s.x - W / 2, s.id).toBeGreaterThanOrEqual(0);
        expect(s.x + W / 2, s.id).toBeLessThanOrEqual(LEBAR);
        expect(s.y + H / 2, s.id).toBeLessThanOrEqual(g.tinggi);
      }
    }
  });

  it("dua relasi yang lemah ditandai perlu dicek", () => {
    expect(RELASI.filter((r) => r.perluDicek).map((r) => r.id)).toEqual([
      "embung_fatimah>raja_ali_kelana",
      "batin_limat>embung_fatimah",
    ]);
    expect(RELASI.find((r) => r.id === "batin_limat>embung_fatimah")?.jenis).toContain("putra Embung Fatimah");
  });

  it("relasiTokoh mengambil dua arah", () => {
    expect(relasiTokoh("nong_isa").map((r) => r.a)).toEqual(["sultan_abdul_rahman_1"]);
  });
});
