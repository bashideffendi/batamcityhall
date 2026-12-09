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
import { BATAS_PONSEL, GAMBAR_DESKTOP, GAMBAR_PONSEL } from "@/features/hari-ini/peta-dasar";
import Poster from "@/features/infografik/Poster";
import { tanggalTulisan } from "@/features/jurnal/data";
import { agendaMendatang, semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { MAPPED_CAMS } from "@/features/langit-laut/lib/cctv";
import { places } from "@/features/makan/lib/data";
import PetaMuat from "@/features/peta/PetaMuat";
import { ESAI } from "@/features/sejarah/esai";
import { grafLd, organisasi, situsWeb } from "@/lib/data-terstruktur";
import { kaidahJudul } from "@/lib/judul";
import "@/features/hari-ini/beranda.css";
import "@/features/hari-ini/media.css";
import "@/features/infografik/infografik.css";

// Jumlah dihitung dari data saat build (PEDOMAN 5.3).
const JUMLAH_HOTEL = tempatDiKategori("akomodasi").length;

// Jelajahi Batam: tujuh pintasan bagian, pilihan pemilik 9 Desember 2026.
const JELAJAHI = [
  { href: "/cuaca/hujan", nama: "Radar Hujan", ket: "Per Kecamatan", gambar: "/grafis/sub-radar.webp" },
  { href: "/cuaca/gelombang", nama: "Tinggi Gelombang", ket: "Perairan Batam", gambar: "/grafis/jelajahi-gelombang.webp" },
  { href: "/cctv", nama: "CCTV", ket: `${MAPPED_CAMS.length} Kamera`, gambar: "/grafis/bagian/cctv.webp" },
  { href: "/jalan", nama: "Transportasi", ket: "Bus, Feri, Pompong", gambar: "/grafis/loket-transportasi.webp" },
  { href: "/makan", nama: "Makanan", ket: `${places.length} Tempat`, gambar: "/grafis/loket-makan.webp" },
  { href: "/things-to-do", nama: "Things to Do", ket: "Acara dan Tempat", gambar: "/grafis/bagian/agenda.webp" },
  { href: "/info", nama: "Layanan Warga", ket: "Direktori", gambar: "/grafis/loket-informasi.webp" },
];

const SERI = ESAI.slice(0, 5);
const KATA = daftarKata().map(ringkasKata);

export const revalidate = 300;

export default async function Beranda() {
  // Peta Hari Ini adalah gambar terbesar setelah sampul. Hanya satu yang diunduh, sesuai lebar layar.
  preload(GAMBAR_DESKTOP, { as: "image", media: `not all and ${BATAS_PONSEL}` });
  preload(GAMBAR_PONSEL, { as: "image", media: BATAS_PONSEL });
  const [[utama], infografik, agenda] = await Promise.all([semuaTulisan(), semuaInfografik(), agendaMendatang()]);

  return (
    <>
      <SampulBeranda
        tulisan={utama ? { href: `/jurnal/${utama.slug}`, label: `Jurnal · ${utama.rubrik}`, judul: utama.judul } : null}
      />
      <div className="br-halaman">
        <JsonLd data={grafLd(organisasi(), situsWeb())} />
        <div className="mx">
          <div className="mx-kiri">
            {utama && (
              <article className="mx-utama">
                <Link href={`/jurnal/${utama.slug}`} prefetch={false}>
                  <Image className="bch-grafis" src={versiIlustrasi(utama.gambar)} alt="" width={720} height={480} unoptimized />
                  <p className="bch-kicker">Jurnal · {utama.rubrik}</p>
                  <h1 className="mx-judul-utama">{utama.judul}</h1>
                  <p className="mx-ringkas">{utama.ringkasan}</p>
                  <p className="bch-data">
                    {utama.penulis} · {tanggalTulisan(utama.tanggal)}
                  </p>
                </Link>
                {agenda.length > 0 && (
                  <ul className="mx-terkait" aria-label="Agenda Mendatang">
                    <li>
                      <span className="bch-kicker">Agenda</span>
                    </li>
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

            {infografik.length > 0 && (
              <section className="mx-seksi mx-terbaru" aria-labelledby="mx-infografik">
                <h2 id="mx-infografik" className="mx-label">
                  <span>Infografik</span>
                  <Link className="bch-aksi" href="/infografik" prefetch={false}>
                    Semua Infografik →
                  </Link>
                </h2>
                <ul className="mx-igs">
                  {infografik.slice(0, 4).map((i) => (
                    <li key={i.slug}>
                      <Link className="mx-ig" href={`/infografik/${i.slug}`} prefetch={false}>
                        {/* Sampul hanya hiasan: isinya dibaca di halaman infografik. */}
                        <span className="ig-sampul" aria-hidden="true">
                          {i.poster ? (
                            <Poster id={i.poster} />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={i.gambar?.src} alt="" width={i.gambar?.w} height={i.gambar?.h} loading="lazy" />
                          )}
                        </span>
                        <span className="ket">
                          <span className="bch-kicker">{i.rubrik}</span>
                          <span className="judul">{i.judul}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <BeritaWidget judul="Dari Media Lain" />
          </div>

          <div className="mx-kanan">
            <HariIniMuat ringkas />
            <ModulKata daftar={KATA} />
          </div>

          <section className="mx-seksi mx-bagian-alat" aria-labelledby="mx-jelajahi">
            <h2 id="mx-jelajahi" className="mx-label">
              <span>Jelajahi Batam</span>
            </h2>
            <ul className="mx-alat">
              {JELAJAHI.map((j) => (
                <li key={j.href}>
                  <Link href={j.href} prefetch={false}>
                    <Image className="bch-grafis" src={versiIlustrasi(j.gambar)} alt="" width={320} height={320} unoptimized loading="lazy" />
                    <b>{j.nama}</b>
                    <span>{j.ket}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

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
                  <Link href="/cerita/sejarah#esai" prefetch={false}>
                    <span className="bch-data">{b.label}</span>
                    <span className="judul">{b.judul}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section className="br-seksi" aria-labelledby="br-tempat">
          <h2 id="br-tempat" className="bch-judul-seksi">
            Cari Tempat di Batam
          </h2>
          <PetaMuat jumlahTanpaTitik={{ hotel: JUMLAH_HOTEL }} />
        </section>
      </div>
    </>
  );
}
