import Link from "next/link";
import Remah from "@/components/site/Remah";
import { IkonLingkaran, KATEGORI_DIREKTORI } from "@/components/map/icons";
import poi from "@/data/osm/lapisan/poi.json";
import { kelengkapan } from "./angka";
import CatatanData from "./CatatanData";
import {
  barisKategori,
  jenisDiKategori,
  kaidahJudul,
  kelompokJenis,
  ledeKategori,
  slugKategori,
  tanggalIndonesia,
  type InfoKategori,
  type Jenis,
} from "./data";
import JelajahKategori from "./JelajahKategori";

/** Baris yang langsung tampil. Daftar yang hanya sedikit lebih panjang tampil semua, tanpa tombol untuk sisanya. */
const BARIS_AWAL = 24;
const BARIS_PENUH = 36;
const OSM = poi.daftar as Record<string, { nama: string; osm: string }[]>;
const samakan = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Nama dari OpenStreetMap untuk satu jenis, tanpa yang sudah ada di daftar. */
function namaOsm(kategori: string, jenis: string, sudah: Set<string>) {
  return Object.entries(OSM)
    .filter(([kunci]) => {
      const [k, s] = kunci.split("/");
      return k === slugKategori(kategori) && kelompokJenis(kategori, s).id === jenis;
    })
    .flatMap(([, isi]) => isi)
    .filter((t) => !sudah.has(samakan(t.nama)))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

/** Halaman kategori, dan halaman satu jenis di dalamnya. Keduanya satu tata letak, jadi pindah jenis hanya mengganti isi. */
export default function HalamanKategori({ k, jenis }: { k: InfoKategori; jenis?: Jenis }) {
  const slug = slugKategori(k.kategori);
  const semua = barisKategori(k.kategori);
  const baris = jenis ? semua.filter((b) => b.g === jenis.id) : semua;
  const ikon = KATEGORI_DIREKTORI.find((x) => x.nama === k.nama);
  const osm = jenis ? namaOsm(k.kategori, jenis.id, new Set(baris.map((b) => samakan(b.n)))) : [];
  const nama = kaidahJudul(jenis?.nama ?? k.nama);
  const lede = jenis ? `Ada ${baris.length.toLocaleString("id-ID")} tempat di Batam.` : ledeKategori(k, baris.length);

  return (
    <div className="bch-page">
      <Remah
        jejak={[
          { nama: "Layanan Warga", href: "/info" },
          { nama: "Direktori", href: "/info/direktori" },
          ...(jenis ? [{ nama: k.nama, href: `/info/direktori/${slug}` }] : []),
        ]}
        kini={nama}
      />
      <JelajahKategori
        slug={slug}
        namaKategori={k.nama}
        jenis={jenisDiKategori(k.kategori)}
        aktif={jenis?.id ?? null}
        awal={baris.length <= BARIS_PENUH ? baris : baris.slice(0, BARIS_AWAL)}
        total={baris.length}
        adaIgd={baris.some((b) => b.igd)}
        bertitik={baris.filter((b) => b.y != null).length}
        ikon={ikon && { glyph: ikon.glyph, warna: ikon.warna }}
        kepala={
          <>
            <div className="bch-judul-ikon">
              {ikon && <IkonLingkaran glyph={ikon.glyph} warna={ikon.warna} ukuran={76} />}
              <h1>{nama}</h1>
            </div>
            <p className="bch-lede">{lede.replace(/Ada ([\d.]+) tempat/, "Ada\u00a0$1\u00a0tempat")}</p>
          </>
        }
      >
        {k.kategori === "pertanahan_hukum" && (
          <p className="bch-catatan-halaman">
            Daftar PPAT dan notaris belum lengkap. Pastikan status praktiknya sebelum memakai jasanya.
          </p>
        )}
        {k.kategori === "kuliner" && (
          <p className="bch-catatan-halaman">
            Saringan dan panduan kuliner ada di <Link href="/makan">Tempat Makan</Link>.
          </p>
        )}
        {k.kategori === "kampung_tua" && (
          <p className="bch-catatan-halaman">Direktori ini hanya memuat nama, tanpa batas, luas, dan status lahan.</p>
        )}
        {!jenis &&
          kelengkapan(k.kategori).map((a) => (
            <p key={a.label} className="bch-catatan-halaman bch-kelengkapan">
              Baru {a.terdata} dari {a.nilai.toLocaleString("id-ID")} {a.label} terdata.
            </p>
          ))}
        {osm.length > 0 && (
          <section data-daftar-osm>
            <h2 className="bch-judul-seksi bch-judul-lepas">Nama Lain Menurut OpenStreetMap</h2>
            <p className="bch-note">
              Ada {osm.length} nama per {tanggalIndonesia(poi.ditarik)}, di luar hitungan direktori. Sebagian mungkin sudah
              tutup atau pindah.
            </p>
            <ul className="bch-osm-daftar mt-3">
              {osm.map((t) => (
                <li key={t.osm}>{t.nama}</li>
              ))}
            </ul>
          </section>
        )}
        <CatatanData />
      </JelajahKategori>
    </div>
  );
}
