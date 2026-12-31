import type { Metadata } from "next";
import KualitasUdara from "@/features/langit-laut/components/KualitasUdara";
import { KATEGORI_UDARA, rentangKategori } from "@/features/langit-laut/lib/udara";
import "@/features/langit-laut/papan.css";

export const metadata: Metadata = {
  title: "Kualitas Udara Batam Hari Ini",
  description: "Indeks kualitas udara (AQI) Batam saat ini dan 24 jam ke depan, dengan arti tiap angka.",
};

export default function KualitasUdaraHalaman() {
  return (
    <div className="bch-page">
      <h1 className="sr-only">Kualitas Udara</h1>
      <KualitasUdara />

      <section aria-labelledby="udara-arti" className="bch-seksi-rapat">
        <h2 id="udara-arti" className="bch-judul-seksi">
          Arti Angka
        </h2>
        <div className="bch-table-wrap">
          <table className="bch-table bch-tabel-tumpuk pc-arti-udara" role="table">
            <caption className="sr-only">Kategori AQI dan saran kegiatan</caption>
            <thead>
              <tr>
                <th scope="col">AQI</th>
                <th scope="col">Kategori</th>
                <th scope="col">Saran</th>
              </tr>
            </thead>
            <tbody>
              {KATEGORI_UDARA.map((k, i) => (
                <tr key={k.kode} role="row">
                  <td role="cell" data-label="AQI" className="bch-data">
                    {rentangKategori(i)}
                  </td>
                  <td role="cell" data-label="Kategori">
                    <span className="pc-warna-udara" data-kode={k.kode} aria-hidden="true" />
                    {k.label}
                  </td>
                  <td role="cell" data-label="Saran">
                    {k.saran}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pc-kecil">
          Angka ini perkiraan model komputer untuk wilayah selebar sekitar 45 km, bukan hasil alat ukur di Batam, dan
          diperbarui dua kali sehari. Skalanya mengikuti indeks AQI Amerika Serikat. Saran di atas berlaku umum. Orang
          dengan penyakit pernapasan atau jantung sebaiknya mengikuti anjuran dokter.
        </p>
      </section>
    </div>
  );
}
