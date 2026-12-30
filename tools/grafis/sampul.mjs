// Gambar sampul beranda dari peta isometrik pemilik. Jalankan: node tools/grafis/sampul.mjs "<berkas peta>"
// Purwarupa 9 Nov 2026 memakai dummy Harbour Bay (harbourbay_4096x2048.jpg). Peta final Barelang menyusul, jadi
// ukuran sumber tidak dikunci: hasilnya selalu lebar layar 800/1280/1920/2560 (800 untuk HP, 20 Des 2026).
// Sumber peta Barelang: bingkai lib/peta-sampul.ts dari ubin 1/64 versi yang tayang, laut tepinya = latar sampul.
// Sejak 30 Des 2026 lautnya tembus: sumber dari tools/peta/sampul_tembus.py. Ganti nama bila isinya berubah, karena
// browser menyimpan gambar lama sampai sehari. Contoh: node tools/grafis/sampul.mjs sumber.png barelang-tembus
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const SUMBER = process.argv[2];
if (!SUMBER) {
  console.error('pakai: node tools/grafis/sampul.mjs "<berkas peta>" [nama]');
  process.exit(1);
}
const NAMA = process.argv[3] ?? "harbourbay";
const KE = join(import.meta.dirname, "..", "..", "public", "grafis", "sampul");
mkdirSync(KE, { recursive: true });

const meta = await sharp(SUMBER).metadata();
console.log("sumber", meta.width, "x", meta.height);
for (const w of [800, 1280, 1920, 2560]) {
  const info = await sharp(SUMBER).resize({ width: w }).webp({ quality: 74, alphaQuality: 40, effort: 6 }).toFile(join(KE, `${NAMA}-${w}.webp`));
  console.log(`${NAMA}-${w}.webp`, Math.round(info.size / 1024), "KB");
}
// Potongan tegak 2:3 hanya untuk dummy Harbour Bay. Peta Barelang tampil utuh (contain) di HP juga.
if (NAMA !== "harbourbay") process.exit(0);
// Ponsel: potongan tegak 2:3 di sekitar pusat kota, skala asli supaya bangunannya tetap terbaca.
const tinggi = meta.height;
const lebar = Math.round((tinggi * 2) / 3);
const kiri = Math.max(0, Math.min(meta.width - lebar, Math.round(meta.width * 0.42 - lebar / 2)));
for (const w of [720, 1080]) {
  const info = await sharp(SUMBER)
    .extract({ left: kiri, top: 0, width: lebar, height: tinggi })
    .resize({ width: w })
    .webp({ quality: 80, effort: 6 })
    .toFile(join(KE, `${NAMA}-tegak-${w}.webp`));
  console.log(`${NAMA}-tegak-${w}.webp`, Math.round(info.size / 1024), "KB");
}
