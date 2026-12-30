"use client";

import dynamic from "next/dynamic";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";

// Baris yang hanya tampil di satu susunan ditandai kelasnya: br-sempit untuk satu kolom, br-luas untuk layar lebar.
const BARIS = [
  { nama: "Hujan", kelas: "br-sempit" },
  { nama: "Gelombang" },
  { nama: "Angin", kelas: "br-luas" },
  { nama: "Kualitas Udara" },
  { nama: "Feri Terakhir" },
];

// Isinya bergantung jam dan jaringan pengguna, jadi hanya dirender di klien. Sebelum itu tampil kerangka setinggi isinya
// (judul, tempat peta, dan nama keempat angka), supaya tulisan di bawahnya tidak terdorong.
const HariIni = dynamic(() => import("./HariIni"), {
  ssr: false,
  loading: () => (
    <section className="br-pertama br-ringkas" aria-labelledby="br-judul">
      <div className="br-hari">
        <h2 id="br-judul" className="mx-label">
          <span>Hari Ini di Batam</span>
          <TautanSelengkapnya href="/cuaca" tentang="Cuaca dan Laut" className="bch-aksi br-luas" />
        </h2>
      </div>
      <div className="br-langit br-luas">
        <div className="br-jawab">
          <p>Memuat radar</p>
        </div>
        <div className="br-peta-beranda" />
      </div>
      <div className="br-angka">
        <dl>
          {BARIS.map(({ nama, kelas }) => (
            <div key={nama} className={kelas} data-keadaan="memuat">
              <dt>{nama}</dt>
              <dd className="nilai">Memuat</dd>
              <dd className="ket">Memuat data</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 br-sempit">
          <TautanSelengkapnya href="/cuaca" tentang="Cuaca dan Laut" />
        </p>
      </div>
    </section>
  ),
});

export default function HariIniMuat() {
  return <HariIni />;
}
