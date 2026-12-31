import type { Metadata } from "next";
import Link from "next/link";
import IkonKomik from "@/components/site/IkonKomik";
import PembukaBagian from "@/components/site/PembukaBagian";
import CariDataset from "@/features/dataset/CariDataset";
import { dataPilihan, DATASET, IKON_TEMA, PENYEDIA, TEMA } from "@/features/dataset/data";
import GambarDiagram from "@/features/dataset/GambarDiagram";
import "@/features/dataset/dataset.css";

export const metadata: Metadata = {
  title: "Dataset Kota Batam",
  description: `${DATASET.length} dataset tentang Kota Batam dari lima portal data, dikumpulkan di satu tempat.`,
};

const BARIS_PILIHAN = 6;

function AsalData() {
  return (
    <section className="ds-asal" aria-labelledby="ds-asal-judul">
      <h2 id="ds-asal-judul">Asal Data</h2>
      <ul className="ds-batang ds-batang-asal">
        {PENYEDIA.map((p) => (
          <li key={p.nama}>
            <span>{p.nama}</span>
            <i aria-hidden="true">
              <u style={{ width: `${Math.max(2, (p.jumlah / PENYEDIA[0].jumlah) * 100)}%` }} />
            </i>
            <b>{p.jumlah.toLocaleString("id-ID")}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function HalamanDataset() {
  return (
    <div className="bch-page">
      <PembukaBagian id="dataset" />
      <CariDataset jumlah={DATASET.length.toLocaleString("id-ID")} asal={<AsalData />}>
        <section aria-labelledby="ds-tema-judul">
          <h2 id="ds-tema-judul" className="bch-judul-seksi">
            Menurut Tema
          </h2>
          <ul className="ds-tema">
            {TEMA.map((t) => (
              <li key={t.id}>
                <Link href={`/dataset/tema/${t.id}`}>
                  <IkonKomik nama={IKON_TEMA[t.id]} ukuran={60} />
                  <span>
                    <b>{t.nama}</b>
                    <small>{t.jumlah.toLocaleString("id-ID")} dataset</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ds-pilihan-judul">
          <h2 id="ds-pilihan-judul" className="bch-judul-seksi">
            Data Pilihan
          </h2>
          <div className="ds-pilihan">
            {dataPilihan().map((c) => (
              <article key={c.slug}>
                <h3>{c.judul}</h3>
                <p>{c.diagram.keterangan}</p>
                <GambarDiagram
                  isi={c.diagram}
                  maks={BARIS_PILIHAN}
                  warna={c.warna}
                  label={`${c.judul}, ${c.diagram.keterangan}`}
                />
                <Link href={`/dataset/${c.slug}`} prefetch={false}>
                  {c.satuan ? `Lihat ${c.diagram.baris.length} ${c.satuan}` : "Lihat Datanya"} →
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="ds-tentang-judul" className="ds-akhir">
          <h2 id="ds-tentang-judul" className="bch-judul-seksi">
            Tentang Data Ini
          </h2>
          <div className="ds-tentang">
            <p>
              <b>Angkanya apa adanya.</b> Judul, angka, dan nama kolom sama dengan di penyedianya. Catatan kualitas ada
              di halaman tiap dataset.
            </p>
            <p>
              <b>Baru bisa dilihat.</b> Penyedia tidak menyatakan lisensi pakai ulang, jadi berkas lengkapnya belum bisa
              diunduh dari sini.
            </p>
            <p>
              <b>Ada yang tidak dikumpulkan.</b> Data pribadi, data pajak, dan data penertiban warga tidak ikut. Caranya
              ada di <Link href="/standar-redaksi">Standar Redaksi</Link>.
            </p>
          </div>
        </section>
      </CariDataset>
    </div>
  );
}
