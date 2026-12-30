import { kaidahJudul } from "@/lib/judul";
import JsonLd from "@/components/site/JsonLd";
import PembukaHalaman from "@/components/site/PembukaHalaman";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";
import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { GARIS_WAKTU, LABEL_KATEGORI, LABEL_METODE, PENDUDUK, WISMAN } from "@/features/sejarah/data";
import { KARTU_DULU } from "@/features/sejarah/dulu";
import EsaiGulir from "@/features/sejarah/EsaiGulir";
import { ESAI } from "@/features/sejarah/esai";
import GarisWaktu from "@/features/sejarah/GarisWaktu";
import { GrafikPenduduk, GrafikWisman } from "@/features/sejarah/Grafik";
import { bacaanLanjutan, namaTempat, versiNama } from "@/features/sejarah/md";
import { LencanaStatus, TeksMiring } from "@/features/sejarah/Status";
import type { KunciStatus } from "@/features/sejarah/data";
import "@/features/sejarah/sejarah.css";

const LEDE = "Batam tumbuh dari pulau pesisir menjadi kota berpenduduk lebih dari sejuta jiwa.";

export const metadata: Metadata = {
  title: "Sejarah Batam",
  description: LEDE,
};

const LEGENDA: KunciStatus[] = ["terverifikasi", "perbedaan_versi", "belum_terverifikasi", "cerita_rakyat"];
const ARTI: Record<KunciStatus, string> = {
  terverifikasi: "ada catatan tertulisnya",
  perbedaan_versi: "catatan yang ada saling berbeda",
  belum_terverifikasi: "belum ada catatan asli yang mendukung",
  cerita_rakyat: "tradisi lisan, bukan catatan",
};

const BAGIAN = [
  { href: "#esai", label: "Dua Poros" },
  { href: "#garis-waktu", label: "Garis Waktu" },
  { href: "#asal-nama", label: "Asal Nama" },
  { href: "#perubahan-fisik", label: "Perubahan Fisik" },
  { href: "#penduduk", label: "Penduduk" },
  { href: "#wisman", label: "Wisman" },
  { href: "#bacaan", label: "Bacaan" },
];

export default function Sejarah() {
  const versi = versiNama();
  const tempat = namaTempat();
  const bacaan = bacaanLanjutan();
  return (
    <div className="bch-page">
      <JsonLd
        data={grafLd(artikel({ judul: "Sejarah Batam", ringkasan: LEDE, alamat: "/cerita/sejarah", penulis: `Redaksi ${SITE_NAME}` }), organisasi())}
      />
      <PembukaHalaman judul="Sejarah Batam">
        <p className="bch-lede">{LEDE}</p>
      </PembukaHalaman>

      <ul className="sj-legenda" aria-label="Arti label">
        {LEGENDA.map((s) => (
          <li key={s}>
            <LencanaStatus status={s} /> <span className="sj-kecil">{ARTI[s]}</span>
          </li>
        ))}
      </ul>
      <nav aria-label="Bagian halaman" className="bch-sub-nav">
        {BAGIAN.map((b) => (
          <a key={b.href} href={b.href}>
            {b.label}
          </a>
        ))}
      </nav>

      <section id="esai" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-esai">
        <h2 id="judul-esai" className="bch-judul-seksi">
          Dua Poros
        </h2>
        <EsaiGulir langkah={ESAI} />
      </section>

      <section id="garis-waktu" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-garis">
        <h2 id="judul-garis" className="bch-judul-seksi">
          Garis Waktu
        </h2>
        <p className="bch-measure mt-0">Diurutkan menurut tahun.</p>
        <GarisWaktu entri={GARIS_WAKTU} kategori={LABEL_KATEGORI} />
      </section>

      <section id="asal-nama" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-nama">
        <h2 id="judul-nama" className="bch-judul-seksi">
          Asal Nama Batam
        </h2>
        <p className="bch-lede mt-0">Belum ada etimologi yang terbukti.</p>
        <p className="bch-measure">
          BPNB Kepri menulis: “belum ada data yang valid yang jadi argumen pemberian nama Batam”. Karena itu,{" "}
          {versi.length} versi ditulis berdampingan.
        </p>
        <ul className="sj-versi" data-versi-nama={versi.length}>
          {versi.map((v) => (
            <li key={v.versi} className="bch-card">
              <h3>{kaidahJudul(v.versi)}</h3>
              <p className="mt-1 mb-2">
                <TeksMiring isi={v.isi} />
              </p>
              <div className="bch-badges">
                <LencanaStatus status={v.status} />
              </div>
              <p className="sj-sumber">
                Asal: <TeksMiring isi={v.asal} />
              </p>
            </li>
          ))}
        </ul>

        <h3 className="mt-6 mb-2">Nama Tempat</h3>
        <ul className="sj-versi" data-nama-tempat={tempat.length}>
          {tempat.map((t) => (
            <li key={t.nama} className="bch-card">
              <h4>{kaidahJudul(t.nama)}</h4>
              <p className="mt-1 mb-2">
                <TeksMiring isi={t.isi} />
              </p>
              <div className="bch-badges">
                <LencanaStatus status={t.status} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="perubahan-fisik" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-fisik">
        <h2 id="judul-fisik" className="bch-judul-seksi">
          Perubahan Fisik Kota
        </h2>
        <p className="bch-measure mt-0">Daftar {KARTU_DULU.length} lokasi yang berubah sejak Batam dibangun.</p>
        <div className="bch-table-wrap">
          <table className="bch-table bch-tabel-tumpuk sj-tabel">
            <thead>
              <tr>
                <th scope="col">Lokasi</th>
                <th scope="col">Tahun</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {KARTU_DULU.map((k) => (
                <tr key={k.id}>
                  <td data-label="Lokasi">{k.lokasi}</td>
                  <td data-label="Tahun">{k.tahunKunci}</td>
                  <td data-label="Status">
                    <LencanaStatus status={k.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="penduduk" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-penduduk">
        <h2 id="judul-penduduk" className="bch-judul-seksi">
          Penduduk, dari Sekitar 6.000 Jiwa
        </h2>
        <p className="bch-measure mt-0">Tiap metode punya garis sendiri karena yang dihitung berbeda.</p>
        <GrafikPenduduk data={PENDUDUK} />
        <div className="bch-table-wrap mt-4">
          <table className="bch-table bch-tabel-tumpuk sj-tabel" data-tabel-penduduk>
            <caption className="sj-kecil text-left">Semua titik data penduduk</caption>
            <thead>
              <tr>
                <th scope="col">Periode</th>
                <th scope="col">Jiwa</th>
                <th scope="col">Metode</th>
              </tr>
            </thead>
            <tbody>
              {PENDUDUK.map((p) => (
                <tr key={p.kunci} data-metode={p.metode}>
                  <td data-label="Periode">{p.periode}</td>
                  <td data-label="Jiwa" className="sj-sel-angka">
                    {p.jumlahTeks}
                  </td>
                  <td data-label="Metode">
                    {LABEL_METODE[p.metode]}
                    {p.catatan && <span className="bch-sel-kecil">{p.catatan}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="wisman" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-wisman">
        <h2 id="judul-wisman" className="bch-judul-seksi">
          Wisatawan Mancanegara
        </h2>
        <p className="bch-measure mt-0">
          BPS Kota Batam dan Dinas Pariwisata Kepulauan Riau mencatat kunjungan berikut. Angka lain ada di{" "}
          <Link href="/cerita/angka" prefetch={false}>
            Batam dalam Angka
          </Link>
          .
        </p>
        <GrafikWisman data={WISMAN} />
        <div className="bch-table-wrap mt-4">
          <table className="bch-table bch-tabel-tumpuk sj-tabel" data-tabel-wisman>
            <caption className="sj-kecil text-left">Semua titik data wisman</caption>
            <thead>
              <tr>
                <th scope="col">Tahun</th>
                <th scope="col">Kunjungan</th>
              </tr>
            </thead>
            <tbody>
              {WISMAN.map((w) => (
                <tr key={w.tahun}>
                  <td data-label="Tahun">{w.tahun}</td>
                  <td data-label="Kunjungan" className="sj-sel-angka">
                    {w.teks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="bacaan" className="sj-jangkar bch-seksi-rapat" aria-labelledby="judul-bacaan">
        <h2 id="judul-bacaan" className="bch-judul-seksi">
          Bacaan Lanjutan
        </h2>
        <ul className="sj-linimasa" data-bacaan={bacaan.length}>
          {bacaan.map((b) => (
            <li key={b.url}>
              <TeksMiring isi={b.judul} />
              <span className="bch-sel-kecil">
                <TeksMiring isi={b.penulis} />
              </span>
              <p className="mt-1 mb-0">{b.isi}</p>
            </li>
          ))}
        </ul>
        <p className="sj-kecil mt-4">Terakhir diperbarui 5 November 2026.</p>
      </section>
    </div>
  );
}
