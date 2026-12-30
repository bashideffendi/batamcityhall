import Image from "next/image";
import "./ikon-komik.css";

/** Ikon sampai 64 px memakai salinan kecil 128 px, supaya daftar panjang tetap ringan. */
const BATAS_KECIL = 64;

export const alamatIkon = (nama: string, ukuran = 48) =>
  `/grafis/komik/${ukuran <= BATAS_KECIL ? "kecil/" : ""}${nama}.webp`;

/**
 * Ikon situs, gambar Codex yang dipotong dengan tools/grafis/potong-ikon.py. Selalu hiasan: maknanya harus tertulis di
 * sebelahnya. Mengganti gambarnya cukup mengganti berkas dengan nama yang sama.
 */
export default function IkonKomik({ nama, ukuran = 48, className }: { nama: string; ukuran?: number; className?: string }) {
  return (
    <Image
      className={className ? `ikon-komik ${className}` : "ikon-komik"}
      src={alamatIkon(nama, ukuran)}
      alt=""
      width={ukuran}
      height={ukuran}
      unoptimized
    />
  );
}
