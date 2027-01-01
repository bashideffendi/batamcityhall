import BarisTempat from "./BarisTempat";
import { barisTempat, labelTempat, type Place } from "./data";

/** Paling banyak satu label, dan hanya untuk keadaan yang mengubah cara membaca barisnya. */
export function DaftarLencana({ p }: { p: Parameters<typeof labelTempat>[0] }) {
  const isi = labelTempat(p);
  if (!isi.length) return null;
  return (
    <div className="bch-badges mt-2">
      {isi.map((l) => (
        <span key={l.teks} className="bch-badge" data-tone={l.nada}>
          {l.teks}
        </span>
      ))}
    </div>
  );
}

export default function KartuTempat({ p }: { p: Place }) {
  return <BarisTempat b={barisTempat(p)} tandaPeta />;
}
