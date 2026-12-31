import type { Metadata } from "next";
import JsonLd from "@/components/site/JsonLd";
import KisiPintu from "@/components/site/KisiPintu";
import PembukaBagian from "@/components/site/PembukaBagian";
import BarisAcara from "@/features/agenda/BarisAcara";
import Kalender from "@/features/agenda/Kalender";
import Konser from "@/features/agenda/Konser";
import { slugKategori, tempatDiKategori } from "@/features/direktori/data";
import { agendaBelumLewat, hariIniWib, semuaAgenda } from "@/features/konten/baca";
import { acara, grafLd } from "@/lib/data-terstruktur";
import "@/features/agenda/agenda.css";

export const metadata: Metadata = {
  title: "Things to Do di Batam: Konser, Festival, dan Acara",
  description: "Konser, festival, dan acara di Batam sepanjang tahun, dan tempat untuk dikunjungi.",
};

const TEMPAT = [
  { kategori: "wisata", nama: "Wisata", ikon: "pantai" },
  { kategori: "ruang_publik", nama: "Ruang Publik", ikon: "taman" },
  { kategori: "budaya", nama: "Museum dan Budaya", ikon: "museum" },
  { kategori: "landmark", nama: "Penanda Kota", ikon: "penanda" },
  { kategori: "olahraga", nama: "Olahraga", ikon: "olahraga" },
  { kategori: "belanja", nama: "Belanja", ikon: "belanja" },
] as const;

export const revalidate = 300;

export default async function ThingsToDo() {
  const hariIni = hariIniWib();
  const agenda = await semuaAgenda();
  const mendatang = agendaBelumLewat(agenda, hariIni);
  const terdekat = mendatang.filter((a) => a.jenis !== "konser");
  const bertanggal = mendatang.flatMap((a) => (a.mulai ? [acara({ ...a, mulai: a.mulai })] : []));
  return (
    <div className="bch-page">
      {bertanggal.length > 0 && <JsonLd data={grafLd(...bertanggal)} />}
      <PembukaBagian id="kegiatan" />

      <Konser konser={mendatang.filter((a) => a.jenis === "konser")} hariIni={hariIni} />

      {terdekat.length > 0 && (
        <section aria-labelledby="ttd-terdekat" className="bch-seksi-rapat">
          <h2 id="ttd-terdekat" className="bch-judul-seksi">
            Acara Terdekat
          </h2>
          <ul className="ttd-terdekat">
            {terdekat.map((a) => (
              <li key={a.id} data-agenda={a.id}>
                <BarisAcara a={a} hariIni={hariIni} aksen jangkar="terdekat-" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="ttd-tempat" className="bch-seksi-rapat">
        <h2 id="ttd-tempat" className="bch-judul-seksi">
          Tempat untuk Dikunjungi
        </h2>
        <KisiPintu
          isi={TEMPAT.map((t) => ({
            href: `/info/direktori/${slugKategori(t.kategori)}`,
            nama: t.nama,
            ikon: t.ikon,
            ket: `${tempatDiKategori(t.kategori).length.toLocaleString("id-ID")} tempat`,
          }))}
        />
      </section>

      <section aria-labelledby="ttd-acara" className="bch-seksi-rapat">
        <h2 id="ttd-acara" className="bch-judul-seksi">
          Acara Sepanjang Tahun
        </h2>
        <Kalender agenda={agenda} hariIni={hariIni} />
      </section>
    </div>
  );
}
