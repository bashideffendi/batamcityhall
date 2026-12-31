import type { BarisAgenda } from "@/features/konten/store";
import { barisArtis, jangkarAcara, kartuTanggal } from "./susun";
import TautanAcara from "./TautanAcara";
import Tanggal from "./Tanggal";

/** Konser yang akan datang, paling atas dan paling menonjol (pemilik, 31 Des 2026). Namanya artis lebih dulu. */
export default function Konser({ konser, hariIni }: { konser: BarisAgenda[]; hariIni: string }) {
  if (!konser.length) return null;
  return (
    <section aria-labelledby="ttd-konser" className="bch-seksi-rapat ttd-konser">
      <h2 id="ttd-konser">Konser</h2>
      <ul>
        {konser.map((a) => (
          <li key={a.id} id={`konser-${jangkarAcara(a.nama)}`} data-agenda={a.id}>
            <Tanggal isi={kartuTanggal(a, hariIni)} nada="aksen" />
            <div>
              <h3>{a.nama}</h3>
              {a.artis ? (
                barisArtis(a.artis).map((b) => (
                  <p key={b.nama[0]} className="ttd-artis">
                    {b.hari && <small>{b.hari}</small>}
                    {/* Titiknya ikut nama di depannya, tidak pernah mengawali baris. */}
                    {b.nama.join("\u00a0\u00b7 ")}
                  </p>
                ))
              ) : (
                <p className="ttd-menyusul">Artis belum diumumkan</p>
              )}
              {a.keterangan && <p className="ttd-menyusul">{a.keterangan}</p>}
            </div>
            <div className="ttd-info">
              <p>{a.lokasi}</p>
              <p>{[a.jam, a.harga].filter(Boolean).join(" \u00b7 ")}</p>
              <TautanAcara a={a} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
