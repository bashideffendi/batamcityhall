// Membuat bidang kecamatan dan peta dasar desktop serta ponsel dari geometri BIG.
//   node scripts/build-peta-hari-ini.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const geo = JSON.parse(readFileSync(join(ROOT, "features/langit-laut/lib/kecamatan-geo.json"), "utf8"));

const BINGKAI = {
  desktop: { w: 760, h: 780, lon: [103.8, 104.26], lat: [0.7703, 1.2424] },
  ponsel: { w: 358, h: 400, lon: [103.84, 104.16], lat: [0.895, 1.2525] },
};
const bulat = (v) => Math.round(v * 10) / 10;
const titikPeta = (b, [lon, lat]) => [
  bulat(((lon - b.lon[0]) / (b.lon[1] - b.lon[0])) * b.w),
  bulat(((b.lat[1] - lat) / (b.lat[1] - b.lat[0])) * b.h),
];

function jalurCincin(r) {
  const rapi = r.filter((p, i) => i === 0 || p[0] !== r[i - 1][0] || p[1] !== r[i - 1][1]);
  return `M${rapi.map((p) => p.join(" ")).join("L")}Z`;
}

function bagi(b) {
  const hasil = {};
  const titik = (pt) => titikPeta(b, pt);
  for (const f of geo.features.filter((x) => x.properties.kab === "Batam")) {
    const cincin = f.geometry.coordinates
      .map((poly) => poly[0].map(titik))
      // Pulau yang seluruhnya di luar bingkai tidak perlu digambar; yang lebih kecil dari satu piksel juga tidak.
      .filter((r) => r.some(([x, y]) => x >= 0 && x <= b.w && y >= 0 && y <= b.h))
      .filter((r) => {
        const xs = r.map((p) => p[0]);
        const ys = r.map((p) => p[1]);
        return Math.max(...xs) - Math.min(...xs) > 1 || Math.max(...ys) - Math.min(...ys) > 1;
      });
    const d = cincin.map(jalurCincin).join("");
    const [lat, lon] = f.properties.label;
    hasil[f.properties.name] = { d, label: titik([lon, lat]) };
  }
  return hasil;
}

// Jalur dari pelabuhan menuju luar bingkai hanya skema, seperti pada peta Riso semula. Sejak 30 Des 2026 hanya digambar di
// peta tempat makan (peta-cetak-dasar.webp); peta hujan tanpa feri atas permintaan pemilik.
const RUTE_FERI = [
  [[104.0552, 1.1309], [104.03, 1.31]],
  [[103.9971, 1.1539], [103.9, 1.31]],
  [[103.9253, 1.1314], [103.8, 1.30]],
  [[104.0949, 1.18838], [104.05, 1.33]],
];

function masukBingkai(ring, b) {
  const xs = ring.map(([x]) => x);
  const ys = ring.map(([, y]) => y);
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const ymin = Math.min(...ys), ymax = Math.max(...ys);
  return xmax >= 0 && xmin <= b.w && ymax >= 0 && ymin <= b.h && (xmax - xmin > 1 || ymax - ymin > 1);
}

async function gambarDasar(b, kecamatan, namaFile, { rute = false, lapisan = ["dasar", "garis"] } = {}) {
  const poligon = geo.features.flatMap((feature) => feature.geometry.coordinates
    .map((poly) => poly.map((r) => r.map((pt) => titikPeta(b, pt))))
    .filter(([luar]) => masukBingkai(luar, b))
    .map((poly) => ({
      d: poly.map(jalurCincin).join(""),
      warna: feature.properties.kab === "Batam" ? "#F5EDE0" : "#F0EBE1",
    })));
  const darat = poligon.map(({ d }) => `<path d="${d}"/>`).join("");
  const isiDarat = poligon.map(({ d, warna }) => `<path d="${d}" fill="${warna}"/>`).join("");
  const batas = Object.values(kecamatan).filter(({ d }) => d).map(({ d }) => `<path d="${d}"/>`).join("");
  const jalur = !rute ? "" : RUTE_FERI.map(([asal, akhir]) => {
    const [x0, y0] = titikPeta(b, asal);
    const [x1, y1] = titikPeta(b, akhir);
    const cx = bulat((x0 + x1) / 2 + (y0 - y1) * 0.12);
    const cy = bulat((y0 + y1) / 2);
    return `<path d="M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${b.w * 2}" height="${b.h * 2}" viewBox="0 0 ${b.w} ${b.h}">`;
  const dasar = `${svg}
    <rect width="100%" height="100%" fill="#E5ECEC"/>
    <g fill-rule="evenodd" fill="#818A87" stroke="#818A87" stroke-width="1.45" stroke-linejoin="round">${darat}</g>
    <g fill-rule="evenodd">${isiDarat}</g>
    <g fill="none" stroke="#AAA69F" stroke-width=".55" stroke-dasharray="1.8 2.5">${batas}</g>
    <g fill="none" stroke="#4E6473" stroke-width="1.8" stroke-dasharray="6 5" stroke-linecap="round">${jalur}</g>
  </svg>`;
  // Hanya garis di atas radar. Masker menyisakan tepi luar daratan, sehingga
  // batas kecamatan tetap putus-putus, tanpa garis pantai ganda di tengah pulau.
  const garis = `${svg}
    <defs>
      <mask id="laut" maskUnits="userSpaceOnUse" x="0" y="0" width="${b.w}" height="${b.h}">
        <rect width="100%" height="100%" fill="white"/>
        <g fill="black" fill-rule="evenodd">${darat}</g>
      </mask>
    </defs>
    <g mask="url(#laut)" fill="none" stroke-linejoin="round">
      <g stroke="#F9F5EA" stroke-width="3.6">${darat}</g>
      <g stroke="#5F6C6B" stroke-width="1.4">${darat}</g>
    </g>
    <g fill="none" stroke="#66635B" stroke-opacity=".58" stroke-width=".6" stroke-dasharray="1.8 2.5">${batas}</g>
  </svg>`;
  for (const [bagian, konten] of [["dasar", dasar], ["garis", garis]].filter(([nama]) => lapisan.includes(nama))) {
    const file = `${namaFile}-${bagian}.webp`;
    const mutu = bagian === "dasar" ? { quality: 90 } : { quality: 83, alphaQuality: 66 };
    await sharp(Buffer.from(konten)).webp(mutu).toFile(join(ROOT, "public/grafis", file));
    console.log("ditulis", file);
  }
}

const keluar = { desktop: bagi(BINGKAI.desktop), ponsel: bagi(BINGKAI.ponsel) };
// Bidang merah muda kecamatan yang hujan di peta beranda (features/hari-ini/PetaBeranda.tsx). Satu berkas per kecamatan,
// supaya peramban hanya mengunduh yang sedang hujan. Warnanya sama dengan Radar Hujan tema terang (MERAH_HUJAN dan
// PEKAT_HUJAN di features/langit-laut/lib/kecamatan.ts).
const folder = join(ROOT, "public/grafis/kecamatan");
mkdirSync(folder, { recursive: true });
for (const [nama, { d }] of Object.entries(keluar.desktop)) {
  const { w, h } = BINGKAI.desktop;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path fill="#E5202B" fill-opacity=".13" fill-rule="evenodd" d="${d}"/></svg>\n`;
  writeFileSync(join(folder, `${nama.toLowerCase().replaceAll(" ", "-")}.svg`), svg);
}
console.log("ditulis", folder);
await Promise.all([
  gambarDasar(BINGKAI.desktop, keluar.desktop, "peta-hari-ini"),
  gambarDasar(BINGKAI.ponsel, keluar.ponsel, "peta-hari-ini-ponsel"),
  gambarDasar(BINGKAI.desktop, keluar.desktop, "peta-cetak", { rute: true, lapisan: ["dasar"] }),
]);
