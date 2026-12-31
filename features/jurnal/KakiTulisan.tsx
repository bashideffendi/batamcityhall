import Link from "next/link";
import AkunResmi from "@/components/site/AkunResmi";
import TautanKirim from "@/components/site/TautanKirim";
import TombolBagikan from "@/components/site/TombolBagikan";
import { sampulBacaan } from "./sampul-bacaan";
import { KIRIMAN_AKTIF } from "@/lib/site";
import type { BacaJuga } from "./data";

/** Penutup tulisan dan infografik: tombol Bagikan, rujukan, cara melaporkan kekeliruan, lalu bacaan lain. */
export default function KakiTulisan({ judul, rujukan, bacaan }: { judul: string; rujukan?: string[]; bacaan: BacaJuga[] }) {
  return (
    <footer className="bch-tulisan-kaki">
      <p className="bch-tulisan-bagikan">
        <TombolBagikan judul={judul} />
      </p>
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
            </TautanKirim>{" "}
            atau kirim{" "}
          </>
        )}
        {!KIRIMAN_AKTIF && "Kirim "}pesan ke <AkunResmi />.{" "}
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
            {bacaan.map((b) => {
              const sampul = sampulBacaan(b);
              return (
                <li key={b.href}>
                  <Link href={b.href} prefetch={false}>
                    <span className="gambar" data-ikon={sampul.ikon || undefined}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- salinan kecilnya sudah disiapkan */}
                      <img src={sampul.src} alt="" width={384} height={256} loading="lazy" decoding="async" />
                    </span>
                    <span className="teks">
                      <span className="jenis">{b.jenis}</span>
                      <span className="judul">{b.judul}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </footer>
  );
}
