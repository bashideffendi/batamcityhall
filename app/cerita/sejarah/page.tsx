import { kaidahJudul } from "@/lib/judul";
import JsonLd from "@/components/site/JsonLd";
import PembukaHalaman from "@/components/site/PembukaHalaman";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";
import { salinanKecil } from "@/lib/gambar-kecil";
import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cariTulisan } from "@/features/jurnal/data";
import { tokohPerId } from "@/features/nama-jalan/data";
import { GARIS_WAKTU, LABEL_KATEGORI, LABEL_METODE, PENDUDUK, WISMAN, type KunciStatus } from "@/features/sejarah/data";
import { KARTU_DULU } from "@/features/sejarah/dulu";
import { BABAK, BACA_JUGA, PEMBUKA, REMPANG, SELINGAN_PENDUDUK, TOKOH_JALAN } from "@/features/sejarah/babak";
import BukaLipatan from "@/features/sejarah/BukaLipatan";
import { GAMBAR_BABAK, GrafikSelingan } from "@/features/sejarah/GambarBabak";
import GarisWaktu from "@/features/sejarah/GarisWaktu";
import { GrafikPenduduk, GrafikWisman } from "@/features/sejarah/Grafik";
import { bacaanLanjutan, namaTempat, versiNama } from "@/features/sejarah/md";
import { LencanaStatus, TeksMiring } from "@/features/sejarah/Status";
import "@/features/sejarah/sejarah.css";
import "@/features/sejarah/babak.css";

const RINGKASAN =
  "Delapan babak berdirinya Batam dalam gambar: surat untuk Raja Isa pada 1829, pabrik bata, Pertamina, bandara, waduk, Batamindo, dan enam jembatan.";

export const metadata: Metadata = {
  title: "Sejarah Batam",
  description: RINGKASAN,
};

const LEGENDA: KunciStatus[] = ["terverifikasi", "perbedaan_versi", "belum_terverifikasi", "cerita_rakyat"];
const ARTI: Record<KunciStatus, string> = {
  terverifikasi: "ada catatan tertulisnya",
  perbedaan_versi: "catatan yang ada saling berbeda",
  belum_terverifikasi: "belum ada catatan asli yang mendukung",
  cerita_rakyat: "tradisi lisan, bukan catatan",
};

/** Kartu tulisan. Judulnya selalu dibaca dari tulisannya, jadi ikut berubah bila judulnya disunting. */
function Baca({ slug, label }: { slug: string; label: string }) {
  const t = cariTulisan(slug);
  if (!t) throw new Error(`Tulisan ${slug} tidak ada`);
  return (
    <Link className="bk-baca" href={`/jurnal/${slug}`} prefetch={false}>
      {t.gambar && (
        // eslint-disable-next-line @next/next/no-img-element -- salinan kecilnya sudah disiapkan
        <img src={salinanKecil(t.gambar) ?? t.gambar} alt="" width={104} height={69} loading="lazy" decoding="async" />
      )}
      <span>
        <small>{label}</small>
        <b>{t.judul}</b>
      </span>
    </Link>
  );
}

/** Bagian lengkap yang terlipat. `id` di elemen details supaya tautan bertanda pagar bisa membukanya (BukaLipatan). */
function Lipat({ id, judul, isi, children }: { id: string; judul: string; isi: string; children: ReactNode }) {
  return (
    <details id={id}>
      <summary>
        <h2>{judul}</h2>
        <span>{isi}</span>
      </summary>
      <div>{children}</div>
    </details>
  );
}

export default function Sejarah() {
  const versi = versiNama();
  const tempat = namaTempat();
  const bacaan = bacaanLanjutan();
  return (
    <div className="bch-page bk">
      <JsonLd
        data={grafLd(
          artikel({
            judul: "Sejarah Batam",
            ringkasan: RINGKASAN,
            alamat: "/cerita/sejarah",
            penulis: `Redaksi ${SITE_NAME}`,
          }),
          organisasi(),
        )}
      />
      <PembukaHalaman judul="Sejarah Batam" diMenu={false}>
        <p className="bk-buka">{PEMBUKA}</p>
      </PembukaHalaman>

      {/* "esai" tanda pagar lama, masih dipakai tautan dari luar. */}
      <ol id="esai" className="bk-jejak">
        {BABAK.map((b, i) => (
          <li key={b.id}>
            <a href={`#${b.id}`}>
              <span className="bk-angka">{i + 1}</span>
              <b>{b.jejak.tahun}</b>
              <span>{b.jejak.nama}</span>
            </a>
          </li>
        ))}
      </ol>

      {BABAK.map((b, i) => {
        const gambar = GAMBAR_BABAK[b.id];
        return (
          <section
            key={b.id}
            id={b.id}
            className="bk-babak"
            aria-labelledby={`judul-${b.id}`}
            data-babak={i + 1}
            data-lebar={gambar.lebar ? "" : undefined}
          >
            <div className="bk-kisah">
              <p className="bk-kapan">
                <span className="bk-angka">{i + 1}</span>
                {b.waktu}
              </p>
              <h2 id={`judul-${b.id}`}>{b.judul}</h2>
              <p className="bk-teks">{b.teks}</p>
            </div>
            <figure className="bk-papan" style={{ "--warna": gambar.warna } as CSSProperties}>
              <div className="bk-isi" data-penuh={gambar.penuh ? "" : undefined}>
                {gambar.isi}
              </div>
              <figcaption>{b.gambar}</figcaption>
            </figure>
            {b.baca.length > 0 && (
              <div className="bk-daftar-baca">
                {b.baca.map((slug) => (
                  <Baca key={slug} slug={slug} label="Baca Juga" />
                ))}
              </div>
            )}
          </section>
        );
      })}

      <section className="bk-selingan" aria-labelledby="judul-selingan">
        <div>
          <h2 id="judul-selingan">{SELINGAN_PENDUDUK.judul}</h2>
          <p className="bk-teks">{SELINGAN_PENDUDUK.teks}</p>
        </div>
        <figure>
          <GrafikSelingan />
          <figcaption className="sr-only">{SELINGAN_PENDUDUK.gambar}</figcaption>
        </figure>
      </section>

      <section id={REMPANG.id} className="bk-rempang" aria-labelledby="judul-rempang">
        <div>
          <h2 id="judul-rempang">{REMPANG.judul}</h2>
          <p className="bk-kapan">{REMPANG.waktu}</p>
        </div>
        {/* Kronologi Rempang belum ditautkan: halamannya menunggu persetujuan pemilik (PEDOMAN bagian 6). */}
        <p className="bk-teks">{REMPANG.teks}</p>
      </section>

      <section className="bk-lain" aria-labelledby="judul-lain">
        <h2 id="judul-lain">Baca Juga</h2>
        <div>{BACA_JUGA.flatMap((k) => k.slug.map((slug) => <Baca key={slug} slug={slug} label={k.kelompok} />))}</div>
        <p className="bk-tokoh">
          Tokoh di nama jalan:{" "}
          {TOKOH_JALAN.map((id, i) => (
            <span key={id}>
              {i > 0 && ", "}
              <Link href={`/cerita/nama-jalan/${id}`} prefetch={false}>
                {tokohPerId.get(id)!.nama}
              </Link>
            </span>
          ))}
          .
        </p>
      </section>

      <div className="bk-lipatan">
        <Lipat id="garis-waktu" judul="Garis Waktu Lengkap" isi={`${GARIS_WAKTU.length} peristiwa`}>
          <ul className="sj-legenda mt-0 mb-4" aria-label="Arti label">
            {LEGENDA.map((s) => (
              <li key={s}>
                <LencanaStatus status={s} /> <span className="sj-kecil">{ARTI[s]}</span>
              </li>
            ))}
          </ul>
          <GarisWaktu entri={GARIS_WAKTU} kategori={LABEL_KATEGORI} />
        </Lipat>

        <Lipat id="asal-nama" judul="Asal Nama Batam" isi={`${versi.length} versi`}>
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
        </Lipat>

        <Lipat id="perubahan-fisik" judul="Perubahan Fisik Kota" isi={`${KARTU_DULU.length} lokasi`}>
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
        </Lipat>

        <Lipat
          id="penduduk"
          judul="Penduduk"
          isi={`${PENDUDUK.length} angka, ${PENDUDUK[0].tahun} sampai ${PENDUDUK.at(-1)!.tahun}`}
        >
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
        </Lipat>

        <Lipat id="wisman" judul="Wisatawan Mancanegara" isi={`${WISMAN[0].tahun} sampai ${WISMAN.at(-1)!.tahun}`}>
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
        </Lipat>

        <Lipat id="bacaan" judul="Bacaan Lanjutan" isi={`${bacaan.length} judul`}>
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
        </Lipat>

        <Lipat id="rujukan" judul="Rujukan" isi="Dokumen resmi untuk delapan babak">
          <dl className="bk-rujukan">
            {BABAK.map((b, i) => (
              <div key={b.id}>
                <dt>
                  {i + 1}. {b.judul}
                </dt>
                {b.rujukan.map((r) => (
                  <dd key={r}>{r}</dd>
                ))}
              </div>
            ))}
          </dl>
        </Lipat>
      </div>
      <p className="sj-kecil mt-4">Terakhir diperbarui 31 Desember 2026.</p>
      <BukaLipatan />
    </div>
  );
}
