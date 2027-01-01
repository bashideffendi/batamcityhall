import { kaidahJudul } from "@/lib/judul";
import Ilustrasi from "@/components/site/Ilustrasi";
import PembukaHalaman from "@/components/site/PembukaHalaman";
import TautanKirim from "@/components/site/TautanKirim";
import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import BacaTulisan from "@/features/jurnal/BacaTulisan";
import { NavKampungTua } from "@/features/kampung-tua/Bagian";
import { daftarPenanda, ETIKA, JUMLAH, KAMPUNG, KISAH_NAMA, LAPISAN, type Kampung } from "@/features/kampung-tua/data";
import { IkonCeritaRakyat } from "@/features/kampung-tua/Ikon";
import { KISAH_KAMPUNG } from "@/features/kampung-tua/kisah";
import PetaKampungTuaMuat from "@/features/kampung-tua/PetaKampungTuaMuat";
import "@/features/budaya/melayu.css";
import "@/features/kampung-tua/kampung-tua.css";
import "@/features/kampung-tua/kisah.css";

// Tautan ke tulisan muncul sendiri begitu tulisan yang dijadwalkan tayang.
export const revalidate = 300;

const LEDE = "Kampung tua adalah permukiman yang sudah ada sebelum Batam dibangun sebagai kawasan industri.";

export const metadata: Metadata = {
  title: "Kampung Tua di Batam",
  description: LEDE,
};

function perKecamatan(isi: Kampung[]) {
  const grup = new Map<string, Kampung[]>();
  for (const k of isi) {
    const nama = k.kecamatan?.replace(/\s*\(.*\)$/, "") ?? "Tanpa Kecamatan";
    grup.set(nama, [...(grup.get(nama) ?? []), k]);
  }
  return [...grup.entries()];
}

const namaPendek = (k: Kampung) => k.nama.replace(/^Kampung (Tua )?/, "");

const SYARAT = [
  "Sudah ada sebelum Otorita Batam berdiri",
  "Belum pernah diganti rugi",
  "Punya bukti, seperti surat lama, kuburan tua, atau pohon berumur tua",
];

/** Empat hitungan yang paling sering dipakai, dari yang wilayahnya paling sempit. Semua angka ada di tabel di bawahnya. */
const HITUNGAN: { angka: number; nama: string; isi: string }[] = [
  { angka: 16, nama: "Ombudsman RI", isi: "Hanya Rempang dan Galang" },
  { angka: 33, nama: "SK Wali Kota, 2004", isi: "Daratan Batam, penetapan pertama" },
  { angka: 37, nama: "Rancangan Perda, 2019", isi: "Daratan Batam, angka yang dipakai sekarang" },
  { angka: 134, nama: "Badan Pertanahan Kota Batam", isi: "Daratan Batam ditambah pulau-pulau sekitarnya" },
];

/** Satu kampung: gambar, nama yang menaut ke halamannya, dan kisahnya. Seluruh kartunya bisa ditekan. */
function Kisah({ id, rupa }: { id: string; rupa: "utama" | "baris" | "kisi" | "pita" }) {
  const k = KISAH_KAMPUNG[id];
  const gambar = <Ilustrasi src={k.gambar} alt={k.alt} ukuran={rupa === "baris" ? "baris" : rupa === "kisi" ? "kisi" : "besar"} />;
  const isi = (
    <>
      <h3>
        <Link href={`/cerita/kampung-tua/${id}`} prefetch={false}>
          {k.nama}
        </Link>
      </h3>
      <p>{k.teks}</p>
      <BacaTulisan slug={k.tulisan} />
    </>
  );
  const kelas = { utama: "bm-utama", baris: "bm-baris", pita: "bm-pita", kisi: "" }[rupa];
  return (
    <article className={`ks-kartu ${kelas}`.trim()} data-kisah={id}>
      {gambar}
      {rupa === "baris" || rupa === "pita" ? <div>{isi}</div> : isi}
    </article>
  );
}

export default function KampungTua() {
  const penanda = daftarPenanda();
  const infoLapisan = LAPISAN.map((l) => ({
    id: l.id,
    nama: l.nama,
    kicker: l.kicker,
    total: KAMPUNG.filter((k) => k.lapisan === l.id).length,
  }));

  return (
    <div className="bch-page bm">
      <PembukaHalaman judul="Kampung Tua">
        <p className="bch-lede">{LEDE}</p>
      </PembukaHalaman>
      <p className="bch-note mt-3">Halaman ini tidak memuat batas wilayah, luas, atau status lahan.</p>
      <NavKampungTua aktif="daftar" />

      <PetaKampungTuaMuat penanda={penanda} lapisan={infoLapisan} />

      <section id="kisah" className="kt-bagian bch-seksi-rapat" aria-labelledby="judul-kisah-kampung">
        <h2 id="judul-kisah-kampung" className="bch-judul-seksi">Sepuluh Kampung dan Kisahnya</h2>
        <div className="bm-adat">
          <Kisah id="kt-nongsa-pantai" rupa="utama" />
          <div className="bm-tiga">
            <Kisah id="kt-kampung-melayu-batu-besar" rupa="baris" />
            <Kisah id="kt-batu-besar" rupa="baris" />
            <Kisah id="kt-tanjung-bemban" rupa="baris" />
          </div>
        </div>
        <div className="bm-dua ks-jeda" data-kolom="3">
          <Kisah id="kt-tanjung-uma" rupa="kisi" />
          <Kisah id="kt-tanjung-riau" rupa="kisi" />
          <Kisah id="kt-bagan" rupa="kisi" />
        </div>
        <Kisah id="hl-bulang-lintang" rupa="pita" />
        <div className="bm-dua">
          <Kisah id="hl-pulau-buluh" rupa="kisi" />
          <Kisah id="hl-belakang-padang" rupa="kisi" />
        </div>
      </section>

      <section id="apa-itu" className="kt-bagian bch-seksi-rapat" aria-labelledby="judul-apa-itu">
        <h2 id="judul-apa-itu" className="bch-judul-seksi">Apa Itu Kampung Tua</h2>
        <div className="bm-pita" data-balik="">
          <Ilustrasi src="/grafis/kampung-apa-itu.webp" alt="Kakek berpeci di serambi rumah panggung menunjukkan surat lama dari dalam peti" />
          <div>
            <p className="ks-pokok">
              Kelompok rumah tempat tinggal penduduk asli Batam dari sebelum 1970, saat pulau ini mulai dibangun.
            </p>
            <p>Pengertian itu dari Perda Kota Batam No. 2 Tahun 2004. Setahun kemudian Dinas Pertanahan menetapkan tiga syaratnya.</p>
            <ol className="ks-langkah">
              {SYARAT.map((s, i) => (
                <li key={s}>
                  <b aria-hidden="true">{i + 1}</b>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="daftar" className="kt-bagian bch-seksi-rapat" aria-labelledby="judul-daftar">
        <h2 id="judul-daftar" className="bch-judul-seksi">Semua {KAMPUNG.length} Kampung</h2>
        {LAPISAN.map((l) => {
          const isi = KAMPUNG.filter((k) => k.lapisan === l.id);
          return (
            <section key={l.id} className="ks-lapis" data-lapisan-daftar={l.id} aria-labelledby={`lapisan-${l.id}`}>
              <div className="ks-kepala">
                <h3 id={`lapisan-${l.id}`}>
                  {kaidahJudul(l.nama)} <span>{isi.length}</span>
                </h3>
                <p>{l.lede}</p>
              </div>
              <div className="ks-baris">
                {perKecamatan(isi).map(([kec, anggota]) => (
                  <div key={kec}>
                    <h4>{kec}</h4>
                    <ul className="ks-cip">
                      {anggota.map((k) => (
                        <li key={k.id} data-kampung={k.id}>
                          <Link href={`/cerita/kampung-tua/${k.id}`} prefetch={false}>
                            {namaPendek(k)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </section>

      <section id="jumlah" className="kt-bagian bch-seksi-rapat" aria-labelledby="judul-jumlah">
        <h2 id="judul-jumlah" className="bch-judul-seksi">Jumlahnya Tergantung Siapa yang Menghitung</h2>
        <ol className="ks-hitung" data-hitungan>
          {HITUNGAN.map((h) => (
            <li key={h.angka} style={{ "--n": h.angka / 134 } as CSSProperties}>
              <b>{h.angka}</b>
              <p>
                <strong>{h.nama}</strong>
                {h.isi}
              </p>
              <span aria-hidden="true" />
            </li>
          ))}
        </ol>
        <details className="ks-lipat">
          <summary>
            <h3>Semua Hitungan dan Asalnya</h3>
            <span>{JUMLAH.length} hitungan</span>
          </summary>
          <div className="bch-table-wrap">
            <table className="bch-table bch-tabel-tumpuk" data-tabel-jumlah>
              <thead>
                <tr>
                  <th scope="col">Angka</th>
                  <th scope="col">Dihitung Oleh</th>
                  <th scope="col">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {JUMLAH.map((b) => (
                  <tr key={b.angka}>
                    <td data-label="Angka">
                      <span className="bch-data">{b.angka}</span>
                      {b.konflik && (
                        <span className="bch-sel-kecil">
                          <span className="bch-badge" data-tone="caution">
                            Berbeda Versi
                          </span>
                        </span>
                      )}
                    </td>
                    <td data-label="Dihitung Oleh">{b.sumber}</td>
                    <td data-label="Keterangan">{b.konteks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p data-satu-data>
            Satu Data Batam, situs data Pemko, mencatat 37 kampung tua untuk 2020—2022. Data lain di sana menyebut 24
            lokasi per Juni 2024.
          </p>
          <ul data-pegangan>
            <li>
              Daratan Batam di halaman ini memakai daftar 37 dari Ranperda DPRD 2019 dan Rumpun Khazanah Warisan Batam
              (RKWB) 2016, satu-satunya daftar terbuka yang memuat nama, kelurahan, dan kecamatan sekaligus.
            </li>
            <li>Rempang dan Galang memakai 16 nama versi Ombudsman RI, yang memeriksa lapangan dengan merujuk SK 105/2004.</li>
            <li>Pulau sekitar belum punya daftar terbuka. Yang tampil hanya situs yang dasarnya jelas, misalnya cagar budaya SK Wali Kota No. 483/2022.</li>
          </ul>
        </details>
      </section>

      <section id="kisah-nama" className="kt-bagian bch-seksi-rapat" aria-labelledby="judul-kisah">
        <h2 id="judul-kisah" className="bch-judul-seksi">Asal Tiga Nama Tempat</h2>
        <p className="kt-cerita-label ks-label">
          <IkonCeritaRakyat /> Cerita rakyat, bukan catatan sejarah
        </p>
        <div className="bm-dua" data-kolom="3" data-kisah-nama>
          {KISAH_NAMA.map((n) => (
            <article key={n.nama} className={n.href ? "ks-kartu" : undefined}>
              <Ilustrasi src={n.gambar} alt={n.alt} ukuran="kisi" />
              <h3>
                {n.href ? (
                  <Link href={n.href} prefetch={false}>
                    {n.nama}
                  </Link>
                ) : (
                  n.nama
                )}
              </h3>
              <p>{n.kisah}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="etika" className="kt-bagian bch-seksi-rapat" aria-labelledby="judul-etika">
        <h2 id="judul-etika" className="bch-judul-seksi">Etika Berkunjung</h2>
        <div className="bm-pita">
          <Ilustrasi src="/grafis/kampung-etika.webp" alt="Tamu melepas sandal di kaki tangga rumah panggung, tuan rumah menunggu di pintu" />
          <div>
            <p className="ks-pokok">Kampung adalah rumah orang, bukan lokasi wisata.</p>
            <ol className="ks-langkah" data-kolom="2">
              {ETIKA.map((e, i) => (
                <li key={e}>
                  <b aria-hidden="true">{i + 1}</b>
                  <span>{e.replace(/ \(.*\)$/, "")}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <p className="bch-note mt-5" data-catatan-data>
        Data dihimpun pada November 2026. Sebagian lokasi masih perkiraan. <TautanKirim href="/koreksi">Kirim Koreksi</TautanKirim>
      </p>
    </div>
  );
}
