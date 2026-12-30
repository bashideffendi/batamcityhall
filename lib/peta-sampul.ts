// Peta isometrik Barelang di sampul beranda dan Jelajahi Peta (proyek barelang-iso), tayang atas keputusan pemilik
// 11 Nov 2026 ("ditayangkan, gausah ngelarang ngelarang"). Ubin disimpan di Cloudflare Pages proyek barelang-peta
// (gratis, tanpa kartu), disiapkan tools/peta/ubin_publik.py. Peta masih sementara: versi baru tinggal ganti VERSI
// setelah folder versinya diunggah. Semua nilai bisa ditimpa env NEXT_PUBLIC_SAMPUL_* untuk uji lokal.
const ASAL = "https://barelang-peta.pages.dev";
// 11 Des 2026: versi v3, sekitar separuh daratan sudah dilukis ulang Codex, laut gaya Marcelo (pemilik: "bisa dipasang
// dulu ... supaya bisa aku nilai juga"). 19 Des 2026: -5, bentuk toska kecil di laut sudah dihapus ("Ya, pasang -5").
// 20 Des 2026: pl-13-12, 68% daratan sudah dilukis Codex ("Ya, pasang").
// 28 Des 2026: pl-18-13, sekitar 76% daratan sudah berupa lukisan Codex ("pasang dulu di barelang.co").
const VERSI = "barelang-v3-codex-pl-18-13-20261227";

export const PETA_SAMPUL = {
  dzi: `${ASAL}/${VERSI}/barelang.dzi`,
  /** Tempat dari direktori Google Maps pemilik; piksel mengikuti kamera versi ini. */
  poi: `${ASAL}/${VERSI}/poi_wisata.json`,
  /** Data kota: kecamatan, perumahan, rusunawa, taman, Kebun Raya, waduk, puncak bukit, kawasan industri, mode malam. */
  kota: `${ASAL}/${VERSI}/lapisan_kota.json`,
  judul: "Barelang",
  /**
   * Area sampul dan tampilan awal Jelajahi: Batam, Rempang, dan Galang utuh (pemilik 11 Nov 2026: "jangan cuma batam
   * tapi juga rempang dan galang"), dalam piksel peta penuh x0,y0,x1,y1. Ditampilkan seperti object-fit: contain.
   */
  bingkai: "0,4096,253952,174080",
  /**
   * Warna dasar laut anime (rata-rata petak /grafis/laut/jauh.webp), untuk latar sampul dan Jelajahi sebelum lautnya
   * tergambar. Laut di ubin sendiri tetap hijau kebiruan tua; diganti di layar oleh components/site/lautAnime.ts.
   */
  latar: "#0d97c9",
  /** Warna laut di ubin, dipakai sebagai latar bila perangkat tidak bisa menggambar laut anime (tanpa WebGL). */
  latarUbin: "#275964",
};
