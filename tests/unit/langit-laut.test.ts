import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { baseStyle } from "@/features/peta/style";
import { arsiranHujan, MERAH_HUJAN, WARNA_HUJAN } from "@/features/langit-laut/lib/kecamatan";
import {
  gabungGaya,
  geserKeDalam,
  keLngLatBounds,
  kePaddingMapLibre,
  peringkat,
  pikselDunia,
  sisipSebelum,
  sudutCitra,
} from "@/features/peta/urutan-lapisan";
import { parseBulletin, warnAt } from "@/features/langit-laut/lib/perairan";
import { MAX_ZOOM, RADAR_BOUNDS, radarCitra, radarUrl, tsRadarWajar } from "@/features/langit-laut/lib/radar";
import { BMKG_HEADERS } from "@/features/langit-laut/lib/sources";

const baca = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("permintaan ke BMKG", () => {
  it("memakai identitas jujur, tanpa Referer", () => {
    expect(BMKG_HEADERS["User-Agent"]).toMatch(/^BatamCityHall\//);
    expect(BMKG_HEADERS).not.toHaveProperty("Referer");
  });

  it.each([
    "app/api/ofs-frame/route.ts",
    "app/api/perairan/route.ts",
    "app/api/gempa/route.ts",
    "app/api/peringatan-cuaca/route.ts",
  ])("%s tidak menyamar sebagai browser", (p) => {
    const kode = baca(p);
    expect(kode).not.toMatch(/Mozilla|Chrome\/\d|Referer/);
    expect(kode).toContain("BMKG_HEADERS");
  });
});

describe("peringatan dini", () => {
  const tanpaProvinsi = {
    Bali: { data: { valid_from: "2026-11-05T08:00", valid_until: "2026-11-08T08:00", warning: {} } },
  };

  it("provinsi tidak ada di warnings.json: bukan aman, statusnya tidak diketahui", () => {
    expect(parseBulletin(tanpaProvinsi)).toBeNull();
    expect(warnAt([], Date.now()).current.status).toBe("unknown");
  });

  it("menyebut tingkat kalau Perairan Kep. Batam tercantum", () => {
    const b = parseBulletin({
      "Kep. Riau": {
        data: {
          valid_from: "2026-11-05T07:00",
          valid_until: "2026-11-08T07:00",
          warning: { sedang: [], tinggi: ["Perairan Kep. Batam"], sangat_tinggi: [], ekstrem: [] },
        },
      },
    });
    expect(b?.status).toBe("ok");
    expect(b?.text).toBe("Peringatan gelombang tinggi");
  });
});

describe("citra radar", () => {
  it("bounds hasil georeferensi tidak berubah", () => {
    expect(RADAR_BOUNDS).toEqual([
      [-0.811, 101.782],
      [3.524, 106.146],
    ]);
  });

  it("sudut citra berurutan kiri atas, kanan atas, kanan bawah, kiri bawah", () => {
    expect(sudutCitra(RADAR_BOUNDS)).toEqual([
      [101.782, 3.524],
      [106.146, 3.524],
      [106.146, -0.811],
      [101.782, -0.811],
    ]);
  });

  it("browser memakai route sendiri, server memakai URL asli MSS", () => {
    expect(radarCitra("202611050015")).toBe("/api/radar-citra/202611050015?v=gumpalan");
    expect(radarUrl("202611050015")).toMatch(/^https:\/\/www\.weather\.gov\.sg\/.*202611050015.*\.png$/);
  });

  it("route citra hanya meneruskan timestamp yang mungkin terbit", () => {
    // 5 Nov 2026 00.15 SGT = 4 Nov 16.15 UTC.
    const kini = Date.UTC(2026, 10, 4, 16, 30);
    expect(tsRadarWajar("202611050015", kini)).toBe(true);
    expect(tsRadarWajar("202611050013", kini)).toBe(false); // bukan kelipatan 5 menit
    expect(tsRadarWajar("202611310015", kini)).toBe(false); // 31 November
    expect(tsRadarWajar("202611052515", kini)).toBe(false); // jam 25
    expect(tsRadarWajar("202611050100", kini)).toBe(false); // 30 menit ke depan
    expect(tsRadarWajar("202611041200", kini)).toBe(false); // lebih dari 12 jam lalu
    expect(tsRadarWajar("abc", kini)).toBe(false);
  });

  it("zoom maksimum setara z12 Leaflet situs lama", () => {
    expect(MAX_ZOOM).toBe(11);
  });
});

describe("geometri", () => {
  it("bounds lama [[s,w],[n,e]] menjadi [[w,s],[e,n]]", () => {
    expect(
      keLngLatBounds([
        [0.96, 103.84],
        [1.21, 104.2],
      ]),
    ).toEqual([
      [103.84, 0.96],
      [104.2, 1.21],
    ]);
  });

  it("padding lama menjadi padding MapLibre", () => {
    expect(kePaddingMapLibre({ paddingTopLeft: [1, 2], paddingBottomRight: [3, 4] })).toEqual({
      left: 1,
      top: 2,
      right: 3,
      bottom: 4,
    });
  });

  it("piksel dunia cocok dengan proyeksi Web Mercator", () => {
    expect(pikselDunia(0, 0, 0)).toEqual({ x: 256, y: 256 });
    expect(pikselDunia(0, 180, 1).x).toBeCloseTo(1024, 6);
    const utara = pikselDunia(1, 104, 10);
    const selatan = pikselDunia(0, 104, 10);
    expect(utara.y).toBeLessThan(selatan.y);
    expect(selatan.y - utara.y).toBeCloseTo((512 * 2 ** 10) / 360, 0);
  });

  it("geser ke dalam hanya bila keluar dari kotak", () => {
    const u = { w: 100, h: 100 };
    const pad = { left: 10, top: 10, right: 10, bottom: 10 };
    expect(geserKeDalam({ x: 50, y: 50 }, u, pad)).toEqual([0, 0]);
    expect(geserKeDalam({ x: 5, y: 95 }, u, pad)).toEqual([-5, 5]);
  });
});

describe("urutan lapisan", () => {
  const dasar = [
    { id: "earth", type: "fill" },
    { id: "water", type: "fill" },
    { id: "places_locality", type: "symbol" },
  ];

  it("bidang merah muda di bawah radar, garis di atas radar, mask di atas ombak", () => {
    // Pemilik: "radar yang harus berada di atas, kalau areanya ketutup ya sudah biarkan ketutup warna radarnya".
    expect(peringkat("ll-kec-fill")).toBeLessThan(peringkat("ll-radar"));
    expect(peringkat("ll-land")).toBeLessThan(peringkat("ll-kec-fill"));
    expect(peringkat("ll-radar")).toBeLessThan(peringkat("ll-kec-line"));
    // Garis pantai di atas radar, supaya bentuk pulau terbaca di bawah warna hujan.
    expect(peringkat("ll-radar")).toBeLessThan(peringkat("ll-pantai-alas"));
    expect(peringkat("ll-pantai")).toBeLessThan(peringkat("ll-kec-line"));
    expect(peringkat("ll-ofs-12")).toBeLessThan(peringkat("ll-land"));
    expect(peringkat("ll-land")).toBeLessThan(peringkat("ll-radar"));
  });

  it("bidang kecamatan yang hujan merah muda tipis, satu warna untuk semua kelas", () => {
    // Pemilik 16 Nov 2026: "areanya jadi merah muda", "merah pastel", "merahnya tipis aja".
    expect(MERAH_HUJAN).toBe("#E5202B");
    const a = arsiranHujan(
      new Map([
        ["21.71.04", { level: "lebat", sebagian: false }],
        ["21.71.03", { level: "ringan", sebagian: false }],
        // Hujan di sebagian kecamatan hanya ditulis di labelnya, wilayahnya tidak diwarnai (pemilik 31 Des 2026).
        ["21.71.06", { level: "ringan", sebagian: true }],
      ]),
      "light",
    );
    expect(a.saring).toEqual(["in", ["get", "code"], ["literal", ["21.71.04", "21.71.03"]]]);
    // Tipis: 0,36 dan 0,78 ditolak pemilik, dan 0,22 yang sempat tayang masih terlalu tua (17 Nov 2026: "pinknya
    // lebih soft lagi"). Batas bawahnya supaya bidangnya tetap terbedakan dari darat yang tidak hujan.
    expect(a.warna).toBe(MERAH_HUJAN);
    expect(a.kepekatan).toBeGreaterThanOrEqual(0.08);
    expect(a.kepekatan).toBeLessThanOrEqual(0.18);
    // Tema gelap: merah tua, bukan merah muda (pemilik 17 Nov 2026: "kalau di mode gelap masa pakai pink"). Merah
    // tema terang yang ditipiskan di atas darat gelap menjadi ungu kusam, jadi warnanya lain dan lebih pekat.
    const gelap = arsiranHujan(new Map([["21.71.04", { level: "ringan", sebagian: false }]]), "dark");
    expect(gelap.warna).toBe(WARNA_HUJAN.dark);
    expect(gelap.warna).not.toBe(MERAH_HUJAN);
    expect(gelap.kepekatan).toBeGreaterThanOrEqual(0.4);
    expect(gelap.kepekatan).toBeLessThanOrEqual(0.6);
    // Tidak ada yang hujan, atau hujannya hanya di sebagian: tidak ada yang diarsir.
    for (const peta of [new Map(), new Map([["21.71.06", { level: "sedang" as const, sebagian: true }]])]) {
      const kosong = arsiranHujan(peta, "dark");
      expect(kosong.saring).toEqual(["in", ["get", "code"], ["literal", []]]);
      expect(kosong.kepekatan).toBe(0);
    }
  });

  it("lapisan baru selalu di bawah label peta", () => {
    expect(sisipSebelum(dasar, "ll-radar")).toBe("places_locality");
  });

  it("lapisan disisipkan di bawah yang peringkatnya lebih tinggi", () => {
    const ada = [dasar[0], dasar[1], { id: "ll-kec-line", type: "line" }, dasar[2]];
    expect(sisipSebelum(ada, "ll-radar")).toBe("ll-kec-line");
    expect(sisipSebelum(ada, "ll-ofs-1")).toBe("ll-kec-line");
  });

  it("ikon dan nama tempat di atas label peta dasar, juga sesudah ganti peta", () => {
    expect(sisipSebelum(dasar, "ll-tempat-titik")).toBeUndefined();
    const ada = [...dasar, { id: "ll-tempat-label", type: "symbol" }];
    expect(sisipSebelum(ada, "ll-tempat-titik")).toBe("ll-tempat-label");
    expect(sisipSebelum(ada, "ll-tempat-nama")).toBe("ll-tempat-label");
    const lama = baseStyle("light", "http://x");
    const titik: LayerSpecification = { id: "ll-tempat-titik", type: "symbol", source: "ll-tempat" };
    const hasil = gabungGaya({ ...lama, layers: [...lama.layers, titik] }, baseStyle("light", "http://x", { dasar: "gabungan" }));
    expect(hasil.layers.at(-1)?.id).toBe("ll-tempat-titik");
  });

  it("peta satelit: citra paling bawah, nama jalan hanya di pilihan gabungan", () => {
    const polos = baseStyle("light", "http://x", { dasar: "satelit" });
    expect(polos.layers.map((l) => l.id)).toEqual(["satelit"]);
    const gabungan = baseStyle("dark", "http://x", { dasar: "gabungan" });
    expect(gabungan.layers[0].id).toBe("satelit");
    expect(gabungan.layers.some((l) => l.id.startsWith("roads_labels"))).toBe(true);
    expect(gabungan.layers.some((l) => l.type === "fill" || l.type === "background")).toBe(false);
  });

  it("ganti tema mempertahankan lapisan fitur", () => {
    const radar: LayerSpecification = { id: "ll-radar", type: "raster", source: "ll-radar" };
    const lama: StyleSpecification = {
      ...baseStyle("light", "http://x", { chart: false }),
      sources: {
        ...baseStyle("light", "http://x", { chart: false }).sources,
        "ll-radar": { type: "image", url: "/a.png", coordinates: sudutCitra(RADAR_BOUNDS) },
      },
    };
    lama.layers = [...lama.layers, radar];
    const baru = baseStyle("dark", "http://x", { chart: false });
    const hasil = gabungGaya(lama, baru);
    expect(hasil.sources["ll-radar"]).toBeDefined();
    const ids = hasil.layers.map((l) => l.id);
    expect(ids).toContain("ll-radar");
    expect(ids.indexOf("ll-radar")).toBeLessThan(hasil.layers.findIndex((l) => l.type === "symbol"));
    expect(gabungGaya(undefined, baru)).toBe(baru);
  });
});

describe("gaya peta tanpa ornamen chart", () => {
  const gaya = baseStyle("light", "http://x", { chart: false });

  it("tanpa selubung siluet dan graticule", () => {
    const ids = gaya.layers.map((l) => l.id);
    for (const id of ["selubung-luar-fokus", "graticule-5", "garis-1n", "garis-1n-label"])
      expect(ids).not.toContain(id);
    expect(Object.keys(gaya.sources)).toEqual(["protomaps"]);
  });

  it("label di luar fokus tidak dipucatkan", () => {
    expect(JSON.stringify(gaya.layers)).not.toContain("within");
  });
});
