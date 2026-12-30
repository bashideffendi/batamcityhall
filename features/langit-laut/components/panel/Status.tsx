import type { ReactNode } from "react";
import IkonKomik from "@/components/site/IkonKomik";
import type { Latar } from "@/features/langit-laut/lib/ikon-cuaca";

/** Kartu jawaban: gambar besar, satu kalimat data (PEDOMAN 3.11), dan satu baris waktu. Warnanya mengikuti keadaan. */
export function KartuJawaban({
  ikon,
  latar,
  kalimat,
  baris,
  nada,
  onRetry,
  children,
}: {
  ikon: string;
  latar: Latar;
  kalimat: string;
  baris: string;
  nada?: "ok" | "caution" | "danger";
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="pc-kartu" data-latar={latar}>
      <IkonKomik nama={ikon} ukuran={112} className="pc-kartu-ikon" />
      <div className="pc-kartu-isi">
        <p className="answer" tabIndex={-1}>
          {kalimat}
        </p>
        {(baris || onRetry) && (
          <p className="pc-kartu-waktu">
            {baris && <span className={nada ? "pc-tanda" : undefined} data-nada={nada}>{baris}</span>}
            {onRetry && (
              <button type="button" className="bch-tautan-tombol" onClick={onRetry}>
                Muat Ulang
              </button>
            )}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
