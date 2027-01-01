import type { Metadata } from "next";
import Link from "next/link";
import AkunResmi from "@/components/site/AkunResmi";

export const metadata: Metadata = {
  title: "Kolofon",
  description: "Penerbit, kontak, huruf, peta, grafis, dan kredit data Barelang.co.",
};

// Satu-satunya halaman yang memuat kredit data (PEDOMAN 2.9 dan 3.10). Ditulis sebagai teks, tanpa tautan.
const DATA = [
  "Radar hujan: Meteorological Service Singapore.",
  "Kondisi cuaca: National Environment Agency.",
  "Prakiraan gelombang dan cuaca: BMKG.",
  "Peta tinggi gelombang pilihan kedua: Copernicus Marine Service (Uni Eropa), model gelombang global 1/12 derajat.",
  "Peringatan dini cuaca dan gempa: BMKG.",
  "Kualitas udara: Open-Meteo (CC BY 4.0), dari model Copernicus Atmosphere Monitoring Service.",
  "Batas kecamatan: Badan Informasi Geospasial.",
  "Kamera lalu lintas: Pemerintah Kota Batam.",
  "Food court: BatamGems, Wikivoyage, Eatbook, Trip.com, Wanderlog, KepriOnline, Foursquare, dan TribunBatam.",
  "Sebagian tempat di Direktori: Google Maps.",
  "Data OpenStreetMap berlisensi ODbL.",
  "Citra satelit di peta Cari Tempat di Batam: EOxCloudless oleh EOX IT Services GmbH, memuat data Copernicus Sentinel 2025 yang diolah (CC BY-NC-SA 4.0).",
];

export default function Kolofon() {
  return (
    <div className="bch-page bch-baca">
      <h1>Kolofon</h1>

      <div className="bch-prose">
        <h2>Redaksi</h2>
        <p>
          Barelang.co diterbitkan secara independen oleh warga Batam. Redaksi bertanggung jawab atas seluruh isinya dan
          bekerja menurut <Link href="/standar-redaksi">Standar Redaksi</Link>. Kontak redaksi: <AkunResmi />.
        </p>

        <h2>Huruf</h2>
        <p>Newsreader dan Plus Jakarta Sans (SIL Open Font License).</p>

        <h2>Peta</h2>
        <p>Peta dasar dari kontributor OpenStreetMap, diolah dengan Protomaps dan MapLibre.</p>
        <p>
          Peta Bus Trans Batam mengikuti tata letak, bentuk pulau, dan sebagian nama halte dari Peta Bus Batam karya
          Farhan S. Fadhillah dengan kontribusi informasi Hazakura, akurat per 24 Oktober 2024, lisensi CC BY 4.0. Peta
          itu juga melengkapi urutan halte di halaman koridor. Gaya, warna, dan daftar halte November 2026 diubah untuk
          situs ini.
        </p>

        <h2>Grafis</h2>
        <p>
          Ikon, ilustrasi tulisan, hidangan, dan koleksi Kartu Pos dibuat dengan AI. Orang di dalam ilustrasi tulisan
          adalah tokoh rekaan.
        </p>
        <p>
          Peta isometrik Barelang di sampul beranda dibuat dengan AI dari data OpenStreetMap dan ditampilkan dengan
          OpenSeadragon. Tempat di Jelajahi Peta dari Google Maps; data kota dari HANG JEBAT (Disperkimtan), BP Batam,
          dan Satu Data Batam.
        </p>
        <p>
          Titik dan bentuk Tempat untuk Dilihat di Jelajahi Peta dari OpenStreetMap. Ringkasannya ditulis sendiri dari
          Wikipedia dan OpenStreetMap. Tombol Street View dan Google Maps membuka Google Maps.
        </p>
        <p>
          Garis rute Trans Batam di Jelajahi Peta: Koridor 1 dari relasi rute OpenStreetMap. Koridor lain
          disusun sendiri mengikuti jalan besar di OpenStreetMap; letak haltenya dari OpenStreetMap, penanda halte di Google
          Maps, dan pengecekan sendiri. Urutan halte per arah dari Peta Bus Batam karya Farhan S. Fadhillah (CC BY 4.0).
          Letak halte di lapangan bisa berbeda.
        </p>

        <h2>Data</h2>
        <ul>
          {DATA.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
