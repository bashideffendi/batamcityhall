/**
 * Ubin jenis selalu mengisi barisnya sampai penuh, tanpa lubang di baris terakhir: jumlah kolomnya dipilih yang sisanya
 * paling sedikit, lalu ubin pertama (Semua) dan terakhir dilebarkan menutup sisanya.
 */
export function susunUbin(jumlah: number, pilihan: number[]): { kolom: number; awal: number; akhir: number } {
  if (jumlah <= Math.max(...pilihan)) return { kolom: Math.max(1, jumlah), awal: 1, akhir: 1 };
  const sisa = (k: number) => (k - (jumlah % k)) % k;
  const kolom = [...pilihan].sort((a, b) => sisa(a) - sisa(b) || b - a)[0];
  const s = sisa(kolom);
  const akhir = Math.floor(s / 2);
  return { kolom, awal: 1 + s - akhir, akhir: 1 + akhir };
}
