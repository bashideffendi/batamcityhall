import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { hujanBatam } from "@/features/hari-ini/PetaHariIni";
import type { EchoSummary } from "@/features/langit-laut/lib/api-types";
import { batamStats } from "@/features/langit-laut/lib/echo";
import { gumpalanHujan, GUMPALAN_MIN_KM2 } from "@/features/langit-laut/lib/gumpalan";
import { rainyKec, type KecEcho } from "@/features/langit-laut/lib/kecamatan";
import { KEC_MASK, KEC_MASK_SIZE } from "@/features/langit-laut/lib/kecamatan-mask";
import { jumlahHujan, kalimatHujan, kecTable, labelHujan, rainyMap, tempatHujan } from "@/features/langit-laut/lib/status";

// Rumusan hujan pemilik, 31 Des 2026: gumpalan di bawah 10 km² bukan hujan, kecamatan yang kena sebagian ditulis
// "di sebagian", dan baru diwarnai bila setengah daratannya atau lebih kena.

const { w: W, h: H } = KEC_MASK_SIZE;
const CYAN = [0, 239, 231, 255];
/** Citra radar buatan: piksel berpantulan di indeks yang diberikan. */
const citra = (indeks: Iterable<number>, warna = CYAN) => {
  const p = new PNG({ width: W, height: H });
  for (const i of indeks) p.data.set(warna, i * 4);
  return PNG.sync.write(p);
};
const kecamatan = (nama: string) => {
  const m = KEC_MASK.find((k) => k.name === nama && k.kab === "Batam");
  if (!m) throw new Error(nama);
  return m;
};
/** Piksel yang sepenuhnya di daratan kecamatan. */
const penuh = (nama: string) => {
  const m = kecamatan(nama);
  return [...m.idx].filter((_, n) => m.w[n] === KEC_MASK_SIZE.sub2);
};
const hasil = (png: Buffer, nama: string) => batamStats(png).kec.find((k) => k.name === nama && k.kab === "Batam") as KecEcho;

describe("gumpalan radar", () => {
  const bidang = (peta: string[]) => ({
    w: peta[0].length,
    h: peta.length,
    ada: Uint8Array.from(peta.join(""), (c) => (c === "#" ? 1 : 0)),
  });
  it("piksel yang bersentuhan di sudut tetap satu gumpalan", () => {
    const { ada, w, h } = bidang(["#...", ".#..", "..#.", "...#"]);
    expect([...gumpalanHujan(ada, w, h, 4)]).toEqual([...ada]);
    expect(gumpalanHujan(ada, w, h, 5).some(Boolean)).toBe(false);
  });
  it("tepi kiri dan kanan citra tidak dianggap bersambung", () => {
    const { ada, w, h } = bidang(["...#", "#...", "...."]);
    expect(gumpalanHujan(ada, w, h, 2).some(Boolean)).toBe(false);
  });
  it("gumpalan kecil dibuang tanpa menyentuh gumpalan besar di citra yang sama", () => {
    const { ada, w, h } = bidang(["#####..#", "#####...", ".......#"]);
    const g = gumpalanHujan(ada, w, h);
    expect(g.reduce((a, b) => a + b, 0)).toBe(GUMPALAN_MIN_KM2);
    expect([g[7], g[23]]).toEqual([0, 0]);
  });
});

describe("hujan per kecamatan", () => {
  it("bintik lepas sebanyak apa pun tidak disebut hujan", () => {
    // Tiap tiga piksel ke dua arah: tidak ada yang bersentuhan, tetapi jumlahnya jauh di atas 2 km².
    const bintik = penuh("Bulang").filter((i) => (i % W) % 3 === 0 && Math.floor(i / W) % 3 === 0);
    expect(bintik.length).toBeGreaterThan(5);
    const e = batamStats(citra(bintik));
    expect(e.near).toBe(false);
    expect(e.region.near).toBe(false);
    expect(hasil(citra(bintik), "Bulang").rain).toBe(0);
  });

  it("gumpalan yang sebagian besar di laut tetap dihitung di daratan yang kena", () => {
    // Persegi 6 x 6 di sekitar satu piksel pantai Sekupang.
    const m = kecamatan("Sekupang");
    const pantai = m.idx[[...m.w].findIndex((v) => v > 0 && v < KEC_MASK_SIZE.sub2)];
    const isi = Array.from({ length: 36 }, (_, k) => pantai + ((k % 6) - 3) + (Math.floor(k / 6) - 3) * W);
    const kena = hasil(citra(isi), "Sekupang");
    expect(kena.rain).toBeGreaterThan(0);
    expect(kena.rain).toBeLessThan(36);
  });

  it("menyeluruh bila setengah daratannya kena, sebagian bila kurang", () => {
    const semua = [...kecamatan("Batu Aji").idx];
    expect(rainyKec(batamStats(citra(semua)).kec).find((k) => k.name === "Batu Aji")?.sebagian).toBe(false);
    const dasar: KecEcho = { code: "x", name: "X", kab: "Batam", land: 40, rain: 20, ringan: 20, sedang: 0, lebat: 0 };
    expect(rainyKec([dasar])[0].sebagian).toBe(false);
    expect(rainyKec([{ ...dasar, rain: 19.9, ringan: 19.9 }])[0].sebagian).toBe(true);
  });
});

describe("kalimat hujan sebagian (PEDOMAN 3.11)", () => {
  const k = (name: string, bagian: number, kelas: "ringan" | "sedang" | "lebat" = "ringan", kab = "Batam"): KecEcho => {
    const land = 60;
    const rain = land * bagian;
    return { code: `${kab}-${name}`, name, kab, land, rain, ringan: 0, sedang: 0, lebat: 0, [kelas]: rain };
  };
  const echo = (kec: KecEcho[]): EchoSummary => ({
    near: kec.some((x) => x.kab === "Batam" && x.rain >= 2),
    coverage: 0,
    level: null,
    kec: kec.filter((x) => x.kab === "Batam"),
    lastTs: null,
    lookbackMin: 60,
    region: { near: kec.some((x) => x.rain >= 2), coverage: 0, level: null, landKm2: 0, lastTs: null, kec },
  });

  it("satu sampai tiga kecamatan", () => {
    expect(kalimatHujan(echo([k("Sekupang", 0.05)]))).toBe("Hujan ringan di sebagian Kecamatan Sekupang.");
    expect(kalimatHujan(echo([k("Sekupang", 0.9)]))).toBe("Hujan ringan di Kecamatan Sekupang.");
    expect(kalimatHujan(echo([k("Sekupang", 0.2), k("Bulang", 0.3)]))).toBe("Hujan ringan di sebagian Kecamatan Bulang dan Sekupang.");
    expect(kalimatHujan(echo([k("Sekupang", 0.2), k("Bulang", 0.8, "sedang")]))).toBe(
      "Hujan sedang di Kecamatan Bulang dan sebagian Kecamatan Sekupang.",
    );
    expect(kalimatHujan(echo([k("Sekupang", 0.2), k("Bulang", 0.8), k("Galang", 0.7)]))).toBe(
      "Hujan ringan di Kecamatan Bulang dan Galang serta sebagian Kecamatan Sekupang.",
    );
  });

  it("empat kecamatan atau lebih", () => {
    const penuh4 = ["Bulang", "Galang", "Nongsa", "Sagulung"].map((n, i) => k(n, 0.9 - i / 100));
    expect(kalimatHujan(echo(penuh4))).toBe("Hujan di 4 dari 4 kecamatan, paling deras di Bulang (ringan).");
    expect(kalimatHujan(echo([...penuh4, k("Sekupang", 0.1)]))).toBe(
      "Hujan di 4 kecamatan dan sebagian Sekupang, paling deras di Bulang (ringan).",
    );
    expect(kalimatHujan(echo([...penuh4, k("Moro", 0.1, "ringan", "Karimun")]), "kepri")).toBe(
      "Hujan di 4 kecamatan dan sebagian Moro di Kepulauan Riau, paling deras di Bulang (ringan).",
    );
    const jumlah = (utuh: number, sebagian: number) =>
      jumlahHujan(Array.from({ length: utuh + sebagian }, (_, i) => ({ name: "Bulang", sebagian: i >= utuh })), 12);
    expect(jumlah(3, 4)).toBe("3 kecamatan dan sebagian 4 kecamatan lain");
    expect(jumlah(1, 4)).toBe("Bulang dan sebagian 4 kecamatan lain");
    expect(jumlah(0, 4)).toBe("sebagian wilayah 4 kecamatan");
  });

  it("label, daftar, dan peta menandai yang sebagian", () => {
    const e = echo([k("Sekupang", 0.05), k("Bulang", 0.8, "sedang"), k("Galang", 0)]);
    expect(labelHujan({ level: "ringan", sebagian: true })).toBe("hujan ringan di sebagian");
    expect(kecTable(e)[0].rows.map((r) => [r.name, r.text])).toEqual([
      ["Bulang", "Hujan sedang"],
      ["Sekupang", "Ringan di sebagian"],
      ["Galang", "Tidak hujan"],
    ]);
    expect([...rainyMap(e)]).toEqual([
      ["Batam-Bulang", { level: "sedang", sebagian: false }],
      ["Batam-Sekupang", { level: "ringan", sebagian: true }],
    ]);
    expect(tempatHujan(hujanBatam(e)?.kec ?? [])).toBe("Bulang dan sebagian Sekupang");
    expect(hujanBatam(echo([k("Galang", 0)]))).toBeNull();
  });
});
