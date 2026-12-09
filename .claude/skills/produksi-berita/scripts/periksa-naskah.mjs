// Periksa draf tulisan Jurnal sebelum diserahkan ke pemilik.
//   node .claude/skills/produksi-berita/scripts/periksa-naskah.mjs konten/draf/2026-12-10-contoh.md
// Keluar 1 bila ada pelanggaran aturan keras (PEDOMAN 2.x, isian wajib, lembar fakta hilang). Peringatan tidak menggagalkan.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
globalThis.CEK_BAHASA_PUSTAKA = true;
const { periksaNaskah } = await import("../../../../scripts/cek-bahasa.mjs");
const { kaidahJudul } = await import("../../../../lib/judul.ts");

const berkas = process.argv[2];
if (!berkas) {
  console.error("Pakai: node .claude/skills/produksi-berita/scripts/periksa-naskah.mjs <draf.md>");
  process.exit(2);
}
const teks = readFileSync(berkas, "utf8").replace(/\r\n/g, "\n");
const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(teks);
if (!m) {
  console.error("Draf harus diawali kepala --- ... --- (lihat SKILL.md, Bentuk Draf).");
  process.exit(1);
}
const kepala = Object.fromEntries(
  m[1]
    .split("\n")
    .map((b) => /^([a-z_]+):\s*(.*)$/.exec(b))
    .filter(Boolean)
    .map(([, k, v]) => [k, v.trim().replace(/^["']|["']$/g, "")]),
);
const paragraf = m[2]
  .split(/\n\s*\n/)
  .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
  .filter(Boolean);

const galat = [];
const saran = [];
// Titik di antara angka (pukul 16.45, Rp5.000) bukan akhir kalimat.
const kalimatDari = (p) =>
  p
    .replace(/(\d)\.(?=\d)/g, "$1\u2024")
    .match(/[^.?]+(?:[.?]+["”]?|$)/g)
    ?.map((s) => s.replace(/\u2024/g, ".").trim())
    .filter(Boolean) ?? [];
const jumlahKata = (s) => s.split(/\s+/).filter(Boolean).length;
const potong = (s) => (s.length > 90 ? `${s.slice(0, 87)}...` : s);

// Isian wajib, mengikuti SkemaJurnal (features/konten/skema.ts).
const WAJIB = { judul: 160, ringkasan: 300, rubrik: 40, penulis: 80 };
for (const [k, maks] of Object.entries(WAJIB)) {
  if (!kepala[k]) galat.push(`Isian "${k}" kosong.`);
  else if (kepala[k].length > maks) galat.push(`Isian "${k}" ${kepala[k].length} karakter, batasnya ${maks}.`);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(kepala.tanggal ?? "")) galat.push('Isian "tanggal" harus berbentuk YYYY-MM-DD.');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(kepala.slug ?? "") || kepala.slug.length > 80)
  galat.push('Isian "slug" hanya huruf kecil, angka, dan tanda hubung, paling panjang 80.');
if (kepala.gambar?.startsWith("/") && !existsSync(join(ROOT, "public", kepala.gambar.split("?")[0])))
  galat.push(`Gambar ${kepala.gambar} tidak ada di public/.`);
if (!kepala.gambar) saran.push("Belum ada gambar. Halaman Jurnal menampilkan gambar di atas isi; pilih ilustrasi yang ada atau minta yang baru.");
if (kepala.tautan_href && !/^\/(?!\/)/.test(kepala.tautan_href)) galat.push("tautan_href harus tautan internal yang diawali /.");

// Judul dan ringkasan.
const judul = kepala.judul ?? "";
if (judul && kaidahJudul(judul) !== judul) galat.push(`Judul belum mengikuti kaidah judul (PEDOMAN 2.3): "${kaidahJudul(judul)}".`);
if (/[.!]$/.test(judul)) galat.push("Judul tidak diakhiri titik atau tanda seru.");
if (jumlahKata(judul) > 14) saran.push(`Judul ${jumlahKata(judul)} kata. Usahakan 6—12 kata.`);
else if (judul && (judul.length < 40 || judul.length > 75))
  saran.push(`Judul ${judul.length} karakter. Usahakan 50—65 supaya muat di kartu beranda tanpa terpotong.`);
const PANCINGAN = /\b(ternyata|begini|ini dia|inilah|wow|heboh|viral|bikin|netizen|warganet heboh|simak|terungkap|mengejutkan|bikin geger|auto)\b/i;
if (PANCINGAN.test(judul)) galat.push(`Judul memakai kata pancingan: "${PANCINGAN.exec(judul)[0]}".`);
const ringkasan = kepala.ringkasan ?? "";
if (ringkasan && !/[.?]["”]?$/.test(ringkasan)) galat.push("Ringkasan harus kalimat lengkap yang diakhiri titik.");

// Isi.
if (paragraf.length < 3) saran.push(`Isi hanya ${paragraf.length} paragraf.`);
// Panjang per jenis tulisan (SKILL.md langkah 1). Isian "jenis" hanya untuk draf, tidak ikut terbit.
const PANJANG = {
  "berita singkat": [200, 400],
  "berita data": [250, 500],
  penjelasan: [500, 900],
  "kilas sejarah": [400, 800],
  feature: [600, 1200],
  pembaruan: [150, 400],
};
const jenis = (kepala.jenis ?? "").toLowerCase();
const totalKata = paragraf.reduce((a, p) => a + jumlahKata(p), 0);
if (!jenis) saran.push('Isian "jenis" kosong (Berita Singkat, Berita Data, Penjelasan, Kilas Sejarah, Feature, Pembaruan, Ralat).');
else if (PANJANG[jenis] && (totalKata < PANJANG[jenis][0] || totalKata > PANJANG[jenis][1]))
  saran.push(`${kepala.jenis} ${totalKata} kata, rentangnya ${PANJANG[jenis][0]}—${PANJANG[jenis][1]}. Tambah bahan terverifikasi atau pangkas, jangan diisi kalimat kosong.`);
else if (!PANJANG[jenis] && jenis !== "ralat") saran.push(`Jenis "${kepala.jenis}" tidak dikenal.`);
// Penanda resmi bagian yang belum ada: [isi ...]. Isian kerangka ⟨...⟩ juga dihitung belum selesai.
const BELUM_SELESAI = /\[(cek|\?|isi|tbd|todo)[^\]]*\]|⟨[^⟩]*⟩|\bTODO\b|\bXXX\b|\?\?\?/i;
const KLISE = /\b(adalah merupakan|dalam rangka|sehubungan dengan|yang mana|melakukan pengecekan|tak hanya itu|perlu diketahui|tidak dapat dipungkiri|di era digital|seiring berjalannya waktu|menjadi sorotan|patut diacungi jempol)\b/i;
let jumlahKamu = 0;
let jumlahTerkait = 0;
paragraf.forEach((p, i) => {
  const no = i + 1;
  if (BELUM_SELESAI.test(p)) galat.push(`Paragraf ${no} masih memuat penanda belum selesai: "${BELUM_SELESAI.exec(p)[0]}".`);
  if (/"/.test(p)) galat.push(`Paragraf ${no} memakai petik lurus ". Pakai petik tipografis “…” (PEDOMAN 2.7).`);
  if (/\b0\d (Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\b/.test(p))
    galat.push(`Paragraf ${no}: tanggal ditulis tanpa angka nol di depan, misalnya 5 Desember (PEDOMAN 2.6).`);
  if (/\b(January|February|March|May|June|July|August|October|December)\b/.test(p)) galat.push(`Paragraf ${no}: nama bulan bahasa Inggris.`);
  const klise = [...new Set([...p.matchAll(new RegExp(KLISE.source, "gi"))].map((x) => x[0].toLowerCase()))];
  if (klise.length) saran.push(`Paragraf ${no}: frasa mubazir atau klise: ${klise.map((x) => `"${x}"`).join(", ")}.`);
  if (/\bbukan\b[^.]{1,60},\s*melainkan\b/i.test(p)) saran.push(`Paragraf ${no}: pola "bukan X, melainkan Y" (PEDOMAN 2.2).`);
  jumlahKamu += (p.match(/\bkamu\b/gi) ?? []).length;
  jumlahTerkait += (p.match(/\bterkait\b/gi) ?? []).length;
  const kal = kalimatDari(p);
  if (kal.length > 4 || jumlahKata(p) > 90) saran.push(`Paragraf ${no}: ${kal.length} kalimat, ${jumlahKata(p)} kata. Paragraf berita idealnya 1—3 kalimat.`);
  for (const k of kal) {
    const n = jumlahKata(k);
    // PEDOMAN 2.2 menulis "sekitar 25 kata": di atas 35 pasti terlalu panjang, 26—35 diperiksa ulang.
    if (n > 35) galat.push(`Paragraf ${no}: kalimat ${n} kata (batas sekitar 25): "${potong(k)}"`);
    else if (n > 25) saran.push(`Paragraf ${no}: kalimat ${n} kata: "${potong(k)}"`);
    if (/^["“]?\d/.test(k) && !/^["“]?\d{4}\b/.test(k)) saran.push(`Paragraf ${no}: kalimat diawali angka (PEDOMAN 2.6): "${potong(k)}"`);
  }
});
if (jumlahKamu > 2) saran.push(`Kata "kamu" muncul ${jumlahKamu} kali. Di berita, sapaan pembaca dipakai sesekali saja.`);
if (jumlahTerkait > 2) saran.push(`Kata "terkait" muncul ${jumlahTerkait} kali (PEDOMAN 2.2).`);

// Aturan bahasa situs (scripts/cek-bahasa.mjs), diterapkan ke judul, ringkasan, dan isi.
for (const t of periksaNaskah([judul, ringkasan, ...paragraf].join("\n"), "data/jurnal/draf")) {
  const letak = t.baris === 1 ? "Judul" : t.baris === 2 ? "Ringkasan" : `Paragraf ${t.baris - 2}`;
  galat.push(`${letak}: [${t.aturan}] "${t.cocok}"`);
}

// Lembar fakta wajib ada di sebelah draf.
const fakta = berkas.replace(/\.md$/, ".fakta.md");
if (!existsSync(fakta)) galat.push(`Lembar fakta ${fakta} belum ada.`);
else {
  // Klaim naskah bernomor angka. Bahan yang sengaja tidak dipakai bernomor D1, D2, ... dan tidak dihitung.
  const baris = readFileSync(fakta, "utf8").split(/\r?\n/).filter((b) => /^\|\s*\d+\s*\|/.test(b));
  const belum = baris.filter((b) => /\|\s*belum[^|]*\|?\s*$/i.test(b));
  if (!baris.length) galat.push("Lembar fakta belum berisi klaim bernomor.");
  if (belum.length) saran.push(`${belum.length} klaim di lembar fakta masih berstatus belum terverifikasi. Sebutkan ke pemilik atau hapus dari naskah.`);
}

for (const g of galat) console.log(`GALAT   ${g}`);
for (const s of saran) console.log(`SARAN   ${s}`);
console.log(`\n${paragraf.length} paragraf, ${totalKata} kata. ${galat.length} galat, ${saran.length} saran.`);
process.exit(galat.length ? 1 : 0);
