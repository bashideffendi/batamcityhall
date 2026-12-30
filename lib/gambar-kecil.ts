// Salinan 768 px gambar tulisan di public/grafis/kecil/ (tools/grafis/kecil.py). Hanya di server.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { srcSetUnggahan, unggahanBerukuran, versiUkuran } from "./gambar-unggahan";
import { versiIlustrasi } from "./ilustrasi";

/** Alamat salinan kecilnya, atau null untuk gambar yang belum punya salinan. */
export function salinanKecil(path: string): string | null {
  if (unggahanBerukuran(path)) return versiUkuran(path, "sedang");
  const nama = path.split("/").at(-1);
  const kecil = path.startsWith("/grafis/sampul-komik/") ? `/grafis/sampul-komik/kecil/${nama}` : `/grafis/kecil/${nama}`;
  return path.startsWith("/grafis/") && existsSync(join(process.cwd(), "public", kecil)) ? versiIlustrasi(kecil) : null;
}

/** Ukuran asli dan salinannya untuk srcSet. Kosong bila tidak ada salinan. `lebar` hanya untuk gambar unggahan. */
export function srcSetTulisan(path: string, lebar?: number): string | undefined {
  if (unggahanBerukuran(path)) return lebar ? srcSetUnggahan(path, lebar) : undefined;
  const kecil = salinanKecil(path);
  return kecil ? `${kecil} 768w, ${versiIlustrasi(path)} 1200w` : undefined;
}
