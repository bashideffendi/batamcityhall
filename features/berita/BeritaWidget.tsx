"use client";

import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import "./berita.css";
import { useBerita, waktuCuplikan } from "./klien";

const JUMLAH = 5;

// Dimuat lewat klien supaya beranda tetap statis. Gagal cukup satu kalimat pendek dan langkah berikutnya.
export default function BeritaWidget({ judul = "Dari Media Lain" }: { judul?: string }) {
  const keadaan = useBerita();
  const item = keadaan.fase === "siap" ? keadaan.data.item.slice(0, JUMLAH) : [];
  return (
    <section className="bch-berita-widget br-modul" aria-labelledby="berita-terbaru" data-fase={keadaan.fase}>
      <h2 id="berita-terbaru">{judul}</h2>
      {keadaan.fase === "memuat" && <p className="bch-berita-pesan">Memuat data</p>}
      {keadaan.fase === "gagal" && <p className="bch-berita-pesan">Berita tidak dapat dimuat. Coba muat ulang sebentar lagi.</p>}
      {keadaan.fase === "siap" && !item.length && (
        <p className="bch-berita-pesan">Belum ada berita baru hari ini.</p>
      )}
      {item.length > 0 && (
        <ol className="bch-berita-daftar">
          {item.map((b) => (
            <li key={b.tautan}>
              <a href={b.tautan} target="_blank" rel="noopener noreferrer">
                {b.judul}
              </a>
              <span className="bch-berita-meta">
                {b.sumber}
                {b.waktu && ` · ${waktuCuplikan(b.waktu)}`}
              </span>
            </li>
          ))}
        </ol>
      )}
      <TautanSelengkapnya href="/berita" tentang="Dari Media Lain" className="bch-aksi br-selengkapnya" />
    </section>
  );
}
