import Link from "next/link";
import { salinanKecil } from "@/lib/gambar-kecil";
import type { Infografik } from "./data";
import "./infografik.css";
import { lebarSebaris } from "./jajar";

export type KartuPoster = { i: Infografik; href: string; judul: string; label?: string; tanggal?: string };

/**
 * Deretan infografik utuh. Posternya panjang dan tingginya berbeda-beda, jadi lebarnya yang menyesuaikan: semua poster
 * sebaris sama tinggi, tidak ada yang dipotong (pemilik, 30 Des 2026: "tanpa kepotong, lonjong gapapa").
 */
export default function JajarPoster({ kartu, segera = 0 }: { kartu: KartuPoster[]; segera?: number }) {
  const rasio = kartu.map((k) => k.i.gambar.w / k.i.gambar.h);
  const [empat, dua] = [lebarSebaris(rasio, 4), lebarSebaris(rasio, 2)];
  return (
    <ul className="ig-jajar">
      {kartu.map((k, n) => (
        <li key={k.href} style={{ "--empat": empat[n], "--dua": dua[n] } as React.CSSProperties}>
          <Link href={k.href} prefetch={false} className="ig-kartu">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={salinanKecil(k.i.gambar.src) ?? k.i.gambar.src}
              alt=""
              width={k.i.gambar.w}
              height={k.i.gambar.h}
              loading={n < segera ? "eager" : "lazy"}
            />
            {k.label && <span className="bch-kicker">{k.label}</span>}
            <span className="ig-kartu-judul">{k.judul}</span>
            {k.tanggal && <span className="bch-data">{k.tanggal}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
