// Gambar unggahan Jurnal disimpan dalam tiga ukuran dengan nama yang sama: <uuid>-besar.webp, -sedang.webp, dan
// -kecil.webp. Yang dicatat di tulisan hanya alamat ukuran besar; alamat lainnya diturunkan dari namanya.
export const UKURAN_UNGGAHAN = { kecil: 480, sedang: 960, besar: 1600 } as const;
export type UkuranUnggahan = keyof typeof UKURAN_UNGGAHAN;

// Bentuk alamatnya diperiksa, jadi gambar dari situs lain (yang bisa menjadi pelacak) tidak masuk ke tulisan.
const POLA =
  /^(?:https:\/\/[^/\s"'<>\\]+)?\/(?![/\\])[\w/-]*[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-besar\.webp$/;

export const unggahanBerukuran = (src: string) => POLA.test(src);

export const versiUkuran = (src: string, ukuran: UkuranUnggahan) => src.replace(/-besar\.webp$/, `-${ukuran}.webp`);

/** Hanya ukuran yang memang lebih kecil dari aslinya, karena gambar kecil tidak diperbesar. */
export function srcSetUnggahan(src: string, lebar: number): string {
  const kecil = (["kecil", "sedang"] as const)
    .filter((u) => UKURAN_UNGGAHAN[u] < lebar)
    .map((u) => `${versiUkuran(src, u)} ${UKURAN_UNGGAHAN[u]}w`);
  return [...kecil, `${src} ${lebar}w`].join(", ");
}
