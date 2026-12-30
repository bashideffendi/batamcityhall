// Batas 52 kecamatan (±390 KB) dimuat terpisah dan sekali saja, dipakai lapisan kecamatan dan "perbesar ke kecamatan".
export type KecFeature = {
  type: "Feature";
  properties: { code: string; name: string; kab: string; label: [number, number] | null; areaKm2: number };
  geometry: { type: "MultiPolygon"; coordinates: number[][][][] };
};
export type KecGeo = { type: "FeatureCollection"; features: KecFeature[] };

let janji: Promise<KecGeo> | null = null;
export const muatKecamatan = () =>
  (janji ??= import("./kecamatan-geo.json")
    .then((m) => m.default as unknown as KecGeo)
    .catch((e) => {
      janji = null;
      throw e;
    }));

/** Kotak pembatas [[barat, selatan], [timur, utara]] satu kecamatan. */
export function kotakKecamatan(f: KecFeature): [[number, number], [number, number]] {
  let [b, s, t, u] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const poligon of f.geometry.coordinates)
    for (const cincin of poligon)
      for (const [x, y] of cincin) {
        if (x < b) b = x;
        if (x > t) t = x;
        if (y < s) s = y;
        if (y > u) u = y;
      }
  return [
    [b, s],
    [t, u],
  ];
}
