// Salinan kecil gambar tulisan (768 px dan 384 px) dan infografik (540 px) buatan tools/grafis/kecil.py. Hanya di server.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { srcSetUnggahan, unggahanBerukuran, versiUkuran } from "./gambar-unggahan";
import { versiIlustrasi } from "./ilustrasi";

/** Alamat salinan kecilnya, atau null untuk gambar yang belum punya salinan. */
export function salinanKecil(path: string): string | null {
  if (unggahanBerukuran(path)) return versiUkuran(path, "sedang");
  const nama = path.split("/").at(-1);
  const map = ["/grafis/sampul-komik/", "/grafis/infografik/"].find((m) => path.startsWith(m)) ?? "/grafis/";
  const kecil = `${map}kecil/${nama}`;
  return path.startsWith("/grafis/") && existsSync(join(process.cwd(), "public", kecil)) ? versiIlustrasi(kecil) : null;
}

/** Salinan 384 px untuk gambar yang tampil selebar jempol sampai sepertiga halaman, atau null bila belum ada. */
export function salinanMini(path: string): string | null {
  const nama = path.match(/^\/grafis\/(?:sampul-komik\/|budaya\/)?([^/]+\.webp)$/)?.[1];
  const mini = `/grafis/mini/${nama}`;
  return nama && existsSync(join(process.cwd(), "public", mini)) ? versiIlustrasi(mini) : null;
}

/** Ukuran asli dan salinannya untuk srcSet. Kosong bila tidak ada salinan. `lebar` hanya untuk gambar unggahan. */
export function srcSetTulisan(path: string, lebar?: number): string | undefined {
  if (unggahanBerukuran(path)) return lebar ? srcSetUnggahan(path, lebar) : undefined;
  const kecil = salinanKecil(path);
  return kecil ? `${kecil} 768w, ${versiIlustrasi(path)} 1200w` : undefined;
}
