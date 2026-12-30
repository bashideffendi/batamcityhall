import type { Metadata } from "next";
import KisiPintu from "@/components/site/KisiPintu";
import PembukaBagian from "@/components/site/PembukaBagian";
import DaftarTulisan from "@/features/jurnal/DaftarTulisan";
import { berinfografik } from "@/features/jurnal/susunan";
import { semuaInfografik, tulisanKelompok } from "@/features/konten/baca";

export const metadata: Metadata = {
  title: "Asal-Usul",
  description: "Asal-usul Batam: sejarah, kampung tua, nama jalan, budaya Melayu, dan kamus.",
};

export const revalidate = 300;

// Batam Dulu dan Sekarang disembunyikan sampai ada foto berizin (pedoman bagian 6).
const PINTU = [
  { href: "/cerita/sejarah", nama: "Sejarah Batam", ikon: "sejarah", ket: "Dari pulau pesisir sampai kota sejuta jiwa" },
  { href: "/cerita/kampung-tua", nama: "Kampung Tua", ikon: "kampung", ket: "Asal-usul dan penduduk awal" },
  { href: "/cerita/nama-jalan", nama: "Nama Jalan", ikon: "jalan", ket: "Siapa di balik nama jalan di Batam" },
  { href: "/cerita/budaya", nama: "Budaya Melayu", ikon: "budaya", ket: "Tradisi, busana, dan kuliner acara" },
  { href: "/cerita/kamus", nama: "Kamus", ikon: "kamus", ket: "Melayu Kepri dan bahasa sehari-hari Batam" },
  { href: "/cerita/angka", nama: "Batam dalam Angka", ikon: "angka", ket: "Penduduk, wisatawan, dan investasi" },
];

export default async function AsalUsul() {
  const [tulisan, infografik] = await Promise.all([tulisanKelompok("asal-usul"), semuaInfografik()]);
  return (
    <div className="bch-page">
      <PembukaBagian id="asal-usul" />
      <div className="bch-seksi-rapat">
        <KisiPintu isi={PINTU} />
      </div>
      {tulisan.length > 0 && (
        <section className="bch-seksi-rapat" aria-labelledby="au-tulisan">
          <h2 id="au-tulisan" className="bch-judul-seksi">
            Tulisan
          </h2>
          <DaftarTulisan tulisan={tulisan} berinfografik={berinfografik(infografik, tulisan)} />
        </section>
      )}
    </div>
  );
}
