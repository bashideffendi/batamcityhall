// Peta kerja (PEDOMAN 5.2): lapisan Protomaps dengan warna token --bch-map-* di data/design/design_tokens.css.
// Tanpa garis koordinat, mawar angin, atau ornamen peta laut.
import { layers, type Flavor } from "@protomaps/basemaps";
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";

export type MapTheme = "light" | "dark";

/** Kunci peta (research/00 bagian 9.2): Batam, Rempang, Galang, pulau sekitar; Singapura & Bintan siluet. */
export const MAP_BOUNDS: [[number, number], [number, number]] = [
  [103.55, 0.45],
  [104.75, 1.5],
];
/** Tampilan awal: Batam sampai Galang, tanpa memaksa seluruh bbox masuk layar. */
export const TAMPILAN_AWAL: [[number, number], [number, number]] = [
  [103.82, 0.72],
  [104.32, 1.24],
];
export const MAP_CENTER: [number, number] = [104.03, 1.05];
export const PMTILES_URL = process.env.NEXT_PUBLIC_PMTILES_URL || "/tiles/batam.pmtiles";
export const SOURCE_ID = "protomaps";

export const FONT = {
  water: "Newsreader Italic",
  island: "Plus Jakarta Sans Bold",
  place: "Plus Jakarta Sans Medium",
  poi: "Plus Jakarta Sans Medium",
} as const;

export const PALET = {
  light: {
    land: "#FFF5E0",
    landOther: "#FBF7EF",
    water: "#E4EFF7",
    shallow: "#E4EFF7",
    depthLine: "#7E9AAE",
    waterline: "#7E9AAE",
    mangrove: "#7E9AAE",
    forest: "#7E9AAE",
    roadMajor: "#FFE9BF",
    roadMinor: "#FFFFFF",
    roadCasing: "#E5DAC3",
    building: "#F3EBD8",
    buildingLine: "#E5DAC3",
    ferry: "#F15060",
    graticule: "#D8C9AC",
    line1n: "#F15060",
    labelWater: "#0067A5",
    haloWater: "#E4EFF7",
    labelLand: "#7A6A4F",
    haloLand: "#FFF5E0",
    ink: "#161616",
    muted: "#5B5B5B",
    accent: "#0078BF",
  },
  dark: {
    land: "#22201B",
    landOther: "#1B1A17",
    water: "#16222C",
    shallow: "#16222C",
    depthLine: "#4F6676",
    waterline: "#4F6676",
    mangrove: "#4F6676",
    forest: "#4F6676",
    roadMajor: "#4A3F2A",
    roadMinor: "#2E2B25",
    roadCasing: "#3A362E",
    building: "#2A2721",
    buildingLine: "#3A362E",
    ferry: "#F15060",
    graticule: "#4A4335",
    line1n: "#F15060",
    labelWater: "#6CB8EA",
    haloWater: "#16222C",
    labelLand: "#B8A989",
    haloLand: "#22201B",
    ink: "#F2F0EB",
    muted: "#B3B0A8",
    accent: "#6CB8EA",
  },
} as const;

/**
 * Khusus peta cuaca: darat terang dan laut biru lembut supaya warna radar terbaca dan pulau tetap dikenali. Jalan dan
 * bangunan diberi warna darat, jadi tidak tampak (pemilik 16 Nov 2026: garis jalan tidak ada fungsinya di peta hujan).
 */
export const PALET_CUACA = {
  light: { ...PALET.light, land: "#F1EFE9", landOther: "#F1EFE9", water: "#B5C9DB",
    waterline: "#5C6A75", roadMajor: "#F1EFE9", roadMinor: "#F1EFE9", roadCasing: "#F1EFE9",
    building: "#F1EFE9", buildingLine: "#F1EFE9", graticule: "#747D85",
    labelLand: "#242B31", labelWater: "#343D45", muted: "#424B53", haloLand: "#F1EFE9", haloWater: "#B5C9DB" },
  dark: { ...PALET.dark, land: "#3B4046", landOther: "#3B4046", water: "#17222D",
    waterline: "#929BA3", roadMajor: "#3B4046", roadMinor: "#3B4046", roadCasing: "#3B4046",
    building: "#3B4046", buildingLine: "#3B4046", graticule: "#8A949D",
    labelLand: "#F1F3F5", labelWater: "#D7DCE0", muted: "#CDD3D8", haloLand: "#3B4046", haloWater: "#17222D" },
} as const;

// Semua warna ditulis sendiri, tidak menyalin flavor bawaan, supaya tidak ada warna nyasar.
// Tanpa `pois` dan `landcover`, Protomaps tidak membuat layer yang butuh sprite dan tutupan lahan.
function flavorFor(theme: MapTheme, cuaca = false): Flavor {
  const c = (cuaca ? PALET_CUACA : PALET)[theme];
  const major = c.roadMajor;
  const minor = c.roadMinor;
  return {
    background: c.water,
    earth: c.land,
    water: c.water,
    // Tutupan lahan dibuat rata supaya penanda kategori mudah dibaca.
    park_a: c.land,
    park_b: c.land,
    hospital: c.land,
    industrial: c.land,
    school: c.land,
    wood_a: c.land,
    wood_b: c.land,
    pedestrian: c.land,
    scrub_a: c.land,
    scrub_b: c.land,
    glacier: c.land,
    sand: c.land,
    beach: c.land,
    aerodrome: c.land,
    zoo: c.land,
    military: c.land,
    runway: minor,
    pier: minor,
    buildings: c.building,
    tunnel_other_casing: minor,
    tunnel_minor_casing: c.roadCasing,
    tunnel_link_casing: c.roadCasing,
    tunnel_major_casing: major,
    tunnel_highway_casing: major,
    tunnel_other: minor,
    tunnel_minor: minor,
    tunnel_link: major,
    tunnel_major: major,
    tunnel_highway: major,
    minor_service_casing: c.roadCasing,
    minor_casing: minor,
    link_casing: major,
    major_casing_late: c.roadCasing,
    highway_casing_late: c.roadCasing,
    other: minor,
    minor_service: minor,
    minor_a: minor,
    minor_b: minor,
    link: major,
    major_casing_early: c.roadCasing,
    major,
    highway_casing_early: c.roadCasing,
    highway: major,
    railway: minor,
    boundaries: c.graticule,
    bridges_other_casing: minor,
    bridges_minor_casing: minor,
    bridges_link_casing: major,
    bridges_major_casing: major,
    bridges_highway_casing: major,
    bridges_other: minor,
    bridges_minor: minor,
    bridges_link: major,
    bridges_major: major,
    bridges_highway: major,
    roads_label_minor: c.muted,
    roads_label_minor_halo: c.haloLand,
    roads_label_major: c.muted,
    roads_label_major_halo: c.haloLand,
    ocean_label: c.labelWater,
    subplace_label: c.muted,
    subplace_label_halo: c.haloLand,
    city_label: c.labelLand,
    city_label_halo: c.haloLand,
    state_label: c.muted,
    state_label_halo: c.haloLand,
    country_label: c.muted,
    address_label: c.muted,
    address_label_halo: c.haloLand,
    regular: FONT.place,
    bold: FONT.island,
    italic: FONT.water,
  };
}

/** Garis pantai tipis (PEDOMAN 5.2). */
function garisPantai(theme: MapTheme, cuaca = false): LayerSpecification {
  return {
    id: "garis-pantai",
    type: "line",
    source: SOURCE_ID,
    "source-layer": "earth",
    paint: { "line-color": (cuaca ? PALET_CUACA : PALET)[theme].waterline, "line-width": 0.9 },
  };
}

/**
 * Area di luar fokus: Singapura-Johor di utara dan Bintan di timur tampil sebagai siluet (research/00
 * bagian 9.2). Jalan dan bangunan ditutup selubung, label dibuat pucat. Hanya efek gambar, bukan
 * batas wilayah.
 */
export const LUAR_FOKUS = {
  type: "MultiPolygon",
  coordinates: [
    [
      [
        [103.55, 1.205],
        [104.19, 1.205],
        [104.19, 1.5],
        [103.55, 1.5],
        [103.55, 1.205],
      ],
    ],
    [
      [
        [104.19, 1.5],
        [104.19, 1.02],
        [104.33, 0.98],
        [104.33, 0.45],
        [104.75, 0.45],
        [104.75, 1.5],
        [104.19, 1.5],
      ],
    ],
  ],
} as const;

const DI_LUAR_FOKUS = ["within", LUAR_FOKUS] as unknown as ExpressionSpecification;
const OPACITY_LABEL_LUAR = 0.45;

// Protomaps menggabungkan jalan satu tile menjadi satu fitur di zoom rendah, jadi jalan Batam dan
// Bintan tidak bisa dipisah dengan ekspresi `within`. Sebagai gantinya, urutan gambar dibalik: jalan
// lebih dulu, lalu selubung warna darat, lalu air dan yang berdiri di atas air.
const DI_ATAS_SELUBUNG = (id: string) =>
  id === "water" ||
  id === "water_stream" ||
  id === "water_river" ||
  id === "landuse_pier" ||
  id === "roads_pier" ||
  id === "boundaries_country" ||
  id === "boundaries" ||
  id.startsWith("roads_bridges");

// Sprite tidak dipakai, jadi layer yang bergantung padanya dibuang. Layer landuse yang warnanya
// sama dengan darat juga dibuang: tidak terlihat, tetapi tetap membebani GPU HP kelas menengah.
const LAYER_DIBUANG = new Set([
  "roads_shields",
  "roads_oneway",
  "pois",
  "landuse_park",
  "landuse_urban_green",
  "landuse_hospital",
  "landuse_industrial",
  "landuse_school",
  "landuse_beach",
  "landuse_zoo",
  "landuse_aerodrome",
  "landuse_pedestrian",
]);

/** Peta biasa, citra satelit polos, atau citra satelit dengan jalan dan nama. */
export type DasarPeta = "peta" | "satelit" | "gabungan";

/**
 * Citra satelit Sentinel-2 tanpa awan, 10 meter per piksel. Gratis untuk situs non-komersial (CC BY-NC-SA 4.0) dengan
 * kredit di dekat petanya. Bila situs ini kelak beriklan atau berbayar, lisensinya harus dibeli dulu.
 */
const SATELIT = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg";
export const KREDIT_SATELIT = {
  teks: "EOxCloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2025)",
  href: "https://cloudless.eox.at",
};

export type OpsiGaya = {
  dasar?: DasarPeta;
  /** Selubung pulau di luar Batam. Halaman cuaca mematikannya. */
  chart?: boolean;
  /** Dasar netral tanpa simbol yang bertabrakan dengan label HTML cuaca. */
  cuaca?: boolean;
};

export function baseStyle(theme: MapTheme, origin: string, { chart: pakaiChart = true, cuaca = false, dasar = "peta" }: OpsiGaya = {}): StyleSpecification {
  const chart = pakaiChart && dasar === "peta";
  const flavor = flavorFor(theme, cuaca);
  const c = (cuaca ? PALET_CUACA : PALET)[theme];
  const base = layers(SOURCE_ID, flavor, { lang: "id" }) as LayerSpecification[];

  // Bangunan bergaris halus, label laut italic berjarak, pulau kapital.
  const tuned = base
    .filter((l) => !LAYER_DIBUANG.has(l.id) && (!cuaca || l.type !== "symbol"))
    .map((l): LayerSpecification => {
      if (chart && (l.id === "places_locality" || l.id === "places_subplace") && l.type === "symbol") {
        l = { ...l, paint: { ...l.paint, "text-opacity": ["case", DI_LUAR_FOKUS, OPACITY_LABEL_LUAR, 1] } };
      }
      if (chart && l.id.startsWith("roads_labels") && l.type === "symbol") {
        return { ...l, paint: { ...l.paint, "text-opacity": ["case", DI_LUAR_FOKUS, 0, 1] } };
      }
      if (l.id === "buildings" && l.type === "fill") {
        return {
          ...l,
          paint: { ...l.paint, "fill-color": c.building, "fill-outline-color": c.buildingLine, "fill-opacity": 1 },
        };
      }
      if ((l.id === "water_label_ocean" || l.id === "water_label_lakes") && l.type === "symbol") {
        return {
          ...l,
          layout: { ...l.layout, "text-font": [FONT.water], "text-letter-spacing": 0.2 },
          paint: { ...l.paint, "text-color": c.labelWater, "text-halo-color": c.haloWater, "text-halo-width": 1 },
        };
      }
      if (l.id === "earth_label_islands" && l.type === "symbol") {
        return {
          ...l,
          layout: {
            ...l.layout,
            "text-font": [FONT.island],
            "text-transform": "uppercase",
            "text-letter-spacing": 0.15,
          },
          paint: { ...l.paint, "text-color": c.labelLand, "text-halo-color": c.haloLand, "text-halo-width": 1 },
        };
      }
      if (l.id === "places_locality" && l.type === "symbol" && l.layout) {
        // Titik kota bawaan butuh sprite; hierarki label cukup dari huruf.
        const layout = { ...l.layout };
        delete layout["icon-image"];
        delete layout["icon-size"];
        delete layout["icon-padding"];
        return { ...l, layout };
      }
      return l;
    });

  // Urutan: darat, jalan dan bangunan, selubung, air, garis pantai, jembatan, lalu label.
  const garis = tuned.filter((l) => l.type !== "symbol");
  const merged: LayerSpecification[] = [
    ...garis.filter((l) => !DI_ATAS_SELUBUNG(l.id)),
    ...(chart
      ? [{ id: "selubung-luar-fokus", type: "fill", source: "luar-fokus", paint: { "fill-color": c.landOther } } as const]
      : []),
    ...garis.filter((l) => l.id.startsWith("water")),
    garisPantai(theme, cuaca),
    ...garis.filter((l) => DI_ATAS_SELUBUNG(l.id) && !l.id.startsWith("water")),
    ...tuned.filter((l) => l.type === "symbol"),
  ];

  const diAtasCitra = (): LayerSpecification[] => [
    { id: "satelit", type: "raster", source: "satelit" },
    ...(dasar === "gabungan"
      ? [
          ...garis
            .filter((l) => l.id.startsWith("roads_") && !l.id.includes("casing") && l.type === "line")
            .map((l) => ({ ...l, paint: { ...l.paint, "line-color": "#FFFFFF", "line-opacity": 0.55 } }) as LayerSpecification),
          // Citranya 10 meter per piksel, jadi dari dekat bentuk bangunan dibantu garis.
          {
            id: "bangunan-garis",
            type: "line",
            source: SOURCE_ID,
            "source-layer": "buildings",
            minzoom: 15,
            paint: { "line-color": "#FFFFFF", "line-opacity": 0.7, "line-width": 0.8 },
          } as LayerSpecification,
          ...tuned
            .filter((l) => l.type === "symbol")
            .map(
              (l) =>
                ({
                  ...l,
                  paint: { ...l.paint, "text-color": "#FFFFFF", "text-halo-color": "rgba(16, 20, 24, 0.85)", "text-halo-width": 1.4 },
                }) as LayerSpecification,
            ),
        ]
      : []),
  ];

  // Protokol pmtiles dan glyph dimuat di luar konteks dokumen, jadi URL harus absolut.
  const pmtiles = new URL(PMTILES_URL, origin).href;

  return {
    version: 8,
    glyphs: `${origin}/glyphs/{fontstack}/{range}.pbf`,
    sources: {
      [SOURCE_ID]: {
        type: "vector",
        url: `pmtiles://${pmtiles}`,
        attribution:
          '<a href="https://openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a>',
      },
      ...(dasar === "peta" ? {} : { satelit: { type: "raster" as const, tiles: [SATELIT], tileSize: 256, maxzoom: 14, bounds: MAP_BOUNDS.flat() as [number, number, number, number] } }),
      ...(chart
        ? {
            "luar-fokus": {
              type: "geojson" as const,
              data: {
                type: "Feature" as const,
                properties: {},
                geometry: LUAR_FOKUS as unknown as GeoJSON.MultiPolygon,
              },
            },
          }
        : {}),
    },
    layers: dasar === "peta" ? merged : diAtasCitra(),
  };
}
