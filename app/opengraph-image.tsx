import { kartuBagikan, UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";
import { SITE_NAME } from "@/lib/site";

export const alt = SITE_NAME;
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";

/** Kartu bagikan bawaan untuk halaman yang tidak punya gambarnya sendiri. */
export default function Gambar() {
  return kartuBagikan({
    kicker: "Batam, Rempang, Galang",
    judul: "Panduan Harian Kota Batam",
    // Pulau Batam ada di sisi kiri gambarnya.
    gambar: "/grafis/sampul/barelang-bagikan.webp",
    posisi: "left",
  });
}
