import IkonKomik from "@/components/site/IkonKomik";
import type { BarisAgenda } from "@/features/konten/store";
import { jenisAgenda } from "./jenis";
import { jangkarAcara, kartuTanggal, tanggalLama } from "./susun";
import TautanAcara from "./TautanAcara";
import Tanggal from "./Tanggal";

/** Satu acara: kartu tanggal, nama, tempat, dan jenis. Sisanya terbuka saat diketuk. */
export default function BarisAcara({ a, hariIni, aksen, jangkar = "" }: { a: BarisAgenda; hariIni: string; aksen?: boolean; jangkar?: string }) {
  const jenis = jenisAgenda(a.jenis);
  const waktu = [a.jam, a.harga].filter(Boolean).join(" \u00b7 ");
  return (
    <details className="ttd-acara" id={jangkar + jangkarAcara(a.nama)} data-acara={a.id} data-batal={a.batal || undefined}>
      <summary>
        <Tanggal isi={kartuTanggal(a, hariIni)} nada={a.batal ? "batal" : tanggalLama(a, hariIni) ? "lama" : aksen ? "aksen" : undefined} />
        <span className="ttd-isi">
          <strong>{a.nama}</strong>
          <span>{a.lokasi}</span>
          <span className="ttd-jenis">
            <IkonKomik nama={jenis.ikon} ukuran={20} />
            {jenis.nama}
          </span>
        </span>
      </summary>
      <div className="ttd-rinci">
        {waktu && <p>{waktu}</p>}
        {a.artis && <p>{a.artis}</p>}
        {a.keterangan && <p>{a.keterangan}</p>}
        {a.penyelenggara && <p className="ttd-oleh">Penyelenggara {a.penyelenggara}</p>}
        <TautanAcara a={a} />
      </div>
    </details>
  );
}
