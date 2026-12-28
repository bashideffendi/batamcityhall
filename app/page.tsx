import { existsSync } from "node:fs";
import { join } from "node:path";
import { versiIlustrasi } from "@/lib/ilustrasi";
import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import JsonLd from "@/components/site/JsonLd";
import SampulBeranda from "@/components/site/SampulBeranda";
import BeritaWidget from "@/features/berita/BeritaWidget";
import { daftarKata } from "@/features/budaya/data";
import { tempatDiKategori } from "@/features/direktori/data";
import HariIniMuat from "@/features/hari-ini/HariIniMuat";
import { ringkasKata } from "@/features/hari-ini/kata-hari-ini";
import ModulKata from "@/features/hari-ini/ModulKata";
import { BATAS_SATU_KOLOM, GAMBAR_DESKTOP } from "@/features/hari-ini/peta-dasar";
import Poster from "@/features/infografik/Poster";
import { tanggalTulisan } from "@/features/jurnal/data";
import { agendaMendatang, semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { MAPPED_CAMS } from "@/features/langit-laut/lib/cctv";
import MakanSekarang, { type TempatRingkas } from "@/features/makan/components/MakanSekarang";
import { areaMap, categoryMap, places } from "@/features/makan/lib/data";
import { hargaRingkas } from "@/features/makan/lib/format";
import { grafisHidanganKecil } from "@/features/makan/lib/hidangan";
import { urutkan } from "@/features/makan/lib/saring";
import PetaMuat from "@/features/peta/PetaMuat";
import { ESAI } from "@/features/sejarah/esai";
import { grafLd, organisasi, situsWeb } from "@/lib/data-terstruktur";
import { kaidahJudul } from "@/lib/judul";
import "@/features/hari-ini/beranda.css";
import "@/features/hari-ini/media.css";
import "@/features/infografik/infografik.css";

// Jumlah dihitung dari data saat build (PEDOMAN 5.3).
const JUMLAH_HOTEL = tempatDiKategori("akomodasi").length;

// Jelajahi Batam: tujuh pintasan bagian, pilihan pemilik 9 Desember 2026. Gambarnya salinan 256 px dari
// tools/grafis/kecil.py: ikon ini tampil selebar 84 sampai 128 px.
const JELAJAHI = [
  { href: "/cuaca/hujan", nama: "Radar Hujan", ket: "Per Kecamatan", gambar: "/grafis/kecil/sub-radar.webp" },
  { href: "/cuaca/gelombang", nama: "Tinggi Gelombang", ket: "Perairan Batam", gambar: "/grafis/kecil/jelajahi-gelombang.webp" },
  { href: "/cctv", nama: "CCTV", ket: `${MAPPED_CAMS.length} Kamera`, gambar: "/grafis/kecil/cctv.webp" },
  { href: "/jalan", nama: "Transportasi", ket: "Bus, Feri, Pompong", gambar: "/grafis/kecil/loket-transportasi.webp" },
  { href: "/makan", nama: "Makanan", ket: `${places.length} Tempat`, gambar: "/grafis/kecil/loket-makan.webp" },
  { href: "/things-to-do", nama: "Kegiatan", ket: "Acara dan Tempat", gambar: "/grafis/kecil/agenda.webp" },
  { href: "/info", nama: "Layanan Warga", ket: "Direktori", gambar: "/grafis/kecil/loket-informasi.webp" },
];

/** Gambar tulisan utama tampil paling lebar 780 px. Dipakai salinan 768 px bila ada, gambar unggahan dipakai apa adanya. */
const gambarUtama = (path: string) => {
  const kecil = `/grafis/kecil/${path.split("/").at(-1)}`;
  return path.startsWith("/grafis/") && existsSync(join(process.cwd(), "public", kecil)) ? kecil : versiIlustrasi(path);
};

const SERI = ESAI.slice(0, 5);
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

// Urutan di sini adalah urutan ponsel dan pembaca layar. Desktop menatanya dalam 12 kolom lewat features/hari-ini/media.css.
export default async function Beranda() {
  // Peta Hari Ini hanya tampil di layar lebar; di ponsel cukup empat angka.
  preload(GAMBAR_DESKTOP, { as: "image", media: `not all and ${BATAS_SATU_KOLOM}` });
  const [[utama], infografik, agenda] = await Promise.all([semuaTulisan(), semuaInfografik(), agendaMendatang()]);

  return (
    <>
      <SampulBeranda />
      <div id="isi-beranda" tabIndex={-1} className="br-halaman mx">
        <JsonLd data={grafLd(organisasi(), situsWeb())} />
        <HariIniMuat ringkas />

        {utama && (
          <article className="mx-utama">
            <p className="mx-label">Pilihan Redaksi</p>
            <Link href={`/jurnal/${utama.slug}`} prefetch={false}>
              <Image className="bch-grafis" src={gambarUtama(utama.gambar)} alt="" width={1200} height={800} unoptimized />
              <p className="bch-kicker">Jurnal · {utama.rubrik}</p>
              <h1 className="mx-judul-utama">{utama.judul}</h1>
              <p className="mx-ringkas">{utama.ringkasan}</p>
              <p className="bch-data">
                {utama.penulis} · {tanggalTulisan(utama.tanggal)}
              </p>
            </Link>
            {agenda.length > 0 && (
              <ul className="mx-terkait" aria-label="Agenda Mendatang">
                {agenda.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <Link href="/things-to-do" prefetch={false}>
                      {kaidahJudul(a.nama)}
                      <span className="bch-data">{tanggalTulisan(a.mulai)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>
        )}

        <section className="mx-seksi mx-bagian-alat" aria-labelledby="mx-jelajahi">
          <h2 id="mx-jelajahi" className="mx-label">
            Jelajahi Batam
          </h2>
          <ul className="mx-alat">
            {JELAJAHI.map((j) => (
              <li key={j.href}>
                <Link href={j.href} prefetch={false}>
                  <Image className="bch-grafis" src={j.gambar} alt="" width={320} height={320} unoptimized loading="lazy" />
                  <b>{j.nama}</b>
                  <span>{j.ket}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <MakanSekarang daftar={MAKAN} total={places.length} />

        <BeritaWidget judul="Dari Media Lain" />

        {infografik.length > 0 && (
          <section className="mx-seksi mx-infografik" aria-labelledby="mx-infografik">
            <h2 id="mx-infografik" className="mx-label">
              <span>Infografik</span>
              <Link className="bch-aksi" href="/infografik" prefetch={false}>
                Semua →
              </Link>
            </h2>
            <ul className="mx-igs">
              {infografik.slice(0, 2).map((i) => (
                <li key={i.slug}>
                  <Link className="mx-ig" href={`/infografik/${i.slug}`} prefetch={false}>
                    {/* Cuplikan gambarnya saja: tulisan kecil di poster disembunyikan, isinya dibaca di halaman infografik. */}
                    <span className="mx-ig-gambar" aria-hidden="true">
                      {i.poster ? (
                        <Poster id={i.poster} />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.gambar?.src} alt="" width={i.gambar?.w} height={i.gambar?.h} loading="lazy" />
                      )}
                    </span>
                    <span className="judul">{i.judul}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mx-seksi mx-bagian-seri" aria-labelledby="mx-seri">
          <h2 id="mx-seri" className="mx-label">
            <span>Seri Sejarah Batam</span>
            <Link className="bch-aksi" href="/cerita/sejarah#esai" prefetch={false}>
              Semua Bab →
            </Link>
          </h2>
          <ol className="mx-seri">
            {SERI.map((b) => (
              <li key={b.id}>
                <Link href={`/cerita/sejarah#${b.id}`} prefetch={false}>
                  <span className="bch-data">{b.label}</span>
                  <span className="judul">{b.judul}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <ModulKata daftar={KATA} />

        <section className="mx-seksi mx-tempat" aria-labelledby="br-tempat">
          <h2 id="br-tempat" className="mx-label">
            Cari Tempat di Batam
          </h2>
          <PetaMuat jumlahTanpaTitik={{ hotel: JUMLAH_HOTEL }} />
        </section>
      </div>
    </>
  );
}
