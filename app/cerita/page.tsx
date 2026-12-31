import type { Metadata } from "next";
import KisiPintu from "@/components/site/KisiPintu";
import PembukaBagian from "@/components/site/PembukaBagian";

export const metadata: Metadata = {
  title: "Tentang Batam",
  description: "Sejarah Batam, kampung tua, nama jalan, budaya Melayu, dan kamus.",
};

// Batam Dulu dan Sekarang disembunyikan sampai ada foto berizin (pedoman bagian 6).
const PINTU = [
  { href: "/cerita/sejarah", nama: "Sejarah Batam", ikon: "sejarah", ket: "Dari pulau pesisir sampai kota sejuta jiwa" },
  { href: "/cerita/kampung-tua", nama: "Kampung Tua", ikon: "kampung", ket: "Asal-usul dan penduduk awal" },
  { href: "/cerita/nama-jalan", nama: "Nama Jalan", ikon: "jalan", ket: "Siapa di balik nama jalan di Batam" },
  { href: "/cerita/budaya", nama: "Budaya Melayu", ikon: "budaya", ket: "Tradisi, busana, dan kuliner acara" },
  { href: "/cerita/kamus", nama: "Kamus", ikon: "kamus", ket: "Melayu Kepri dan bahasa sehari-hari Batam" },
  { href: "/cerita/angka", nama: "Batam dalam Angka", ikon: "angka", ket: "Penduduk, wisatawan, dan investasi" },
];

/** Pintu ke semua halaman tentang Batam. Tidak ada di menu sejak 31 Des 2026, karena isinya sudah menjadi menu sendiri; alamatnya tetap jalan. */
export default function TentangBatam() {
  return (
    <div className="bch-page">
      <PembukaBagian id="sejarah" />
      <div className="bch-seksi-rapat">
        <KisiPintu isi={PINTU} />
      </div>
    </div>
  );
}
