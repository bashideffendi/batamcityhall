// Data lapisan rute Trans Batam untuk peta isometrik (scripts/lapisan-trans-batam.ts).
import { describe, expect, it } from "vitest";
import lapisan from "@/data/trans_batam/lapisan-rute.geojson.json";
import koreksi from "@/data/trans_batam/draf/koreksi-pemilik.json";
import urutan from "@/data/trans_batam/urutan-rute.json";
import { arahStrip, HALTE, KORIDOR, POLA } from "@/features/jalan/trans-data";

type Fitur = {
  geometry: { type: string; coordinates: number[] | number[][] };
  properties: Record<string, unknown>;
};
const fitur = (lapisan as unknown as { features: Fitur[] }).features;
const rute = fitur.filter((f) => f.properties.jenis === "rute");
const halte = fitur.filter((f) => f.properties.jenis === "halte");
const dalamBatam = ([lng, lat]: number[]) => lng > 103.55 && lng < 104.75 && lat > 0.45 && lat < 1.5;
const koridorDengan = (status: string) => [
  ...new Set(rute.filter((f) => f.properties.status === status).map((f) => f.properties.koridor)),
];

describe("lapisan rute Trans Batam", () => {
  it("setiap garis berstatus osm atau draf dan berada di Batam", () => {
    expect(rute.length).toBeGreaterThan(0);
    for (const f of rute) {
      expect(f.geometry.type).toBe("LineString");
      expect((f.geometry.coordinates as number[][]).every(dalamBatam)).toBe(true);
      if (f.properties.status === "osm") {
        expect(f.properties.osm).toMatch(/^relation\/\d+$/);
      } else {
        expect(f.properties.status).toBe("draf");
        expect(["map-matching", "jalan-terpendek"]).toContain(f.properties.sumber_geometri);
        expect(typeof f.properties.pasti).toBe("boolean");
        expect(f.properties.dari).toBeTruthy();
        expect(f.properties.ke).toBeTruthy();
      }
    }
  });

  it("titik halte OSM membawa node, titik draf menyebut asal letaknya", () => {
    const terverifikasi = new Set(
      HALTE.filter((h) => h.status_koordinat === "terverifikasi" && h.lat !== null).map((h) => h.kelompok),
    );
    for (const f of halte) {
      expect(f.geometry.type).toBe("Point");
      expect(f.properties.nama).toBeTruthy();
      expect(dalamBatam(f.geometry.coordinates as number[])).toBe(true);
      if (f.properties.status === "osm") {
        expect(f.properties.osm).toMatch(/^node\/\d+$/);
      } else {
        expect(f.properties.status).toBe("draf");
        expect(["osm", "google", "pemilik", "perkiraan"]).toContain(f.properties.sumber);
        expect(f.properties.asal).toBeTruthy();
        // Koordinat "pemilik" hanya boleh datang dari halte.json yang sudah terverifikasi atau catatan koreksi pemilik.
        if (f.properties.sumber === "pemilik")
          expect(
            terverifikasi.has(f.properties.kelompok as string) ||
              koreksi.titik.some((t) => (f.properties.nama as string).includes(t.nama)),
          ).toBe(true);
      }
    }
  });

  it("garis terverifikasi hanya K1, koridor lain bertanda draf", () => {
    expect(koridorDengan("osm")).toEqual(["K1"]);
    const draf = new Set(koridorDengan("draf"));
    for (const k of urutan.koridor) {
      expect(k.garis).toBe(k.id === "K1");
      expect(k.draf).toBe(draf.has(k.id));
      for (const a of k.arah) expect(a.garis && a.draf).toBe(false);
    }
  });

  it("tiap arah Koridor 1 satu garis utuh, tanpa cabang yang balik ke titik yang sama", () => {
    for (const pola of ["K1_pergi", "K1_balik"]) {
      const g = rute.filter((f) => f.properties.pola === pola);
      expect(g).toHaveLength(1);
      const titik = (g[0].geometry.coordinates as number[][]).map((p) => p.join());
      expect(new Set(titik).size).toBe(titik.length);
    }
  });

  it("tiap arah draf bersambung dari satu titik awal ke satu titik akhir", () => {
    const polaDraf = [...new Set(rute.filter((f) => f.properties.status === "draf").map((f) => f.properties.pola))];
    expect(polaDraf.length).toBeGreaterThan(0);
    for (const pola of polaDraf) {
      const titik = halte
        .filter((f) => f.properties.pola === pola)
        .sort((a, b) => (a.properties.urut as number) - (b.properties.urut as number));
      const potong = rute
        .filter((f) => f.properties.pola === pola)
        .sort((a, b) => (a.properties.bagian as number) - (b.properties.bagian as number));
      expect(titik.filter((f) => f.properties.ujung === "awal")).toHaveLength(1);
      expect(titik.filter((f) => f.properties.ujung === "akhir")).toHaveLength(1);
      expect(titik[0].properties.ujung).toBe("awal");
      expect(titik.at(-1)!.properties.ujung).toBe("akhir");
      expect(potong).toHaveLength(titik.length - 1);
      potong.forEach((f, i) => {
        expect(f.properties.dari).toBe(titik[i].properties.nama);
        expect(f.properties.ke).toBe(titik[i + 1].properties.nama);
      });
    }
  });

  it("Koridor 4 memakai rute Januari 2027: titiknya hanya yang diumumkan, tanpa ruas Sagulung", () => {
    const resmi = new Set(
      POLA.find((p) => p.id === "K4_ke_sekupang")!.halte.flatMap((h) => (h.jenis === "halte" ? [h.halte_id] : [])),
    );
    for (const pola of ["K4_ke_sekupang", "K4_ke_sekupang__balik"]) {
      const titik = halte.filter((f) => f.properties.pola === pola);
      for (const f of titik) expect(resmi.has(f.properties.kelompok as string), String(f.properties.nama)).toBe(true);
      const ujung = titik.filter((f) => f.properties.ujung).map((f) => f.properties.kelompok);
      expect(ujung.sort()).toEqual(["rusun-batamec", "tp-sekupang"]);
      // Pelabuhan Sagulung ada di lintang 1,027; rute baru tidak turun sampai ke sana.
      const garis = rute.filter((f) => f.properties.pola === pola);
      const lintang = garis.flatMap((f) => (f.geometry.coordinates as number[][]).map((p) => p[1]));
      expect(Math.min(...lintang)).toBeGreaterThan(1.04);
      // Letak halte di Jl. Brigjen Katamso masih perkiraan, jadi ruasnya belum pasti.
      expect(garis.some((f) => f.properties.pasti === false)).toBe(true);
    }
  });

  it("Koridor 7 masuk Botania 1 pergi dan pulang lewat Jl. Tengku Sulung, bukan Jl. Hang Tuah", () => {
    const botania = ["sma-3", "botania-1", "sdn-006-batam-kota", "taras"];
    for (const pola of ["K7_pergi", "K7_pergi__balik"]) {
      const titik = halte
        .filter((f) => f.properties.pola === pola)
        .sort((a, b) => (a.properties.urut as number) - (b.properties.urut as number))
        .map((f) => f.properties.kelompok as string);
      const urut = titik.filter((k) => botania.includes(k));
      expect(urut, pola).toEqual(pola === "K7_pergi" ? botania : [...botania].reverse());
      const garis = rute.filter((f) => f.properties.pola === pola).flatMap((f) => f.geometry.coordinates as number[][]);
      const dekat = (x: number, y: number) => Math.min(...garis.map(([a, b]) => Math.hypot(a - x, b - y))) * 111320;
      expect(dekat(104.09907, 1.125637), pola).toBeLessThan(60); // pertokoan Botania 1
      expect(dekat(104.101, 1.119), pola).toBeGreaterThan(300); // Jl. Hang Tuah di selatan bandara
    }
  });

  it("urutan halte sama dengan halaman Trans Batam", () => {
    expect(urutan.koridor.map((k) => k.id)).toEqual(KORIDOR.map((k) => k.id));
    for (const k of urutan.koridor) {
      for (const a of k.arah) {
        const pola = POLA.find((p) => p.id === a.id);
        expect(pola).toBeDefined();
        const s = arahStrip(pola!);
        expect(a.label).toBe(s.label);
        expect(a.halte.length).toBe(s.baris.length);
      }
    }
  });

  it("tidak menyediakan menit antarhalte atau posisi bus", () => {
    const teks = JSON.stringify(urutan);
    expect(teks).not.toMatch(/"menit"|"posisi_bus"|"lat"|"lng"/);
  });
});
