// Ganti versi ini saat grafis cat air diperbarui agar browser mengambil berkas baru.
const VERSI_ILUSTRASI = "cat-air-1";
const ILUSTRASI_CAT_AIR =
  /^\/grafis\/(?:bagian\/[^/?#]+|hidangan\/(?:kecil\/)?[^/?#]+|panduan\/[^/?#]+|loket-(?:cerita|cuaca|informasi|makan|transportasi|tukang)|sub-(?:radar|gelombang)|cerita-nongsa)\.webp$/;

export function versiIlustrasi(path: string): string {
  return ILUSTRASI_CAT_AIR.test(path) ? `${path}?v=${VERSI_ILUSTRASI}` : path;
}
