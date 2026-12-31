import type { Metadata } from "next";
import PembukaHalaman from "@/components/site/PembukaHalaman";
import { KIRIMAN_AKTIF } from "@/lib/site";
import Link from "next/link";
import DaftarTokoh from "@/features/nama-jalan/DaftarTokoh";
import {
  BACAAN,
  barisTokoh,
  CATATAN_HIKAYAT,
  GARIS_TANPA_KARTU,
  GRUP_STATUS,
  JALAN_PETA,
  KELOMPOK,
  PENAMAAN,
  PENAMAAN_RESMI,
  TOKOH,
} from "@/features/nama-jalan/data";
import DiagramRelasi from "@/features/nama-jalan/DiagramRelasi";
import BukaLipatan from "@/features/sejarah/BukaLipatan";
import PetaNamaJalan from "@/features/nama-jalan/PetaNamaJalan";
import "@/features/kampung-tua/kampung-tua.css";
import "@/features/nama-jalan/nama-jalan.css";

const LEDE = "Nama tokoh-tokoh ini dipakai untuk jalan, jembatan, dan gedung di Batam.";

export const metadata: Metadata = {
  title: "Siapa di Balik Nama Jalan di Batam",
  description: LEDE,
};

export default function NamaJalan() {
  return (
    <div className="bch-page">
      <PembukaHalaman judul="Siapa di Balik Nama Jalan">
        <p className="bch-lede">{LEDE}</p>
      </PembukaHalaman>
      <p className="bch-note mt-3">
        Ada {TOKOH.length} tokoh dan {PENAMAAN.length} nama tempat. Bertanda bintang garis berarti tokoh hikayat.
      </p>
      <nav className="bch-sub-nav" aria-label="Bagian halaman">
        <a href="#peta">Peta</a>
        <a href="#tokoh">Tokoh</a>
        <a href="#daftar-nama">Daftar Nama Tempat</a>
        <a href="#relasi">Silsilah</a>
        <a href="#penetapan">Penamaan Resmi</a>
        <a href="#bacaan">Bacaan</a>
      </nav>

      <section id="peta" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-peta">
        <h2 id="judul-peta" className="bch-judul-seksi">Peta Jalan</h2>
        <PetaNamaJalan jalan={JALAN_PETA} />
      </section>

      <section id="tokoh" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-tokoh">
        <h2 id="judul-tokoh" className="bch-judul-seksi">Tokoh</h2>
        <DaftarTokoh
          tokoh={TOKOH.map(barisTokoh)}
          kelompok={KELOMPOK}
          grupStatus={GRUP_STATUS}
          catatanHikayat={CATATAN_HIKAYAT}
        />
      </section>

      <section id="penamaan" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-penamaan">
        <h2 id="judul-penamaan" className="bch-judul-seksi">Daftar Nama Tempat</h2>
        <p className="bch-measure">
          Daftar ruas jalan berasal dari rilis Dishub 2011. Sebagian nama mungkin sudah berganti.
        </p>
        <div className="nj-lipatan">
        <details id="daftar-nama">
          <summary>
            <h3>Lihat Daftarnya</h3>
            <span>{PENAMAAN.length} nama</span>
          </summary>
        <div className="bch-table-wrap">
          <table className="bch-table bch-tabel-tumpuk bch-tabel-padat" data-tabel-penamaan>
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Jenis</th>
                <th scope="col">Letak</th>
                <th scope="col">Dinamai Menurut</th>
              </tr>
            </thead>
            <tbody>
              {PENAMAAN.map((p) => (
                <tr key={p.id} data-penamaan={p.id}>
                  <td data-label="Nama">
                    <span className="nj-penamaan-nama">
                      {p.tempat ? (
                        <Link href={`/info/tempat/${p.tempat.id}`} prefetch={false} data-tautan-tempat>
                          {p.nama}
                        </Link>
                      ) : (
                        p.nama
                      )}
                    </span>
                    {p.catatan && <span className="nj-penamaan-catatan">{p.catatan}</span>}
                  </td>
                  <td data-label="Jenis">{p.jenis}</td>
                  <td data-label="Letak">{p.letak}</td>
                  <td data-label="Dinamai Menurut">
                    <Link href={`/cerita/nama-jalan/${p.tokohId}`} prefetch={false}>
                      {p.tokohNama}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
        </div>
      </section>

      <section id="relasi" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-relasi">
        <h2 id="judul-relasi" className="bch-judul-seksi">Silsilah dan Hubungan</h2>
        <p className="bch-note" data-catatan-raja-ali>
          Nama “Raja Ali” berulang di keluarga ini. Raja Ali (YDM V, ayah Nong Isa) berbeda orang dari Raja Ali Haji dan
          Raja Ali Kelana.
        </p>
        <DiagramRelasi />
        <div className="bch-prose">
          <h3>Garis Keluarga Lain</h3>
          <p>Nama-nama ini belum punya kartu tokoh.</p>
          <dl className="bch-kartu-fakta" data-garis-tanpa-kartu>
            {GARIS_TANPA_KARTU.map((g) => (
              <div key={g.judul}>
                <dt>{g.judul}</dt>
                <dd>{g.isi}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="penetapan" className="nj-bagian bch-seksi-rapat bch-prose" aria-labelledby="judul-penetapan">
        <h2 id="judul-penetapan" className="bch-judul-seksi">Penamaan Resmi</h2>
        <dl className="bch-kartu-fakta" data-penamaan-resmi>
          {PENAMAAN_RESMI.map((p) => (
            <div key={p.judul}>
              <dt>{p.judul}</dt>
              <dd>{p.isi}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="bacaan" className="nj-bagian bch-seksi-rapat bch-prose" aria-labelledby="judul-bacaan">
        <h2 id="judul-bacaan" className="bch-judul-seksi">Bacaan Lanjutan</h2>
        <ul data-bacaan>
          {BACAAN.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        {KIRIMAN_AKTIF && (
          <p>
            Ada yang keliru atau terlewat? <Link href="/koreksi">Kirim Koreksi</Link>
          </p>
        )}
      </section>
      <BukaLipatan />
    </div>
  );
}
