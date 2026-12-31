import { salinanKecil, salinanMini } from "@/lib/gambar-kecil";
import { gambarHalaman } from "@/lib/gambar-halaman";
import { versiIlustrasi } from "@/lib/ilustrasi";
import type { BacaJuga } from "./data";

const CADANGAN = "/grafis/sampul-komik/tulisan.webp";

/** Gambar kartu Baca Juga dalam ukuran kecil. Hanya di server. */
export function sampulBacaan(b: BacaJuga): { src: string; ikon?: true } {
  const halaman = b.gambar ? undefined : gambarHalaman(b.href);
  const src = b.gambar ?? halaman?.src ?? CADANGAN;
  return { src: salinanMini(src) ?? salinanKecil(src) ?? versiIlustrasi(src), ikon: halaman?.ikon };
}
