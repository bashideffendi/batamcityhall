// Salinan 768 px gambar tulisan di public/grafis/kecil/ (tools/grafis/kecil.py). Hanya di server.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { versiIlustrasi } from "./ilustrasi";

/** Alamat salinan kecilnya, atau null untuk gambar unggahan dan gambar yang belum punya salinan. */
export function salinanKecil(path: string): string | null {
  const kecil = `/grafis/kecil/${path.split("/").at(-1)}`;
  return path.startsWith("/grafis/") && existsSync(join(process.cwd(), "public", kecil)) ? versiIlustrasi(kecil) : null;
}

/** Ukuran asli dan salinannya untuk srcSet. Kosong bila tidak ada salinan. */
export function srcSetTulisan(path: string): string | undefined {
  const kecil = salinanKecil(path);
  return kecil ? `${kecil} 768w, ${versiIlustrasi(path)} 1200w` : undefined;
}
