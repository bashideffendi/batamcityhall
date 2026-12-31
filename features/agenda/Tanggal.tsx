import type { KartuTanggal } from "./susun";

/** Kartu tanggal. Ukuran angkanya mengikuti panjangnya, supaya "28\u201330" tetap satu baris. */
export default function Tanggal({ isi, nada }: { isi: KartuTanggal; nada?: "aksen" | "batal" }) {
  const p = isi.atas.length;
  return (
    <span className="ttd-tanggal" data-nada={nada} data-tanggal>
      <b data-ukuran={p > 5 ? "kecil" : p > 2 ? "sedang" : undefined}>{isi.atas}</b>
      {isi.tengah && <span>{isi.tengah}</span>}
      {isi.bawah && <small>{isi.bawah}</small>}
    </span>
  );
}
