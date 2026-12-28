import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gabungNomor, muatRute, titikLajur } from "@/components/site/lapisanTempat";
import data from "@/data/peta/trans-batam-rute.json";
import urutan from "@/data/trans_batam/urutan-rute.json";
import { PETA_SAMPUL } from "@/lib/peta-sampul";

// Garis rute Trans Batam di Jelajahi Peta: data dibuat tools/peta/trans_batam_rute.py dari
// data/trans_batam/lapisan-rute.geojson.json lewat kamera peta. Tes ini gagal bila sumbernya berubah tanpa skrip
// dijalankan ulang, atau bila ada titik di luar peta.

const ROOT = join(__dirname, "..", "..");
const SUMBER = join(ROOT, "data", "trans_batam", "lapisan-rute.geojson.json");
const [W, H] = data.ukuran_gambar;

type Fitur = { properties: Record<string, unknown>; geometry: { type: string } };
const mentah = readFileSync(SUMBER);
const gj = JSON.parse(mentah.toString("utf8")) as { features: Fitur[] };
const rute = gj.features.filter((f) => f.properties.jenis === "rute");
const halte = gj.features.filter((f) => f.properties.jenis === "halte");
const garis = data.garis as [string, number, number[], number[]][];
const dataHalte = data.halte as [string, number, number, string, number, number][];

describe("data garis rute Trans Batam", () => {
  it("dibuat dari lapisan-rute.geojson.json yang sekarang, untuk versi peta yang tayang", () => {
    expect(data.sumber_sha256).toBe(createHash("sha256").update(mentah).digest("hex"));
    expect(PETA_SAMPUL.dzi).toContain(`/${data.versi_peta}/barelang.dzi`);
    expect(data.paritas_px).not.toBeNull();
    expect(data.paritas_px).toBeLessThanOrEqual(0.75);
  });

  it("koridor, warna, dan status draf sama dengan urutan-rute.json", () => {
    const dipakai = new Set(rute.map((f) => f.properties.koridor));
    expect(data.koridor.map((k) => k.id)).toEqual(urutan.koridor.filter((k) => dipakai.has(k.id)).map((k) => k.id));
    for (const k of data.koridor) {
      const u = urutan.koridor.find((x) => x.id === k.id)!;
      expect(k.warna).toBe(u.warna);
      expect(k.draf).toBe(u.draf);
      expect(k.rute).toBe(u.nama);
    }
  });

  it("satu garis per potong rute; hanya garis OSM yang tidak draf, dan digambar paling akhir", () => {
    expect(garis.length + data.garis_dibuang).toBe(rute.length);
    expect(data.ruas).toHaveLength(garis.length);
    const osm = rute.filter((f) => f.properties.status === "osm").length;
    expect(garis.filter((g) => g[1] === 0).length).toBeLessThanOrEqual(osm);
    // Potong yang lebih pendek dari satu piksel peta tidak digambar (garis_dibuang).
    const belumPasti = rute.filter((f) => f.properties.status === "draf" && !f.properties.pasti).length;
    expect(garis.filter((g) => g[1] === 2).length).toBeLessThanOrEqual(belumPasti);
    expect(garis.filter((g) => g[1] === 2).length).toBeGreaterThanOrEqual(belumPasti - data.garis_dibuang);
    const pertamaOsm = garis.findIndex((g) => g[1] === 0);
    expect(garis.slice(pertamaOsm).every((g) => g[1] === 0)).toBe(true);
    garis.forEach((g, i) => {
      if (g[1] === 0) expect(data.ruas[i]).toBe("");
      else expect(data.ruas[i]).toMatch(/^.+ → .+$/);
    });
  });

  it("semua titik garis dan halte ada di dalam gambar peta dan kotaknya", () => {
    for (const [, , [x0, y0, x1, y1], t] of garis) {
      expect(t.length % 2).toBe(0);
      expect(t.length).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < t.length; i += 2) {
        expect(t[i]).toBeGreaterThanOrEqual(Math.max(0, x0));
        expect(t[i]).toBeLessThanOrEqual(Math.min(W - 1, x1));
        expect(t[i + 1]).toBeGreaterThanOrEqual(Math.max(0, y0));
        expect(t[i + 1]).toBeLessThanOrEqual(Math.min(H - 1, y1));
      }
    }
    for (const [, x, y] of dataHalte) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(W);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(H);
    }
  });

  it("halte berasal dari sumber, tiap koridor punya ujung, dan letak perkiraan tetap ditandai", () => {
    const ids = new Set(data.koridor.map((k) => k.id));
    // Satu nama salah ketik di OSM, dibetulkan di trans_batam_rute.py.
    const diOsm: Record<string, string> = { "Transferpoint Batam Centre": "Tranferpoint Batam Centre" };
    for (const [k, , , nama, , perkiraan] of dataHalte) {
      expect(nama).not.toMatch(/Tranfer/);
      expect(ids.has(k)).toBe(true);
      const asal = halte.filter((f) => f.properties.koridor === k && [nama, diOsm[nama]].includes(f.properties.nama as string));
      expect(asal.length).toBeGreaterThan(0);
      expect(perkiraan).toBe(asal.some((f) => f.properties.sumber === "perkiraan") ? 1 : 0);
    }
    for (const id of ids) expect(dataHalte.some(([k, , , , ujung]) => k === id && ujung > 0)).toBe(true);
  });
});

describe("lapisan rute di peta", () => {
  it("menjadi kelompok Trans Batam dengan satu tombol per koridor, semuanya menyala saat dibuka", async () => {
    const d = await muatRute();
    expect(Object.values(d.kategori)).toEqual(data.koridor.map((k) => `Koridor ${k.nomor}`));
    expect(new Set(Object.values(d.grup))).toEqual(new Set(["bus"]));
    expect(d.bawaanSembunyi).toEqual([]);
    expect(d.draf.map((k) => d.kategori[k])).toEqual(
      data.koridor.filter((k) => k.draf).map((k) => `Koridor ${k.nomor}`),
    );
    expect(Object.values(d.garis).flat()).toHaveLength(garis.length);
    expect(d.halte).toHaveLength(dataHalte.length);
    for (const k of Object.keys(d.kategori)) expect(d.warna[k]).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("koridor yang berbagi jalan digambar sejajar, tidak saling menutupi", async () => {
    const d = await muatRute();
    // Ruas Koridor 2 di depan Transferpoint Batam Center juga dilewati Koridor 1, 5, 6, dan 7.
    const g = d.garis["bus-k2"].find((x) => x.teks === "Mega Mall → Transferpoint Batam Center")!;
    expect(g.lajur.some((l) => l.sama.length > 1 && l.sama.includes("bus-k2"))).toBe(true);
    expect(titikLajur(g, new Set(), 4)).not.toEqual(g.titik);
    // Koridor lain dimatikan: garisnya kembali tepat di jalan.
    const lain = new Set(Object.keys(d.kategori).filter((k) => k !== "bus-k2"));
    expect(titikLajur(g, lain, 4)).toEqual(g.titik);
    // Dua koridor searah di jalan lurus berjarak tepat satu langkah.
    const buat = (k: string) => ({
      ...g,
      k,
      titik: [0, 0, 100, 0, 200, 0],
      lajur: [{ dari: 0, sama: ["a", "b"], tanda: 1 }],
    });
    const [a, b] = [titikLajur(buat("a"), new Set(), 4), titikLajur(buat("b"), new Set(), 4)];
    expect(a.map((v, i) => b[i] - v)).toEqual([0, 4, 0, 4, 0, 4]);
  });

  it("nomor koridor berurutan diringkas", () => {
    expect(gabungNomor(["Koridor 2", "Koridor 3", "Koridor 4"])).toBe("Koridor 2–4");
    expect(gabungNomor(["Koridor 2", "Koridor 5"])).toBe("Koridor 2, Koridor 5");
    expect(gabungNomor(["Koridor 2", "Koridor 4", "Koridor 5"])).toBe("Koridor 2, Koridor 4, Koridor 5");
  });
});
