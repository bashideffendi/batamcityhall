// Ganti versi ini saat ilustrasi diperbarui dengan nama berkas yang sama, supaya peramban mengambil berkas baru.
const VERSI_ILUSTRASI = "komik-1";
const ILUSTRASI = /^\/grafis\/(?:hidangan\/(?:kecil\/)?[^/?#]+|panduan\/[^/?#]+|(?:kecil\/)?cerita-nongsa)\.webp$/;

export function versiIlustrasi(path: string): string {
  return ILUSTRASI.test(path) ? `${path}?v=${VERSI_ILUSTRASI}` : path;
}
