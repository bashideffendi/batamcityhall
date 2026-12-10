import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { formatKoordinat, tautanStreetView } from "@/components/site/lapisanTempat";
import data from "@/data/peta/tempat-pilihan.json";
import masukan from "@/tools/peta/tempat-pilihan.masukan.json";
import ikon from "@/tools/grafis/ikon.json";
import { PETA_SAMPUL } from "@/lib/peta-sampul";

// Tempat untuk Dilihat: data dibuat tools/peta/tempat_pilihan.py dari OSM lewat kamera peta. Tes ini menjaga supaya
// data cocok dengan versi peta yang tayang dan tidak ada posisi yang diketik tangan di masukan.

const ROOT = join(__dirname, "..", "..");
const [W, H] = data.ukuran_gambar;

describe("data Tempat untuk Dilihat", () => {
  it("dibuat untuk versi peta yang tayang, dengan paritas kamera terhadap poi_wisata.json", () => {
    expect(PETA_SAMPUL.dzi).toContain(`/${data.versi_peta}/barelang.dzi`);
    expect(data.paritas_px).not.toBeNull();
    expect(data.paritas_px).toBeLessThanOrEqual(0.75);
  });

  it("isinya sama dengan masukan, urutannya juga", () => {
    expect(data.tempat.map((t) => t.id)).toEqual(masukan.tempat.map((t) => t.id));
    for (const m of masukan.tempat) {
      const t = data.tempat.find((x) => x.id === m.id)!;
      expect([t.nama, t.ringkasan, t.sumber, t.osm, t.jenis]).toEqual([m.nama, m.ringkasan, m.sumber, m.osm, m.jenis]);
    }
  });

  it("masukan tidak berisi koordinat atau piksel", () => {
    for (const m of masukan.tempat) {
      for (const k of ["lat", "lng", "px", "kotak", "bentuk", "x", "y"]) expect(m).not.toHaveProperty(k);
    }
  });

  it("tiap tempat punya rujukan objek OSM, titik di dalam gambar dan kotaknya, serta gambar kecil", () => {
    for (const t of data.tempat) {
      expect(t.osm).toMatch(/^(node|way|area_way|area_rel|relation)\/\d+$/);
      const [x, y] = t.px;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(W);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(H);
      const [x0, y0, x1, y1] = t.kotak;
      expect(x0 <= x && x <= x1 && y0 <= y && y <= y1).toBe(true);
      for (const [bx, by] of t.bentuk) expect(x0 <= bx && bx <= x1 && y0 <= by && by <= y1).toBe(true);
      // Barelang di sekitar 0,7—1,3 LU dan 103,8—104,3 BT.
      expect(t.lat).toBeGreaterThan(0.7);
      expect(t.lat).toBeLessThan(1.3);
      expect(t.lng).toBeGreaterThan(103.8);
      expect(t.lng).toBeLessThan(104.3);
      expect(existsSync(join(ROOT, "public", t.gambar))).toBe(true);
    }
  });

  it("warna dari kelompok penanda PEDOMAN 5.4, ringkasan pendek, sumber teks biasa", () => {
    const kelompok = ikon.kelompok_peta as Record<string, { warna: string }>;
    for (const t of data.tempat) {
      expect(t.warna).toBe(kelompok[t.kelompok].warna);
      expect(t.ringkasan.length).toBeGreaterThan(40);
      expect(t.ringkasan.length).toBeLessThanOrEqual(300);
      expect(t.sumber).not.toMatch(/https?:|www\./);
    }
  });

  it("ukuran gambar sama dengan DZI peta yang tayang", () => {
    // Bingkai sampul di lib/peta-sampul.ts juga dalam piksel gambar yang sama.
    const lib = readFileSync(join(ROOT, "lib", "peta-sampul.ts"), "utf8");
    const bingkai = lib.match(/bingkai: "(\d+),(\d+),(\d+),(\d+)"/)!.slice(1).map(Number);
    expect(bingkai[2]).toBeLessThanOrEqual(W);
    expect(bingkai[3]).toBeLessThanOrEqual(H);
  });
});

describe("tautan dan format panel", () => {
  it("Street View memakai URL Google Maps resmi tanpa kunci API", () => {
    const u = new URL(tautanStreetView(1.126452, 104.053489));
    expect(u.origin + u.pathname).toBe("https://www.google.com/maps/@");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      api: "1",
      map_action: "pano",
      viewpoint: "1.126452,104.053489",
    });
  });

  it("koordinat dengan koma desimal", () => {
    expect(formatKoordinat(1.126452, 104.053489)).toBe("1,12645° LU, 104,05349° BT");
  });
});
