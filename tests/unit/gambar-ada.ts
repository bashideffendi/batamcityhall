import { existsSync } from "node:fs";
import { expect } from "vitest";
import { cariTulisan } from "@/features/jurnal/data";

export function tulisanAda(siapa: string, slug?: string) {
  if (slug) expect(cariTulisan(slug), `${siapa}: ${slug}`).toBeDefined();
}

/** Ilustrasi 3:2 yang dipakai komponen Ilustrasi: berkas aslinya dan salinan kecilnya harus ada. */
export function gambarAda(siapa: string, src: string) {
  const salinan = src.startsWith("/grafis/budaya/")
    ? [src.replace(".webp", "-kecil.webp")]
    : [src.replace("/grafis/", "/grafis/kecil/"), src.replace("/grafis/", "/grafis/mini/")];
  for (const s of [src, ...salinan]) expect(existsSync(`public${s}`), `${siapa}: ${s}`).toBe(true);
}
