// Lapisan peta nama jalan. Fungsi murni supaya bisa dites tanpa WebGL. Garisnya dari OpenStreetMap
// (tools/nama_jalan/ambil_jalan.py), tidak ada yang digambar tangan.
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";
import { FONT, PALET, type MapTheme } from "@/features/peta/style";

export type GarisJalan = { id: string; terang: string; gelap: string; tengah: number[]; garis: number[][][] };
export type NamaPerId = ReadonlyMap<string, string>;

export const LAYER_KLIK = "nj-klik";
const SUMBER = "nj-garis";
const SUMBER_NAMA = "nj-nama";

/** Kotak pembatas satu jalan, untuk mendekatkan peta saat jalan itu dipilih. */
export function kotakJalan(j: GarisJalan): [[number, number], [number, number]] {
  const titik = j.garis.flat();
  const x = titik.map((t) => t[0]);
  const y = titik.map((t) => t[1]);
  return [
    [Math.min(...x), Math.min(...y)],
    [Math.max(...x), Math.max(...y)],
  ];
}

/** Nama sewarna garisnya, dicampur tinta supaya tetap terbaca di atas darat (kontras 4,5 : 1). */
export function warnaNama(j: GarisJalan, theme: MapTheme): string {
  const [dari, ke, kadar] = theme === "dark" ? [j.gelap, "#ffffff", 0.3] : [j.terang, "#111111", 0.42];
  const kanal = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const tujuan = kanal(ke);
  return `#${kanal(dari)
    .map((v, i) => Math.round(v + (tujuan[i] - v) * kadar).toString(16).padStart(2, "0"))
    .join("")}`;
}

const lebar = (tambah: number, pilih: string | null): ExpressionSpecification => {
  const l = (n: number) => ["case", ["==", ["get", "id"], pilih ?? ""], n + 2 + tambah, n + tambah];
  return ["interpolate", ["linear"], ["zoom"], 9, l(2), 11, l(4), 13, l(6), 16, l(11)] as unknown as ExpressionSpecification;
};

/** Jalan yang tidak dipilih dipudarkan, bukan dihapus. */
const pudar = (nilai: number, pilih: string | null): number | ExpressionSpecification =>
  pilih ? ["case", ["==", ["get", "id"], pilih], 1, nilai] : 1;

export function gayaNamaJalan(
  base: StyleSpecification,
  { theme, jalan, nama, pilih }: { theme: MapTheme; jalan: GarisJalan[]; nama: NamaPerId; pilih: string | null },
): StyleSpecification {
  const c = PALET[theme];
  const ciri = (j: GarisJalan) => ({
    id: j.id,
    nama: nama.get(j.id) ?? "",
    warna: theme === "dark" ? j.gelap : j.terang,
    teks: warnaNama(j, theme),
  });
  const bulat = {
    "line-cap": "round",
    "line-join": "round",
    "line-sort-key": ["case", ["==", ["get", "id"], pilih ?? ""], 1, 0],
  } as const;
  const huruf = {
    "text-field": ["get", "nama"] as ExpressionSpecification,
    "text-font": [FONT.island],
    "text-size": ["interpolate", ["linear"], ["zoom"], 9.5, 12, 13, 14] as ExpressionSpecification,
  };
  const tinta = {
    "text-color": ["get", "teks"] as ExpressionSpecification,
    "text-halo-color": c.land,
    "text-halo-width": 2,
    "text-opacity": pudar(0, pilih),
  };
  const garis: LayerSpecification[] = [
    { id: "nj-tepi", type: "line", source: SUMBER, layout: bulat as never, paint: { "line-color": c.land, "line-width": lebar(2.5, pilih), "line-opacity": pudar(0.3, pilih) } },
    { id: "nj-warna", type: "line", source: SUMBER, layout: bulat as never, paint: { "line-color": ["get", "warna"], "line-width": lebar(0, pilih), "line-opacity": pudar(0.22, pilih) } },
  ];
  const label: LayerSpecification[] = [
    // Dari jauh satu nama per jalan di tengah ruasnya; dari dekat namanya mengikuti garis jalan. Nama di tepi barat dan
    // timur selalu ditulis ke arah dalam, supaya tidak terpotong bingkai di ponsel.
    ...SISI.map((s): LayerSpecification => ({
      id: `nj-nama-${s.id}`,
      type: "symbol",
      source: SUMBER_NAMA,
      maxzoom: 13,
      filter: ["==", ["get", "sisi"], s.id],
      layout: {
        ...huruf,
        "text-variable-anchor": s.jangkar,
        "text-radial-offset": 0.7,
        "text-justify": "auto",
        "text-max-width": 9,
        "text-padding": 2,
        "symbol-sort-key": ["get", "urut"],
      },
      paint: tinta,
    })),
    {
      id: "nj-nama-dekat",
      type: "symbol",
      source: SUMBER,
      minzoom: 13,
      layout: { ...huruf, "symbol-placement": "line", "symbol-spacing": 320, "text-offset": [0, -1.1], "text-max-angle": 35 },
      paint: tinta,
    },
    // Area sentuh tak terlihat: garis tipis terlalu sulit untuk jari.
    { id: LAYER_KLIK, type: "line", source: SUMBER, paint: { "line-width": 22, "line-opacity": 0 } },
  ];
  return {
    ...base,
    sources: {
      ...base.sources,
      [SUMBER]: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: jalan.map((j) => ({
            type: "Feature",
            geometry: { type: "MultiLineString", coordinates: j.garis },
            properties: ciri(j),
          })),
        },
      },
      [SUMBER_NAMA]: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: jalan.map((j) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: j.tengah },
            // Jalan yang panjang didahulukan saat nama saling berebut tempat.
            properties: { ...ciri(j), sisi: sisiJalan(j), urut: -Math.round(luas(j) * 1e5) },
          })),
        },
      },
    },
    // Nama jalan dan kawasan bawaan disembunyikan supaya hanya nama tokoh yang terbaca. Nama pulau tetap di atas garis.
    layers: [...base.layers.filter((l) => l.type !== "symbol"), ...garis, ...base.layers.filter(labelDipakai).map(tanpaPulauBatam), ...label],
  };
}

const labelDipakai = (l: LayerSpecification) => l.type === "symbol" && !/^(roads_labels|places_|address)/.test(l.id);

/** Tulisan PULAU BATAM jatuh tepat di pangkal Jalan S. Parman. */
const tanpaPulauBatam = (l: LayerSpecification): LayerSpecification =>
  l.id === "earth_label_islands" && l.type === "symbol"
    ? { ...l, filter: ["all", l.filter ?? true, ["!=", ["get", "name"], "Pulau Batam"]] as unknown as typeof l.filter }
    : l;

/** Arah nama terhadap titik tengah jalannya. */
const SISI: { id: "barat" | "tengah" | "timur"; jangkar: ("left" | "right" | "top" | "bottom" | "top-left" | "top-right" | "bottom-left" | "bottom-right")[] }[] = [
  { id: "tengah", jangkar: ["left", "right", "top", "bottom", "top-left", "bottom-right", "top-right", "bottom-left"] },
  { id: "barat", jangkar: ["left", "top-left", "bottom-left"] },
  { id: "timur", jangkar: ["right", "top-right", "bottom-right"] },
];
export const sisiJalan = (j: GarisJalan) => (j.tengah[0] < 103.96 ? "barat" : j.tengah[0] > 104.09 ? "timur" : "tengah");

function luas(j: GarisJalan) {
  const [[x1, y1], [x2, y2]] = kotakJalan(j);
  return Math.hypot(x2 - x1, y2 - y1);
}
