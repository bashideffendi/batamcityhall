import Link from "next/link";
import IkonKomik from "./IkonKomik";

export type Pintu = { href: string; nama: string; ket?: string; ikon?: string };

/** Kisi kotak ke halaman di dalam bagian: ikon besar, nama, dan satu fakta singkat. Di ponsel dua kolom. */
export default function KisiPintu({ isi, kolom = 3 }: { isi: Pintu[]; kolom?: 2 | 3 | 4 }) {
  return (
    <ul className="bch-pintu" data-kolom={kolom}>
      {isi.map((p) => (
        <li key={p.href}>
          <Link href={p.href} prefetch={false}>
            {p.ikon && <IkonKomik nama={p.ikon} ukuran={96} />}
            <span className="nama">{p.nama}</span>
            {p.ket && <span className="ket">{p.ket}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
