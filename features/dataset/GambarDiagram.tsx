import type { CSSProperties } from "react";
import type { Diagram } from "./diagram";

const lebar = (v: number, maks: number) => `${Math.round((v / maks) * 1000) / 10}%`;

/**
 * Diagram sederhana tanpa pustaka: daftar biasa yang angkanya tertulis, batangnya hiasan. `maks` memotong barisnya, dan
 * `warna` menggabungkan semua seri menjadi satu batang (dipakai di Data Pilihan).
 */
export default function GambarDiagram({
  isi,
  maks,
  warna,
  label,
}: {
  isi: Diagram;
  maks?: number;
  warna?: 1 | 2 | 3;
  label: string;
}) {
  const baris = isi.baris.map((b) => ({ ...b, jumlah: b.nilai.reduce((a, v) => a + v, 0) }));
  const puncak = Math.max(...baris.map((b) => b.jumlah));
  const satu = warna ?? isi.seri[0].warna;

  if (isi.bentuk === "kolom")
    return (
      <ol
        className="ds-kolom"
        aria-label={label}
        style={{ "--w": `var(--ds-w${satu})`, "--n": baris.length } as CSSProperties}
      >
        {baris.map((b) => (
          <li key={b.nama}>
            <div>
              <b>{b.teks}</b>
              <i aria-hidden="true" style={{ "--t": b.jumlah / puncak } as CSSProperties} />
            </div>
            <span>{b.nama}</span>
          </li>
        ))}
      </ol>
    );

  const ganda = !warna && isi.seri.length > 1;
  return (
    <>
      {ganda && (
        <ul className="ds-legenda">
          {isi.seri.map((s) => (
            <li key={s.nama}>
              <i aria-hidden="true" style={{ background: `var(--ds-w${s.warna})` }} />
              {s.nama}
            </li>
          ))}
        </ul>
      )}
      <ul className={ganda ? "ds-batang ds-batang-ganda" : "ds-batang"} aria-label={label}>
        {baris.slice(0, maks).map((b) => (
          <li key={b.nama}>
            <span>{b.nama}</span>
            <i aria-hidden="true">
              {(ganda ? b.nilai : [b.jumlah]).map(
                (v, k) =>
                  v > 0 && (
                    <u
                      key={k}
                      title={ganda ? `${isi.seri[k].nama}: ${v.toLocaleString("id-ID")}` : undefined}
                      style={{ width: lebar(v, puncak), background: `var(--ds-w${ganda ? isi.seri[k].warna : satu})` }}
                    />
                  ),
              )}
            </i>
            <b>{b.teks}</b>
          </li>
        ))}
      </ul>
    </>
  );
}
