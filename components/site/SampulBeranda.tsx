import type { CSSProperties } from "react";
import PetaSampul from "@/components/site/PetaSampul";
import { PETA_SAMPUL } from "@/lib/peta-sampul";
import "./sampul.css";

// Gambar sampul = Batam, Rempang, dan Galang dari peta isometrik Barelang (sama dengan bingkai di lib/peta-sampul.ts),
// dibuat tools/grafis/sampul.mjs dari ubin level 12. Tampil utuh (object-fit: contain) di laptop dan HP; sisanya laut.
// Gambar harus dibuat ulang tiap VERSI peta berganti, supaya lautnya sama dengan latar dan isinya sama dengan peta.
// HP tidak memuat peta interaktif sampai Jelajahi Peta ditekan; lebar 800 untuk HP biasa (20 Des 2026).
const LEBAR = [800, 1280, 1920, 2560];
const srcset = (nama: string, lebar: number[]) => lebar.map((w) => `/grafis/sampul/${nama}-${w}.webp ${w}w`).join(", ");

/**
 * Peta isometrik di puncak beranda, tepat di bawah menu dan selebar layar (pemilik, 30 Des 2026: petanya tetap di atas).
 * Tingginya dibatasi supaya judul tulisan utama sudah terlihat di layar pertama.
 */
export default function SampulBeranda() {
  return (
    <>
      <a href="#isi-beranda" className="sr-only-focusable">
        Lewati peta
      </a>
      <section
        className="bch-sampul"
        aria-labelledby="sampul-judul"
        style={{ "--bch-peta-laut": PETA_SAMPUL.latar } as CSSProperties}
      >
        <picture>
          {/* Gambar sudah diolah tools/grafis/sampul.mjs dan dipilih lewat <picture>, jadi tidak lewat next/image. */}
          <img
            src="/grafis/sampul/barelang-tembus-1920.webp"
            srcSet={srcset("barelang-tembus", LEBAR)}
            sizes="(min-width: 1024px) 84vh, 100vw"
            width={1920}
            height={1285}
            alt="Peta isometrik Batam, Rempang, dan Galang yang berderet dari barat laut ke tenggara, dikelilingi laut"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        {/* Peta interaktif di atas gambar sampul; muncul setelah ubinnya selesai digambar. */}
        <PetaSampul />
        <h2 id="sampul-judul" className="bch-sampul-judul">
          Isometric Batam
        </h2>
        {/* Atribusi OpenStreetMap wajib (ODbL). Keterangan AI dan sumber lain di Kolofon (pemilik 11 Nov 2026). */}
        <p className="bch-sampul-atribusi">
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
            © OpenStreetMap
          </a>
        </p>
      </section>
    </>
  );
}
