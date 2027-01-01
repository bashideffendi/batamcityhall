/** Nama yang sudah sependek ini ditampilkan utuh; bagian belakangnya biasanya cabang atau kawasan. */
const CUKUP_PENDEK = 34;

/** Awal nama yang hanya kata jualan. Nama usahanya ada di bagian paling belakang. */
const HANYA_JUALAN = /^(Ai Retina Scan|Kost Exclusive di Batam$|Kursus Bahasa Inggris Batam$|Paket Wisata Batam|Service AC Batam$)/;

/**
 * Nama tempat untuk daftar dan hasil pencarian. Sebagian pemilik usaha menjejalkan kata promosi setelah garis tegak
 * ("Sambal Batam | Oleh Oleh Khas Batam Terdekat | ..."), jadi yang tampil hanya nama usahanya. Datanya tidak diubah:
 * pencarian tetap memakai nama lengkap, dan halaman tempatnya menuliskannya utuh.
 */
export function namaRingkas(nama: string): string {
  if (nama.length <= CUKUP_PENDEK || !nama.includes("|")) return nama;
  const bagian = nama.split("|").map((b) => b.trim()).filter(Boolean);
  return (HANYA_JUALAN.test(bagian[0]) ? bagian.at(-1) : bagian[0]) ?? nama;
}
