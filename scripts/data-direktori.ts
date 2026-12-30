// Pin peta dan indeks pencarian direktori, serta indeks pencarian dataset, sebagai berkas statis di public/, dibuat sebelum build dan dev.
// Jalankan: tsx --conditions=react-server scripts/data-direktori.ts
//
// Dulu keduanya route handler. `next start` tidak memampatkan jawaban route handler, dan header Content-Encoding
// buatan sendiri dibuang Next.js 16 (dicek 9 Nov 2026), padahal isinya 900 KB setelah data terbuka Overture masuk.
// Berkas statis di public/ dimampatkan gzip oleh Next: sekitar 164 KB dan 101 KB. Alamatnya tetap sama, jadi peta dan
// pencarian tidak berubah. Ketiga berkas tidak ikut repo (.gitignore).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { INDEKS } from "../features/dataset/data";
import { barisIndeks, daftarPin, TEMPAT } from "../features/direktori/data";

const tulis = (alamat: string, isi: unknown) => {
  const berkas = join(import.meta.dirname, "..", "public", alamat);
  const teks = JSON.stringify(isi);
  mkdirSync(dirname(berkas), { recursive: true });
  writeFileSync(berkas, teks);
  return `${alamat} ${(teks.length / 1024).toFixed(0)} KB`;
};
const hasil = [
  tulis("info/direktori/pin.json", daftarPin()),
  tulis("info/direktori/indeks.json", TEMPAT.map(barisIndeks)),
  tulis("dataset/indeks.json", INDEKS),
];
console.log(`data-direktori: ${hasil.join(", ")}`);
