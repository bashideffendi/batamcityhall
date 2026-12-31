import Link from "next/link";
import type { BarisAgenda } from "@/features/konten/store";

/** Tautan ke luar untuk tiket atau info resmi, tautan ke dalam untuk lokasinya di direktori. */
export default function TautanAcara({ a }: { a: BarisAgenda }) {
  if (!a.tautan) return null;
  if (a.tautan.startsWith("/"))
    return (
      <Link className="ttd-tautan" href={a.tautan} prefetch={false} aria-label={`Lihat Lokasi ${a.nama}`}>
        Lihat Lokasi
      </Link>
    );
  const teks = a.jenis === "konser" ? "Info dan Tiket" : "Info Resmi";
  return (
    <a className="ttd-tautan" href={a.tautan} target="_blank" rel="noopener noreferrer" aria-label={`${teks} ${a.nama}`}>
      {teks}
    </a>
  );
}
