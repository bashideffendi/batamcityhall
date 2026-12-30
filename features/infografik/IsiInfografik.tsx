import type { Infografik } from "./data";
import { tabelPoster } from "./sorotan";

/** Isi infografik sebagai teks: tabel untuk poster bawaan, uraian untuk gambar unggahan. */
export default function IsiInfografik({ i, id }: { i: Infografik; id?: string }) {
  if (!i.poster) return <p id={id}>{i.gambar?.deskripsi}</p>;
  const tabel = tabelPoster(i.poster);
  return (
    <div className="bch-table-wrap" id={id}>
      <table className="bch-table">
        <thead>
          <tr>
            {tabel.kepala.map((k) => (
              <th key={k} scope="col">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabel.baris.map((b) => (
            <tr key={b.join()}>
              {b.map((v, n) =>
                n === 0 ? (
                  <th key={n} scope="row">
                    {v}
                  </th>
                ) : (
                  <td key={n}>{v}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
