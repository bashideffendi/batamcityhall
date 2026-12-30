/**
 * Bagian lebar tiap poster di barisnya (0 sampai 1), sebanding dengan lebar dibagi tingginya, supaya poster sebaris sama
 * tinggi. Baris terakhir yang tidak penuh mengikuti tinggi baris sebelumnya, tidak melebar sendiri.
 */
export function lebarSebaris(rasio: number[], sebaris: number): number[] {
  const jumlah = (isi: number[]) => isi.reduce((a, r) => a + r, 0);
  return rasio.map((r, n) => {
    const awal = n - (n % sebaris);
    const baris = rasio.slice(awal, awal + sebaris);
    const penuh =
      baris.length === sebaris
        ? jumlah(baris)
        : Math.max(jumlah(baris), awal ? jumlah(rasio.slice(awal - sebaris, awal)) : (jumlah(baris) / baris.length) * sebaris);
    // Dibulatkan ke bawah supaya jumlahnya tidak pernah lebih dari satu baris.
    return Math.floor((r / penuh) * 9990) / 1e4;
  });
}
