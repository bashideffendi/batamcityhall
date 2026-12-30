import { bagianDari } from "@/lib/site";

/**
 * Judul halaman bagian. Namanya sudah menyala di menu, jadi tidak ditulis sekali lagi di layar (pemilik, 30 Des 2026);
 * h1 tetap ada untuk pembaca layar dan mesin pencari. Keterangan hanya bila memuat fakta yang belum terlihat.
 */
export default function PembukaBagian({ id, lede, children }: { id: string; lede?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <>
      <h1 className="sr-only">{bagianDari(id).nama}</h1>
      {lede && <p className="bch-lede">{lede}</p>}
      {children}
    </>
  );
}
