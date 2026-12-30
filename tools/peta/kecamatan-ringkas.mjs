// Peta kecil 12 kecamatan Batam untuk Cuaca dan Peringatan Dini: batas BIG di kecamatan-geo.json disederhanakan
// (Douglas-Peucker) dan ditulis sebagai lintasan SVG. Hanya untuk mengenali letak, bukan untuk mengukur.
// Jalankan: node tools/peta/kecamatan-ringkas.mjs
import { readFileSync, writeFileSync } from "node:fs";

const ASAL = "features/langit-laut/lib/kecamatan-geo.json";
const KELUAR = "features/langit-laut/lib/kecamatan-batam-ringkas.json";
// Pulau Batam, Rempang, dan Galang. Pulau jauh di luar kotak ini tidak digambar.
const KOTAK = { b: 103.76, t: 104.36, s: 0.63, u: 1.21 };
const LEBAR = 600;
const SKALA = LEBAR / (KOTAK.t - KOTAK.b);
const TOLERANSI = 1.1;
const LUAS_MIN = 9;

const titik = ([x, y]) => [(x - KOTAK.b) * SKALA, (KOTAK.u - y) * SKALA];
const luas = (p) => Math.abs(p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2);
function sederhana(p, t) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  let jauh = 0;
  let k = 0;
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const n = Math.hypot(dx, dy);
  for (let i = 1; i < p.length - 1; i++) {
    const d = n ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / n : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > jauh) [jauh, k] = [d, i];
  }
  return jauh > t ? [...sederhana(p.slice(0, k + 1), t).slice(0, -1), ...sederhana(p.slice(k), t)] : [a, b];
}

const geo = JSON.parse(readFileSync(ASAL, "utf8"));
const kecamatan = geo.features
  .filter((f) => f.properties.kab === "Batam")
  .map((f) => {
    const d = f.geometry.coordinates
      .map((poligon) => poligon[0].map(titik))
      .filter((p) => luas(p) >= LUAS_MIN)
      .map((p) => sederhana(p, TOLERANSI))
      .filter((p) => p.length > 3)
      .map((p) => `M${p.slice(0, -1).map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join("L")}Z`)
      .join("");
    const [lat, lng] = f.properties.label;
    const [x, y] = titik([lng, lat]).map(Math.round);
    return { code: f.properties.code, nama: f.properties.name, x, y, d };
  })
  .sort((a, b) => a.code.localeCompare(b.code));
const tinggi = Math.round((KOTAK.u - KOTAK.s) * SKALA);
writeFileSync(KELUAR, JSON.stringify({ lebar: LEBAR, tinggi, kecamatan }) + "\n");
console.log(kecamatan.length, "kecamatan", LEBAR, tinggi, Buffer.byteLength(JSON.stringify(kecamatan)), "byte");
console.log(kecamatan.map((k) => `${k.nama} ${k.x},${k.y}`).join(" | "));
