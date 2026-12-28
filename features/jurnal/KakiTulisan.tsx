import Link from "next/link";
import TautanKirim from "@/components/site/TautanKirim";
import { KIRIMAN_AKTIF } from "@/lib/site";
import type { BacaJuga } from "./data";

/** Penutup tulisan dan infografik: rujukan, cara melaporkan kekeliruan, lalu bacaan lain. */
export default function KakiTulisan({ rujukan, bacaan }: { rujukan?: string[]; bacaan: BacaJuga[] }) {
  return (
    <footer className="bch-tulisan-kaki">
      {/* Rujukan berupa teks tanpa tautan (PEDOMAN 2.9). */}
      {rujukan && rujukan.length > 0 && (
        <section className="bch-rujukan" aria-labelledby="rujukan">
          <h2 id="rujukan">Rujukan</h2>
          <ol>
            {rujukan.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </section>
      )}
      <p className="bch-tulisan-koreksi">
        Ada yang keliru?{" "}
        {KIRIMAN_AKTIF && (
          <>
            <TautanKirim href="/koreksi" prefetch={false}>
              Kirim Koreksi
            </TautanKirim>
            .{" "}
          </>
        )}
        Perbaikan dicatat di{" "}
        <Link href="/log-koreksi" prefetch={false}>
          Log Koreksi
        </Link>
        , dan cara kerja redaksi ada di{" "}
        <Link href="/standar-redaksi" prefetch={false}>
          Standar Redaksi
        </Link>
        .
      </p>
      {bacaan.length > 0 && (
        <nav className="bch-baca-juga" aria-labelledby="baca-juga">
          <h2 id="baca-juga">Baca Juga</h2>
          <ul>
            {bacaan.map((b) => (
              <li key={b.href}>
                <Link href={b.href} prefetch={false}>
                  <span className="jenis">{b.jenis}</span>
                  <span className="judul">{b.judul}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </footer>
  );
}
