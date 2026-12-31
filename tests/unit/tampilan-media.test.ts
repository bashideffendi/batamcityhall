import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENTRI_FERI } from "@/features/jalan/feri-data";
import { garisWaktu, teksMenitLagi } from "@/features/jalan/feri-terakhir";
import { PAKAI_CONTOH, TULISAN_CONTOH } from "@/features/jurnal/contoh";
import { bacaJuga, TULISAN } from "@/features/jurnal/data";
import { semuaTulisan } from "@/features/konten/baca";
import type { ForecastSlot } from "@/features/langit-laut/lib/api-types";
import { CAMS, kameraDekat, MAPPED_CAMS, UNMAPPED_CAMS } from "@/features/langit-laut/lib/cctv";
import { ikonCuaca, kondisiKini, malamWib, slotKini } from "@/features/langit-laut/lib/ikon-cuaca";
import { bahayaDisebut, lamaTeks } from "@/features/langit-laut/lib/peringatan-cuaca";
import { BAGIAN } from "@/lib/site";

/** Jam dinding WIB menjadi Date. 5 Nov 2026 adalah hari Kamis. */
const wib = (jam: string, tgl = "2026-11-05") => new Date(`${tgl}T${jam}:00+07:00`);

describe("diagram jadwal feri", () => {
  const panel = garisWaktu(ENTRI_FERI, wib("12:00"), "dari_batam");
  const baris = (id: string) => panel.find((p) => p.id === id)!.baris;

  it("satu panel per tujuan, dan setiap panel hanya satu zona waktu", () => {
    expect(panel.map((p) => p.id)).toEqual(["singapura", "malaysia", "pulau"]);
    for (const p of panel) expect(p.kini).toBe(12 * 60);
    const pulang = garisWaktu(ENTRI_FERI, wib("12:00"), "ke_batam").find((p) => p.id === "singapura")!;
    expect(pulang.zona).toBe("Asia/Singapore");
    expect(pulang.kini).toBe(13 * 60);
  });

  it("tepat satu keberangkatan berikutnya, yaitu yang pertama sesudah jam sekarang", () => {
    for (const b of panel.flatMap((p) => p.baris)) {
      const tanda = b.titik.filter((t) => t.berikut);
      expect(tanda.length, b.ruteId).toBe(b.berikut ? 1 : 0);
      if (!b.berikut) continue;
      expect(tanda[0].menit).toBeGreaterThanOrEqual(12 * 60);
      expect(b.titik.filter((t) => !t.lewat && t.menit < tanda[0].menit)).toEqual([]);
      expect(b.berikut.menitLagi).toBe(tanda[0].menit - 12 * 60);
      expect(b.terakhir).toBe(b.titik.at(-1)!.jam);
    }
  });

  it("sesudah kapal terakhir barisnya habis dan menyebut kapal pertama besok", () => {
    const malam = garisWaktu(ENTRI_FERI, wib("23:30"), "dari_batam").find((p) => p.id === "singapura")!.baris;
    const b = malam.find((x) => x.ruteId === "btc-hfc")!;
    expect(b.status).toBe("habis");
    expect(b.berikut).toBeNull();
    expect(b.besok).toMatch(/^\d{2}[.:]\d{2}$/);
  });

  it("rute akhir pekan tidak berlayar pada hari Kamis dan berada di urutan akhir", () => {
    const s = baris("singapura");
    expect(s.at(-1)!.ruteId).toBe("wfc-hfc");
    expect(s.at(-1)!.status).toBe("tidak_hari_ini");
  });

  it("layanan tanpa jam tetap digambar sebagai pita jam buka", () => {
    expect(baris("pulau").some((b) => b.operasi?.buka_kini)).toBe(true);
  });

  it("lama tunggu ditulis dengan jam dan menit", () => {
    expect([0, 1, 45, 60, 125].map(teksMenitLagi)).toEqual([
      "berangkat sekarang",
      "1 menit lagi",
      "45 menit lagi",
      "1 jam lagi",
      "2 jam 5 menit lagi",
    ]);
  });
});

describe("gambar cuaca", () => {
  const slot = (utc: string, desc: string) => ({ utc, desc, t: 28, hu: 80 }) as unknown as ForecastSlot;

  it("setiap keadaan mendapat ikon yang berkasnya ada", () => {
    const uraian = ["Cerah", "Cerah Berawan", "Berawan", "Berawan Tebal", "Udara Kabur", "Asap", "Kabut", "Petir", "Hujan Ringan", "Hujan Sedang", "Hujan Lebat", "Hujan Petir", "Angin Kencang", "Belum Dikenal"];
    for (const u of uraian)
      for (const malam of [false, true]) {
        const nama = ikonCuaca(u, malam);
        expect(existsSync(join("public/grafis/komik", `${nama}.webp`)), `${u}: ${nama}`).toBe(true);
        expect(existsSync(join("public/grafis/komik/kecil", `${nama}.webp`)), `${u}: ${nama}`).toBe(true);
      }
    expect(ikonCuaca("Cerah", true)).toBe("cerah-malam");
    expect(ikonCuaca("Hujan Petir")).toBe("hujan-petir");
    expect(ikonCuaca("Hujan Sangat Lebat")).toBe("hujan-lebat");
  });

  it("malam mulai pukul 18.00 dan berakhir pukul 06.00 WIB", () => {
    expect(["05:59", "06:00", "17:59", "18:00"].map((j) => malamWib(wib(j).getTime()))).toEqual([true, false, false, true]);
  });

  it("hujan selalu menurut radar, dan tanpa radar tidak ada tebakan", () => {
    const now = wib("12:00").getTime();
    const hujan = slot("2026-11-05T05:00:00Z", "Hujan Lebat");
    expect(kondisiKini(undefined, hujan, now)).toBeNull();
    expect(kondisiKini("ringan", slot("2026-11-05T05:00:00Z", "Cerah"), now)?.label).toBe("Hujan ringan");
    expect(kondisiKini(null, hujan, now)?.label).toBe("Tidak hujan");
    expect(kondisiKini(null, slot("2026-11-05T05:00:00Z", "Cerah Berawan"), now)?.ikon).toBe("cerah-berawan");
  });

  it("slot prakiraan dipilih yang terdekat, dan yang terlalu jauh diabaikan", () => {
    const now = wib("12:00").getTime();
    const a = slot("2026-11-05T03:00:00Z", "Berawan");
    const b = slot("2026-11-05T06:00:00Z", "Cerah");
    expect(slotKini([a, b], now)).toBe(b);
    expect(slotKini([slot("2026-11-05T12:00:00Z", "Cerah")], now)).toBeNull();
    expect(slotKini(undefined, now)).toBeNull();
  });
});

describe("poster peringatan", () => {
  it("sisa waktu ditulis singkat dan tidak pernah nol", () => {
    expect([0, 60_000, 59 * 60_000, 3_600_000, 71 * 60_000].map(lamaTeks)).toEqual([
      "1 menit",
      "1 menit",
      "59 menit",
      "1 jam",
      "1 jam 11 menit",
    ]);
  });

  it("hanya bahaya yang disebut di teks yang digambar", () => {
    const p = (deskripsi: string) => ({ kejadian: "", judul: "", deskripsi });
    expect(bahayaDisebut(p("Hujan sedang hingga lebat yang dapat disertai kilat dan angin kencang")).map((b) => b.ikon)).toEqual([
      "hujan-lebat",
      "petir",
      "angin",
    ]);
    expect(bahayaDisebut(p("Hujan ringan"))).toEqual([]);
  });
});

describe("kamera terdekat", () => {
  it("tiga kamera lain yang hidup, dan kosong bila titiknya belum tercatat", () => {
    const [cam] = MAPPED_CAMS;
    const dekat = kameraDekat(cam, new Map());
    expect(dekat).toHaveLength(3);
    expect(dekat.map((c) => c.slug)).not.toContain(cam.slug);
    const mati = new Map([[dekat[0].slug, true]]);
    expect(kameraDekat(cam, mati).map((c) => c.slug)).not.toContain(dekat[0].slug);
    if (UNMAPPED_CAMS[0]) expect(kameraDekat(UNMAPPED_CAMS[0], new Map())).toEqual([]);
    expect(CAMS.length).toBe(MAPPED_CAMS.length + UNMAPPED_CAMS.length);
  });
});

describe("tulisan contoh", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("tidak tampil di situs kecuali dinyalakan dengan TULISAN_CONTOH=1", async () => {
    expect(PAKAI_CONTOH).toBe(false);
    expect((await semuaTulisan()).some((t) => t.contoh)).toBe(false);
  });

  it("bila dinyalakan, bertanda Contoh juga di menu dan Baca Juga, dan tetap tidak masuk sitemap dan RSS", async () => {
    vi.stubEnv("TULISAN_CONTOH", "1");
    vi.resetModules();
    const { GET: menu } = await import("@/app/api/menu/route");
    const { semuaTulisan, tulisanTerbit } = await import("@/features/konten/baca");
    expect((await tulisanTerbit()).some((t) => t.contoh || t.slug.startsWith("contoh-"))).toBe(false);
    const isi = Object.values((await (await menu()).json()) as Record<string, { href: string; contoh?: true }[]>).flat();
    const contoh = isi.filter((k) => k.href.startsWith("/jurnal/contoh-"));
    expect(contoh.length).toBeGreaterThan(0);
    for (const k of contoh) expect(k.contoh, k.href).toBe(true);
    for (const b of bacaJuga(TULISAN[0], await semuaTulisan(), [])) {
      if (b.href.startsWith("/jurnal/contoh-")) expect(b.jenis).toMatch(/^Contoh · /);
    }
  });

  it("tidak pernah berada di data tulisan asli", () => {
    const asli = new Set(TULISAN.map((t) => t.slug));
    for (const t of TULISAN_CONTOH) {
      expect(asli.has(t.slug), t.slug).toBe(false);
      expect(t.slug).toMatch(/^contoh-/);
      expect(t.penulis).toBe("Penulis Contoh");
    }
  });

  it("gambarnya ada, termasuk versi kecilnya", () => {
    for (const t of TULISAN_CONTOH) {
      const nama = t.gambar!.split("/").at(-1)!;
      expect(existsSync(join("public", t.gambar!)), t.gambar).toBe(true);
      expect(existsSync(join("public/grafis/sampul-komik/kecil", nama)), nama).toBe(true);
    }
  });
});

describe("ikon bagian", () => {
  it("setiap ikon di menu, kisi, dan beranda punya berkas besar dan kecil", () => {
    const sumber = ["app/page.tsx", "app/cerita/page.tsx", "app/jalan/page.tsx", "app/info/page.tsx", "app/things-to-do/page.tsx", "app/tukang/page.tsx"];
    const nama = new Set(BAGIAN.map((b) => b.ikon));
    for (const s of sumber) for (const m of readFileSync(s, "utf8").matchAll(/ikon: "([a-z-]+)"/g)) nama.add(m[1]);
    expect(nama.size).toBeGreaterThan(15);
    for (const n of nama) {
      expect(existsSync(`public/grafis/komik/${n}.webp`), n).toBe(true);
      expect(existsSync(`public/grafis/komik/kecil/${n}.webp`), n).toBe(true);
    }
  });
});
