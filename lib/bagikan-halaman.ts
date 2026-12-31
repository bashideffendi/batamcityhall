import { gambarHalaman } from "./gambar-halaman";
import { kartuBagikan } from "./kartu-bagikan";

/** Kartu bagikan halaman yang bukan tulisan. Gambarnya dari GAMBAR_HALAMAN, sama dengan kartu Baca Juga. */
export function kartuHalaman(href: string, kicker: string, judul: string): Promise<Response> {
  const g = gambarHalaman(href);
  return kartuBagikan({ kicker, judul, gambar: g?.src, posisi: g?.ikon ? "ikon" : (g?.mulai ?? "centre") });
}
