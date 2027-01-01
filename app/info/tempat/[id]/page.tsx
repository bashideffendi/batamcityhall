import { bagikan } from "@/lib/bagikan";
import Remah from "@/components/site/Remah";
import type { Metadata } from "next";
import TautanKirim from "@/components/site/TautanKirim";
import Link from "next/link";
import { KATEGORI_DIREKTORI } from "@/components/map/icons";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import {
  adalahProfesi,
  adalahTerbuka,
  alamatPublik,
  atributPublik,
  barisDaftar,
  catatanPublik,
  jamPublik,
  kartuMinimal,
  kontakPublik,
  kunciTampil,
  judulSejenis,
  labelJenis,
  layakDicari,
  lokasiTeks,
  namaKategori,
  punyaHalaman,
  punyaTitik,
  slugKategori,
  slugKecamatan,
  tempatSejenis,
  tautanArah,
  TEMPAT,
  cariTempat,
  ID_LAMA,
  tempatPerId,
} from "@/features/direktori/data";
import HujanKecamatan from "@/features/direktori/HujanKecamatan";
import { DaftarLencana } from "@/features/direktori/KartuTempat";
import PetaKategori from "@/features/direktori/PetaKategori";
import TombolBagikan from "@/components/site/TombolBagikan";
import { idKartuKampung } from "@/features/kampung-tua/data";
import { MAPPED_CAMS } from "@/features/langit-laut/lib/cctv";
import { haversineKm } from "@/features/makan/lib/data";
import { namaRingkas } from "@/lib/nama-ringkas";
import { ROBOTS_KOSONG } from "@/lib/site";

// Tempat dari data terbuka (ribuan) tidak dibangun saat build: halamannya dibuat saat pertama dibuka lalu disimpan.
export function generateStaticParams() {
  // Id lama ikut dibuat di awal supaya pengalihannya benar (lihat alamatJenisLama di features/direktori/data.ts).
  return [...TEMPAT.filter((p) => !adalahTerbuka(p)).map((p) => p.id), ...ID_LAMA].map((id) => ({ id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = tempatPerId.get((await params).id);
  if (!p) return {};
  const alamat = alamatPublik(p);
  const description = [
    `${[labelJenis(p), lokasiTeks(p)].filter(Boolean).join(", ")}.`,
    alamat && `Alamat: ${alamat.replace(/\.$/, "")}.`,
    punyaTitik(p) ? "Titiknya di peta dan petunjuk arah." : "Petunjuk arah dan tempat sejenis di Batam.",
  ]
    .filter(Boolean)
    .join(" ");
  const lokasi = p.atribut.lokasi_luar_batam === true || /\bbatam\b/i.test(p.nama) ? [] : [p.kecamatan, "Batam"];
  return {
    title: [p.nama, ...lokasi].filter(Boolean).join(", "),
    description,
    openGraph: bagikan(p.nama, description, false),
    ...(layakDicari(p) ? {} : { robots: ROBOTS_KOSONG }),
  };
}

const BATAS_KAMERA_KM = 1;

function kameraTerdekat(lat: number | null, lng: number | null) {
  if (lat == null || lng == null) return null;
  const urut = MAPPED_CAMS.map((c) => ({ c, km: haversineKm(lat, lng, c.lat as number, c.lng as number) })).sort(
    (a, b) => a.km - b.km,
  );
  return urut[0] && urut[0].km < BATAS_KAMERA_KM ? urut[0] : null;
}

export default async function Tempat({ params }: Props) {
  const { id } = await params;
  const p = cariTempat(id);
  // Kantor yang dulu tercatat dua kali (data Google dan data kurasi): alamat lamanya menuju yang tersisa.
  if (p && p.id !== id) permanentRedirect(`/info/tempat/${p.id}`);
  if (!p) notFound();
  if (!punyaHalaman(p)) redirect(barisDaftar(p));
  const minimal = kartuMinimal(p);
  const alamat = alamatPublik(p);
  const jam = jamPublik(p);
  const atribut = atributPublik(p);
  const kontak = kontakPublik(p);
  const catatan = catatanPublik(p);
  const luarBatam = p.atribut.lokasi_luar_batam === true;
  const dipeta = punyaTitik(p);
  const kamera = !minimal && !luarBatam ? kameraTerdekat(p.lat, p.lng) : null;
  const telepon = kontak.filter((k) => k.label === "Telepon");
  const kontakLain = kontak.filter((k) => k.label !== "Telepon");

  const ikon = KATEGORI_DIREKTORI.find((x) => x.nama === namaKategori(p.kategori));
  const penanda = [namaKategori(p.kategori), p.kecamatan].filter(Boolean).join(" · ");
  const sejenis = minimal ? [] : tempatSejenis(p, 6);
  const adaPeta = dipeta && ikon && p.lat != null && p.lng != null;

  return (
    <div className="bch-page bch-detail-tata">
      <div className="bch-detail-kepala">
        <Remah
          jejak={[
            { nama: "Layanan Warga", href: "/info" },
            { nama: "Direktori", href: "/info/direktori" },
            { nama: namaKategori(p.kategori), href: `/info/direktori/${slugKategori(kunciTampil(p.kategori))}` },
          ]}
          kini={p.nama}
          tampil={null}
        />
        <p className="bch-kicker mt-4 mb-0">{penanda}</p>
        <h1 className="mt-2">{p.nama}</h1>
        <p className="bch-detail-bawah">
          {labelJenis(p)}
          {labelJenis(p) && (p.kelurahan || p.kecamatan) && " · "}
          {p.kelurahan && `${p.kelurahan}${p.kecamatan ? ", " : ""}`}
          {p.kecamatan && <Link href={`/info/kecamatan/${slugKecamatan(p.kecamatan)}`}>{p.kecamatan}</Link>}
        </p>
        {p.nama_alternatif.length > 0 && <p className="bch-detail-bawah">Juga disebut: {p.nama_alternatif.join(", ")}</p>}
        <DaftarLencana p={p} />

        <div className="bch-detail-aksi" data-aksi-tempat>
          {dipeta && (
            <Link href={`/?tempat=${p.id}`} prefetch={false} className="bch-btn">
              Lihat di Peta
            </Link>
          )}
          {!minimal && (
            <a href={tautanArah(p)} target="_blank" rel="noopener noreferrer" className="bch-btn" data-variant={dipeta ? "ghost" : undefined}>
              Petunjuk Arah
            </a>
          )}
          <TombolBagikan judul={p.nama} />
        </div>
      </div>

      {(adaPeta || sejenis.length > 0) && (
        <aside className="bch-detail-samping">
          {adaPeta && ikon && p.lat != null && p.lng != null && (
            <>
          <PetaKategori
            pins={[{ id: p.id, nama: p.nama, lat: p.lat, lng: p.lng, perkiraan: p.status_koordinat !== "terverifikasi" }]}
            glyph={ikon.glyph}
            warna={ikon.warna}
            pusat={[p.lng, p.lat]}
          />
          {p.status_koordinat !== "terverifikasi" && (
            <p className="bch-catatan-halaman">
              Titik ini perkiraan area.
              {!minimal && (
                <>
                  {" "}
                  Lokasi persisnya ada di{" "}
                  <a href={tautanArah(p)} target="_blank" rel="noopener noreferrer">
                    Petunjuk Arah
                  </a>
                  .
                </>
              )}
            </p>
          )}
            </>
          )}
          {sejenis.length > 0 && (
            <section className="bch-sejenis" aria-labelledby="judul-sejenis">
              <h2 id="judul-sejenis" className="bch-judul-seksi">
                {judulSejenis(p)}
              </h2>
              <ul>
                {sejenis.map((x) => (
                  <li key={x.id}>
                    <Link href={`/info/tempat/${x.id}`} prefetch={false}>
                      <span>{namaRingkas(x.nama)}</span>
                      {x.kecamatan && <span className="ket">{x.kecamatan}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      )}

      <div className="bch-detail-isi">
        {adalahProfesi(p) && <p>Pastikan status praktiknya sebelum memakai jasanya.</p>}

        {minimal ? (
          <p>
            Kartu ini hanya memuat nama dan letak umum, tanpa batas, luas, dan status lahan.{" "}
            {idKartuKampung(p) ? (
              <Link href={`/cerita/kampung-tua/${idKartuKampung(p)}`}>Baca ceritanya di Kampung Tua</Link>
            ) : (
              <Link href="/cerita/kampung-tua">Kampung lain ada di Kampung Tua</Link>
            )}
          </p>
        ) : (
          <dl className="bch-tabel-info">
            {alamat && (
              <div>
                <dt>Alamat</dt>
                <dd>{alamat}</dd>
              </div>
            )}
            {jam && (
              <div>
                <dt>Jam Buka</dt>
                <dd>{jam}</dd>
              </div>
            )}
            {telepon.map((k) => (
              <div key={k.label}>
                <dt>{k.label}</dt>
                <dd>{k.href ? <a href={k.href}>{k.teks}</a> : k.teks}</dd>
              </div>
            ))}
            {atribut.map((a) => (
              <div key={a.label}>
                <dt>{a.label}</dt>
                <dd>{a.nilai}</dd>
              </div>
            ))}
            {kontakLain.map((k) => (
              <div key={k.label}>
                <dt>{k.label}</dt>
                <dd>{k.href ? <a href={k.href}>{k.teks}</a> : k.teks}</dd>
              </div>
            ))}
          </dl>
        )}

        {catatan && <p>{catatan}</p>}
        {p.kategori === "kuliner" && !adalahTerbuka(p) && (
          <p>
            <Link href={`/makan/tempat/${p.id}`} prefetch={false}>
              Lihat di Tempat Makan
            </Link>
          </p>
        )}

        {!minimal && p.kecamatan && <HujanKecamatan kecamatan={p.kecamatan} />}

        {kamera && (
          <p>
            Kamera lalu lintas terdekat:{" "}
            <Link href={`/cctv?cam=${kamera.c.slug}`} prefetch={false}>
              {kamera.c.name}
            </Link>{" "}
            <span className="bch-data">({Math.round(kamera.km * 1000)} m)</span>
          </p>
        )}

        <p className="bch-catatan-halaman">
          <TautanKirim href={`/koreksi?tempat=${p.id}`}>Laporkan data yang salah</TautanKirim>
        </p>
      </div>
    </div>
  );
}
