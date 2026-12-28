"use client";

import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import "./berita.css";
import ItemBerita from "./ItemBerita";
import { useBerita, waktuCuplikan } from "./klien";
import { kelompokTopik } from "./topik";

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
      {/* Lima judul terbaru, dikelompokkan per topik. Topik dengan berita terbaru di atas. */}
      {kelompokTopik(item, "terbaru").map((t) => (
        <div key={t.id} className="bch-berita-topik" data-topik={t.id}>
          <h3>{t.nama}</h3>
          <ul className="bch-berita-daftar">
            {t.item.map((b) => (
              <ItemBerita key={b.tautan} berita={b} waktu={waktuCuplikan} />
            ))}
          </ul>
        </div>
      ))}
      <TautanSelengkapnya href="/berita" tentang="Dari Media Lain" className="bch-aksi br-selengkapnya" />
    </section>
  );
}
