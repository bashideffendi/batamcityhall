import type { Metadata } from "next";
import { salinanKecil, salinanMini } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import Form from "next/form";
import IkonKomik from "@/components/site/IkonKomik";
import Link from "next/link";
import { preload } from "react-dom";
import JsonLd from "@/components/site/JsonLd";
import SampulBeranda from "@/components/site/SampulBeranda";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import { daftarKata } from "@/features/budaya/data";
import HariIniMuat from "@/features/hari-ini/HariIniMuat";
import { ringkasKata } from "@/features/hari-ini/kata-hari-ini";
import ModulKata from "@/features/hari-ini/ModulKata";
import { pilihUtama } from "@/features/hari-ini/pilih-utama";
import UtamaBerganti from "@/features/hari-ini/UtamaBerganti";
import { BATAS_SATU_KOLOM, GAMBAR_DESKTOP } from "@/features/hari-ini/peta-dasar";
import JajarPoster from "@/features/infografik/JajarPoster";
import { BarisTulisan, KartuTulisan } from "@/features/jurnal/DaftarTulisan";
import { tanggalKartu, type Tulisan } from "@/features/jurnal/data";
import { agendaMendatang, hariIniWib, semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { MAPPED_CAMS } from "@/features/langit-laut/lib/cctv";
import MakanSekarang, { type TempatRingkas } from "@/features/makan/components/MakanSekarang";
import { areaMap, categoryMap, places } from "@/features/makan/lib/data";
import { hargaRingkas } from "@/features/makan/lib/format";
import { grafisHidanganKecil } from "@/features/makan/lib/hidangan";
import { urutkan } from "@/features/makan/lib/saring";
import PetaMuat from "@/features/peta/PetaMuat";
import { BABAK } from "@/features/sejarah/babak";
import { grafLd, organisasi, situsWeb } from "@/lib/data-terstruktur";
import KonserBeranda from "@/features/agenda/KonserBeranda";
import { jangkarAcara, tanggalSebaris } from "@/features/agenda/susun";
import { diKelompok, type Kelompok } from "@/lib/rubrik";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import "@/features/hari-ini/beranda.css";
import "@/features/hari-ini/media.css";
import "@/features/infografik/infografik.css";

// Tanda pemilik situs untuk Google Search Console. Bukan rahasia dan bukan pelacak. Bila dihapus, verifikasinya gugur.
export const metadata: Metadata = { verification: { google: "D5ooZCsKyMJZ5mPAkjXVENFu1Ry3anLF_3irB77jZ0I" } };

// Jumlah dihitung dari data saat build (PEDOMAN 5.3).

// Jelajahi Batam: tujuh pintasan bagian, pilihan pemilik 9 Desember 2026. Ikonnya sama dengan yang
// dipakai halaman tujuannya.
const JELAJAHI = [
  { href: "/cuaca/hujan", nama: "Radar Hujan", ket: "Per Kecamatan", ikon: "radar" },
  { href: "/cuaca/gelombang", nama: "Tinggi Gelombang", ket: "Perairan Batam", ikon: "gelombang" },
  { href: "/cctv", nama: "CCTV", ket: `${MAPPED_CAMS.length} Kamera`, ikon: "cctv" },
  { href: "/jalan", nama: "Transportasi", ket: "Bus, Feri, Pompong", ikon: "bus" },
  { href: "/makan", nama: "Tempat Makan", ket: `${places.length} Tempat`, ikon: "makan" },
  { href: "/things-to-do", nama: "Things to Do", ket: "Acara dan Tempat", ikon: "acara" },
  { href: "/info", nama: "Layanan Warga", ket: "Direktori", ikon: "dokumen" },
];

/** Daftar Terbaru di bawah tulisan utama: dua kolom, tiga baris. */
const JUMLAH_TERBARU = 6;
const JUMLAH_INFOGRAFIK = 4;
/** Kartu dalam satu deret di bagian per rubrik. */
const SEDERET = 3;

/** Paling banyak `deret` baris kartu, dan hanya baris yang penuh. Kurang dari satu baris berarti bagiannya tidak tampil. */
const barisPenuh = (sisa: Tulisan[], kelompok: Kelompok, deret: number) => {
  const isi = sisa.filter((t) => diKelompok(t.rubrik, kelompok));
  return isi.slice(0, Math.min(deret, Math.floor(isi.length / SEDERET)) * SEDERET);
};
/** Gambar lima bab pertama di beranda. Di halaman Sejarah sendiri bab memakai peta dan bagan (GambarBabak.tsx). */
const GAMBAR_SERI = [
  "/grafis/cerita-nongsa.webp",
  "/grafis/cerita-bata-batam.webp",
  "/grafis/cerita-pertamina-1969.webp",
  "/grafis/cerita-landasan-hang-nadim.webp",
  "/grafis/cerita-waduk-duriangkang.webp",
];
const SERI = BABAK.slice(0, GAMBAR_SERI.length).map((b, n) => ({
  id: b.id,
  tahun: b.jejak.tahun,
  judul: b.judul,
  gambar: salinanKecil(GAMBAR_SERI[n]) ?? versiIlustrasi(GAMBAR_SERI[n]),
  mini: salinanMini(GAMBAR_SERI[n]),
}));
const KATA = daftarKata().map(ringkasKata);

// Hanya tempat yang jam bukanya diketahui, pilihan kurator lebih dulu. Yang tampil dipilih di peramban menurut jam WIB.
const MAKAN: TempatRingkas[] = urutkan(places, "featured", null)
  .filter((p) => p.hours)
  .map((p) => ({
    id: p.id,
    nama: p.name,
    hidangan: categoryMap[p.category]?.name_id ?? "",
    kawasan: areaMap[p.area]?.name ?? "",
    jam: p.hours,
    harga: hargaRingkas(p.price_idr),
    gambar: versiIlustrasi(grafisHidanganKecil(p.category)),
  }));

export const revalidate = 300;

/** Satu bagian berisi kartu tulisan satu kelompok rubrik. */
function SeksiTulisan({ id, nama, href, tulisan }: { id: string; nama: string; href: string; tulisan: Tulisan[] }) {
  if (!tulisan.length) return null;
  return (
    <section className="mx-seksi" aria-labelledby={id}>
      <h2 id={id} className="mx-label">
        <span>{nama}</span>
        <TautanSelengkapnya href={href} tentang={nama} />
      </h2>
      <ul className="jd-daftar">
        {tulisan.map((t, n) => (
          <li key={t.slug}>
            <KartuTulisan t={t} pertama={n === 0} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// Susunan ala media (30 Des 2026): peta Batam di puncak, lima tulisan utama yang berganti-ganti (1 Jan 2027) berdampingan
// dengan Hari Ini di Batam dan peta radarnya, daftar Terbaru, konser terdekat (1 Jan 2027), lalu satu bagian per rubrik.
// Isinya tulisan sendiri; judul dari media lain hanya ada di halaman Berita (pemilik, 30 Des 2026). Tulisan yang sudah
// tampil di atas tidak diulang di bawahnya. Urutan di sini adalah urutan ponsel dan pembaca layar. Desktop menatanya dalam
// 12 kolom lewat features/hari-ini/media.css.
export default async function Beranda() {
  // Peta Hari Ini hanya tampil di layar lebar; di ponsel cukup empat angka.
  preload(GAMBAR_DESKTOP, { as: "image", media: `not all and ${BATAS_SATU_KOLOM}` });
  const [tulisan, infografik, agenda] = await Promise.all([semuaTulisan(), semuaInfografik(), agendaMendatang()]);
  const hariIni = hariIniWib();
  const utama = pilihUtama(tulisan, hariIni);
  const lain = tulisan.filter((t) => !utama.includes(t));
  const terbaru = lain.slice(0, JUMLAH_TERBARU);
  const sisa = lain.slice(JUMLAH_TERBARU);
  const konser = agenda.filter((a) => a.jenis === "konser");
  const acara = agenda.filter((a) => a.jenis !== "konser");

  return (
    <>
      <SampulBeranda />
      <div id="isi-beranda" tabIndex={-1} className="br-halaman mx mx-atas">
        <JsonLd data={grafLd(organisasi(), situsWeb())} />
        <h1 className="sr-only">
          {SITE_NAME}: {SITE_TAGLINE}
        </h1>
        {utama.length > 0 && (
          <UtamaBerganti
            slaid={utama.map((t) => ({
              slug: t.slug,
              rubrik: t.rubrik,
              judul: t.judul,
              ringkasan: t.ringkasan,
              gambar: salinanKecil(t.gambar) ?? versiIlustrasi(t.gambar),
              penulis: t.penulis,
              tanggal: tanggalKartu(t.tanggal),
              contoh: t.contoh,
            }))}
          />
        )}

        <HariIniMuat />

        {terbaru.length > 0 && (
          <section className="mx-seksi mx-terbaru" aria-labelledby="mx-terbaru">
            <h2 id="mx-terbaru" className="mx-label">
              <span>Terbaru</span>
              <TautanSelengkapnya href="/jurnal" tentang="Terbaru" />
            </h2>
            <ul>
              {terbaru.map((x) => (
                <li key={x.slug}>
                  <BarisTulisan t={x} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="br-halaman mx">
        <KonserBeranda konser={konser} hariIni={hariIni} />
        <SeksiTulisan id="mx-berita" nama="Berita" href="/berita" tulisan={barisPenuh(sisa, "berita", 1)} />
        <SeksiTulisan id="mx-liputan" nama="Liputan" href="/liputan" tulisan={barisPenuh(sisa, "liputan", 2)} />

        {infografik.length >= JUMLAH_INFOGRAFIK && (
          <section className="mx-seksi mx-infografik" aria-labelledby="mx-infografik">
            <h2 id="mx-infografik" className="mx-label">
              <span>Infografik</span>
              <TautanSelengkapnya href="/infografik" tentang="Infografik" />
            </h2>
            <JajarPoster
              kartu={infografik.slice(0, JUMLAH_INFOGRAFIK).map((i) => ({ i, href: `/infografik/${i.slug}`, judul: i.judul }))}
            />
          </section>
        )}
        <SeksiTulisan id="mx-opini" nama="Opini" href="/opini" tulisan={barisPenuh(sisa, "opini", 1)} />

        <section className="mx-seksi mx-bagian-alat" aria-labelledby="mx-jelajahi">
          <h2 id="mx-jelajahi" className="mx-label">
            Jelajahi Batam
          </h2>
          {/* Tanpa JavaScript tetap jalan: formulir biasa menuju /cari?q=. */}
          <Form action="/cari" prefetch={false} role="search" className="mx-cari">
            <input
              className="bch-input"
              type="search"
              name="q"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Cari tulisan atau tempat"
              aria-label="Cari tulisan, tempat, atau makanan"
            />
            <button type="submit" className="bch-btn">
              Cari
            </button>
          </Form>
          <ul className="mx-alat">
            {JELAJAHI.map((j) => (
              <li key={j.href}>
                <Link href={j.href} prefetch={false}>
                  <IkonKomik nama={j.ikon} ukuran={120} />
                  <b>{j.nama}</b>
                  <span>{j.ket}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <MakanSekarang daftar={MAKAN} total={places.length} />

        <ModulKata daftar={KATA} />

        {acara.length > 0 && (
          <section className="mx-seksi mx-agenda" aria-labelledby="mx-agenda">
            <h2 id="mx-agenda" className="mx-label">
              Agenda Mendatang
            </h2>
            <ul className="mx-terkait">
              {acara.slice(0, 3).map((a) => (
                <li key={a.id}>
                  <Link href={`/things-to-do#terdekat-${jangkarAcara(a.nama)}`} prefetch={false}>
                    {a.nama}
                    <span className="bch-data">{tanggalSebaris(a, hariIni)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mx-seksi mx-tempat" aria-labelledby="br-tempat">
          <h2 id="br-tempat" className="mx-label">
            Cari Tempat di Batam
          </h2>
          <PetaMuat />
        </section>

        <section className="mx-seksi mx-bagian-seri" aria-labelledby="mx-seri">
          <h2 id="mx-seri" className="mx-label">
            <span>Seri Sejarah Batam</span>
            <Link className="bch-aksi" href="/cerita/sejarah" prefetch={false}>
              Semua Bab →
            </Link>
          </h2>
          <ol className="mx-seri">
            {SERI.map((b) => (
              <li key={b.id}>
                <Link href={`/cerita/sejarah#${b.id}`} prefetch={false}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- salinan kecilnya sudah dibuat tools/grafis/kecil.py */}
                  <img
                    src={b.gambar}
                    srcSet={b.mini ? `${b.mini} 384w, ${b.gambar} 768w` : undefined}
                    sizes="(min-width: 1024px) 224px, 260px"
                    alt=""
                    width={768}
                    height={512}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="tahun">{b.tahun}</span>
                  <span className="judul">{b.judul}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
