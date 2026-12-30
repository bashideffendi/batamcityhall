import IkonKomik from "@/components/site/IkonKomik";
import type { ForecastResponse } from "@/features/langit-laut/lib/api-types";
import { ikonCuaca, malamWib } from "@/features/langit-laut/lib/ikon-cuaca";
import type { ForecastStripView } from "@/features/langit-laut/lib/status";

const hariWib = (ms: number) => new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);

/** Prakiraan tiap 3 jam sebagai deret gambar. */
export default function StripPrakiraan({ fc, tiles, now }: { fc: ForecastResponse | null; tiles: ForecastStripView; now: number }) {
  return (
    <section aria-labelledby="cu-prakiraan">
      <h2 id="cu-prakiraan" className="bch-judul-seksi">Prakiraan Cuaca Batam Kota</h2>
      {tiles.slots.length > 0 ? (
        <ol className="pc-strip">
          {tiles.slots.map((s, i) => {
            const ms = Date.parse(s.utc);
            const besok = hariWib(ms) !== hariWib(now) && (i === 0 || hariWib(Date.parse(tiles.slots[i - 1].utc)) === hariWib(now));
            return (
              <li key={s.utc}>
                <span className="jam">
                  {s.time}
                  {besok && <small>besok</small>}
                </span>
                <IkonKomik nama={ikonCuaca(s.desc, malamWib(ms))} ukuran={64} />
                {s.t !== null && <b>{s.t}°</b>}
                <span className="ket">{s.desc}</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p>{tiles.note ?? (fc ? "Prakiraan cuaca belum diperbarui." : "Memuat data")}</p>
      )}
    </section>
  );
}
