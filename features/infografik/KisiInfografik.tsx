import Link from "next/link";
import { tanggalTulisan } from "@/features/jurnal/data";
import type { KartuInfografik } from "@/features/jurnal/susunan";
import Cuplikan from "./Cuplikan";
import "./infografik.css";

/** Kisi infografik. Yang dipakai di dalam tulisan membuka tulisannya. */
export default function KisiInfografik({
  kartu,
  ringkas = false,
  segera = 0,
}: {
  kartu: KartuInfografik[];
  ringkas?: boolean;
  segera?: number;
}) {
  return (
    <ul className="ig-kisi">
      {kartu.map((k, n) => (
        <li key={k.href}>
          <Link href={k.href} prefetch={false} className="ig-kartu">
            <Cuplikan i={k.i} segera={n < segera} />
            <span className="ig-kartu-teks">
              <span className="bch-kicker">{k.label}</span>
              <span className="ig-kartu-judul">{k.judul}</span>
              {!ringkas && <span className="ig-kartu-ringkas">{k.ringkasan}</span>}
              <span className="bch-data">{tanggalTulisan(k.tanggal)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
