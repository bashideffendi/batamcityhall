import Link from "next/link";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import type { BarisAgenda } from "@/features/konten/store";
import { artisRingkas, jangkarAcara, kartuTanggal } from "./susun";
import Tanggal from "./Tanggal";
import "./konser-beranda.css";

const JUMLAH = 4;

/** Konser terdekat di beranda (pemilik, 1 Jan 2027). Satu baris satu konser, dan seluruh barisnya membuka rinciannya di Things to Do. */
export default function KonserBeranda({ konser, hariIni }: { konser: BarisAgenda[]; hariIni: string }) {
  if (!konser.length) return null;
  return (
    <section className="mx-seksi mx-konser" aria-labelledby="mx-konser">
      <h2 id="mx-konser" className="mx-label">
        <span>Konser</span>
        <TautanSelengkapnya href="/things-to-do" tentang="Konser" />
      </h2>
      <ul>
        {konser.slice(0, JUMLAH).map((a) => (
          <li key={a.id}>
            <Link href={`/things-to-do#konser-${jangkarAcara(a.nama)}`} prefetch={false}>
              <Tanggal isi={kartuTanggal(a, hariIni)} nada="aksen" />
              <span className="isi">
                <b>{a.nama}</b>
                {a.artis && <span className="artis">{artisRingkas(a.artis)}</span>}
                <span>{a.lokasi}</span>
                <span>{[a.jam, a.harga].filter(Boolean).join(" \u00b7 ")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
