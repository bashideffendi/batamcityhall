import type { Metadata } from "next";
import DaftarBerita from "@/features/berita/DaftarBerita";
import DaftarTulisan from "@/features/jurnal/DaftarTulisan";
import { berinfografik } from "@/features/jurnal/susunan";
import { semuaInfografik, tulisanKelompok } from "@/features/konten/baca";
import "@/features/berita/berita.css";

export const metadata: Metadata = {
  title: "Berita Batam Hari Ini",
  description: "Berita Batam dari Barelang.co dan judul terbaru dari media lokal, dikelompokkan per topik.",
};

export const revalidate = 300;

export default async function HalamanBerita() {
  const [tulisan, infografik] = await Promise.all([tulisanKelompok("berita"), semuaInfografik()]);
  return (
    <div className="bch-page">
      <h1 className="sr-only">Berita</h1>
      {/* Selama belum ada berita sendiri, halaman ini langsung berisi judul dari media lain. */}
      {tulisan.length > 0 && <DaftarTulisan tulisan={tulisan} berinfografik={berinfografik(infografik, tulisan)} />}
      <section className="bch-seksi-rapat" aria-labelledby="media-lain">
        <h2 id="media-lain" className="bch-judul-seksi">
          Dari Media Lain
        </h2>
        <p className="bch-lede">Tautan ke media lain. Barelang.co tidak menulis berita ini.</p>
        <DaftarBerita />
      </section>
    </div>
  );
}
