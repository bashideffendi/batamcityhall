import type { Metadata } from "next";
import PembukaBagian from "@/components/site/PembukaBagian";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import KisiInfografik from "@/features/infografik/KisiInfografik";
import DaftarTulisan, { KartuTulisan } from "@/features/jurnal/DaftarTulisan";
import NavRubrik from "@/features/jurnal/NavRubrik";
import { berinfografik, kartuInfografik, MIN_BARIS, susunJurnal } from "@/features/jurnal/susunan";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";

export const metadata: Metadata = {
  title: "Jurnal",
  description: "Berita, telaah, sejarah, cerita kota, kuliner, dan opini tentang Batam.",
};

export const revalidate = 300;

export default async function Jurnal() {
  const [tulisan, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  const { terbaru, baris, lain } = susunJurnal(tulisan);
  const kartu = kartuInfografik(infografik, tulisan).slice(0, MIN_BARIS);
  const dengan = berinfografik(infografik, tulisan);
  return (
    <div className="bch-page">
      <PembukaBagian id="jurnal" />
      <NavRubrik rubrik={baris.map((b) => b.rubrik)} />
      <DaftarTulisan tulisan={terbaru} berinfografik={dengan} segera />

      {baris.map(({ rubrik, tulisan: isi }) => (
        <section key={rubrik.id} className="jd-baris" aria-labelledby={`rubrik-${rubrik.id}`}>
          <div className="jd-kepala">
            <h2 id={`rubrik-${rubrik.id}`}>{rubrik.nama}</h2>
            <p>{rubrik.ket}</p>
            <TautanSelengkapnya href={`/jurnal/rubrik/${rubrik.id}`} tentang={rubrik.nama} />
          </div>
          <KartuTulisan tulisan={isi} berinfografik={dengan} />
        </section>
      ))}

      {kartu.length > 0 && (
        <section className="jd-baris" aria-labelledby="rubrik-infografik">
          <div className="jd-kepala">
            <h2 id="rubrik-infografik">Infografik</h2>
            <p>Data Batam dalam satu gambar</p>
            <TautanSelengkapnya href="/infografik" tentang="Infografik" />
          </div>
          <KisiInfografik kartu={kartu} ringkas />
        </section>
      )}

      {lain.length > 0 && (
        <section className="jd-lain" aria-labelledby="tulisan-lain">
          <h2 id="tulisan-lain" className="bch-judul-seksi">
            Tulisan Lain
          </h2>
          <DaftarTulisan tulisan={lain} berinfografik={dengan} />
        </section>
      )}
    </div>
  );
}
