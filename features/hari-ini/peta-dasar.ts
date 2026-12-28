// Gambar dasar peta Hari Ini. Terpisah dari HariIni.tsx (komponen klien) supaya beranda di server bisa
// memuatnya lebih dulu: Hari Ini baru dirender di peramban, jadi tanpa ini gambarnya baru ditemukan belakangan.
export const BATAS_PONSEL = "(max-width: 700px)";
/** Lebar beranda satu kolom (features/hari-ini/media.css): empat angka saja, tanpa Peta Hari Ini. */
export const BATAS_SATU_KOLOM = "(max-width: 1023px)";
export const GAMBAR_DESKTOP = "/grafis/kecil/peta-hari-ini-dasar.webp?v=laut-tenang-1";
export const GAMBAR_PONSEL = "/grafis/peta-hari-ini-ponsel-dasar.webp?v=laut-tenang-1";
export const GARIS_DESKTOP = "/grafis/kecil/peta-hari-ini-garis.webp?v=laut-tenang-1";
export const GARIS_PONSEL = "/grafis/peta-hari-ini-ponsel-garis.webp?v=laut-tenang-1";
