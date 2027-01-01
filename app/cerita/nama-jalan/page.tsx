import type { Metadata } from "next";
import Ilustrasi from "@/components/site/Ilustrasi";
import PembukaHalaman from "@/components/site/PembukaHalaman";
import { KIRIMAN_AKTIF } from "@/lib/site";
import Link from "next/link";
import type { ReactNode } from "react";
import BacaTulisan from "@/features/jurnal/BacaTulisan";
import { IkonCeritaRakyat } from "@/features/kampung-tua/Ikon";
import { BACAAN, GARIS_TANPA_KARTU, JALAN_PETA, PENAMAAN, PENAMAAN_RESMI, RELASI, TOKOH } from "@/features/nama-jalan/data";
import DiagramRelasi, { RelasiTeks } from "@/features/nama-jalan/DiagramRelasi";
import { KISAH_TOKOH, NAMA_PENDEK } from "@/features/nama-jalan/kisah";
import BukaLipatan from "@/features/sejarah/BukaLipatan";
import PetaNamaJalan from "@/features/nama-jalan/PetaNamaJalan";
import "@/features/budaya/melayu.css";
import "@/features/kampung-tua/kampung-tua.css";
import "@/features/kampung-tua/kisah.css";
import "@/features/nama-jalan/nama-jalan.css";

// Tautan ke tulisan muncul sendiri begitu tulisan yang dijadwalkan tayang.
export const revalidate = 300;

const LEDE = "Nama tokoh-tokoh ini dipakai untuk jalan, jembatan, dan gedung di Batam.";

export const metadata: Metadata = {
  title: "Siapa di Balik Nama Jalan di Batam",
  description: LEDE,
};

/** Nama kelompok di daftar tokoh. Kelompok a yang paling panjang dijelaskan di baris kecilnya. */
const KELOMPOK: { id: string; nama: string; ket?: string }[] = [
  { id: "a", nama: "Kerajaan Melayu", ket: "Riau-Lingga, Johor, Malaka, dan Riau daratan" },
  { id: "b", nama: "Hikayat dan Legenda", ket: "Cerita rakyat, bukan catatan sejarah" },
  { id: "e", nama: "Tokoh Lokal dan Adat" },
  { id: "d", nama: "Pembangunan Batam" },
  { id: "c", nama: "Tokoh Nasional" },
];
const HIKAYAT = ["hang_tuah", "hang_jebat", "hang_kasturi", "hang_lekir", "hang_lekiu"];

const namaPendek = (id: string, nama: string) => NAMA_PENDEK[id] ?? nama;
const namaTokoh = new Map(TOKOH.map((t) => [t.id, namaPendek(t.id, t.nama)]));

const Cip = ({ id }: { id: string }) => (
  <Link href={`/cerita/nama-jalan/${id}`} prefetch={false}>
    {namaTokoh.get(id)}
  </Link>
);

/** Satu tokoh: gambar, nama yang menaut ke halamannya, tempat yang memakai namanya, dan kisahnya. */
function Kisah({ id, rupa }: { id: string; rupa: "utama" | "baris" | "kisi" }) {
  const k = KISAH_TOKOH[id];
  const isi = (
    <>
      <h3>
        <Link href={`/cerita/nama-jalan/${id}`} prefetch={false}>
          {k.nama}
        </Link>
      </h3>
      <p className="ks-pakai">{k.pakai}</p>
      <p>{k.teks}</p>
      <BacaTulisan slug={k.tulisan} />
    </>
  );
  const kelas = { utama: "bm-utama", baris: "bm-baris", kisi: "" }[rupa];
  return (
    <article className={`ks-kartu ${kelas}`.trim()} data-kisah={id}>
      <Ilustrasi src={k.gambar} alt={k.alt} ukuran={rupa === "utama" ? "besar" : rupa} />
      {rupa === "baris" ? <div>{isi}</div> : isi}
    </article>
  );
}

function Lipat({ id, judul, isi, children }: { id: string; judul: string; isi: string; children: ReactNode }) {
  return (
    <details id={id} className="ks-lipat">
      <summary>
        <h3>{judul}</h3>
        <span>{isi}</span>
      </summary>
      {children}
    </details>
  );
}

export default function NamaJalan() {
  const sahabat = KISAH_TOKOH.hang_tuah;
  return (
    <div className="bch-page bm">
      <PembukaHalaman judul="Siapa di Balik Nama Jalan">
        <p className="bch-lede">{LEDE}</p>
      </PembukaHalaman>

      <section id="peta" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-peta">
        <h2 id="judul-peta" className="bch-judul-seksi">Peta Jalan</h2>
        <PetaNamaJalan jalan={JALAN_PETA} />
      </section>

      <section id="kisah" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-kisah">
        <h2 id="judul-kisah" className="bch-judul-seksi">Kisah Tokohnya</h2>
        <div className="bm-adat">
          <Kisah id="raja_haji_fisabilillah" rupa="utama" />
          <div className="bm-tiga">
            <Kisah id="engku_putri" rupa="baris" />
            <Kisah id="raja_ali_haji" rupa="baris" />
            <Kisah id="nong_isa" rupa="baris" />
          </div>
        </div>
        <article className="bm-pita" data-balik="" data-kisah="hang_tuah">
          <Ilustrasi src={sahabat.gambar} alt={sahabat.alt} />
          <div>
            <h3>{sahabat.nama}</h3>
            <p>{sahabat.teks}</p>
            <ul className="ks-cip ks-cip-pita">
              {HIKAYAT.map((id) => (
                <li key={id}>
                  <Cip id={id} />
                </li>
              ))}
            </ul>
          </div>
        </article>
        <div className="bm-dua" data-kolom="3">
          <Kisah id="sultan_mahmud_riayat_syah" rupa="kisi" />
          <Kisah id="embung_fatimah" rupa="kisi" />
          <Kisah id="raja_ali_kelana" rupa="kisi" />
        </div>
        <div className="bm-dua ks-jeda" data-kolom="3">
          <Kisah id="hang_nadim" rupa="kisi" />
          <Kisah id="ibnu_sutowo" rupa="kisi" />
          <Kisah id="bj_habibie" rupa="kisi" />
        </div>
      </section>

      <section id="tokoh" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-tokoh">
        <h2 id="judul-tokoh" className="bch-judul-seksi">Semua {TOKOH.length} Tokoh</h2>
        <div className="ks-baris" data-daftar-tokoh>
          {KELOMPOK.map((g) => (
            <div key={g.id} data-kelompok={g.id}>
              <h3>
                {g.id === "b" && <IkonCeritaRakyat />} {g.nama}
                {g.ket && <small>{g.ket}</small>}
              </h3>
              <ul className="ks-cip">
                {TOKOH.filter((t) => t.kelompok === g.id).map((t) => (
                  <li key={t.id} data-tokoh={t.id}>
                    <Cip id={t.id} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="relasi" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-relasi">
        <h2 id="judul-relasi" className="bch-judul-seksi">Silsilah dan Hubungan</h2>
        <p className="nj-catatan" data-catatan-raja-ali>
          Ada tiga Raja Ali yang berbeda orang: ayah Nong Isa, Raja Ali Haji si pujangga, dan Raja Ali Kelana. Kotak
          bergaris putus-putus untuk tokoh hikayat.
        </p>
        <DiagramRelasi />
      </section>

      <section id="penetapan" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-penetapan">
        <h2 id="judul-penetapan" className="bch-judul-seksi">Penamaan Resmi</h2>
        <ul className="ks-angka" data-penamaan-resmi>
          {PENAMAAN_RESMI.map((p) => (
            <li key={p.pokok}>
              <b>{p.pokok}</b>
              <p>{p.isi}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="rincian" className="nj-bagian bch-seksi-rapat" aria-labelledby="judul-rincian">
        <h2 id="judul-rincian" className="bch-judul-seksi">Daftar Lengkap</h2>
        <Lipat id="daftar-nama" judul="Nama Tempat dan Tokohnya" isi={`${PENAMAAN.length} nama`}>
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
          <p>Daftar ruas jalan berasal dari rilis Dinas Perhubungan 2011. Sebagian nama mungkin sudah berganti.</p>
        </Lipat>
        <Lipat id="relasi-teks" judul="Hubungan Antartokoh" isi={`${RELASI.length} hubungan`}>
          <RelasiTeks />
        </Lipat>
        <Lipat id="garis-keluarga" judul="Garis Keluarga Lain" isi={`${GARIS_TANPA_KARTU.length} garis`}>
          <dl className="bch-kartu-fakta" data-garis-tanpa-kartu>
            {GARIS_TANPA_KARTU.map((g) => (
              <div key={g.judul}>
                <dt>{g.judul}</dt>
                <dd>{g.isi}</dd>
              </div>
            ))}
          </dl>
        </Lipat>
        <Lipat id="bacaan" judul="Bacaan Lanjutan" isi={`${BACAAN.length} bacaan`}>
          <ul data-bacaan>
            {BACAAN.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Lipat>
        {KIRIMAN_AKTIF && (
          <p className="bch-note mt-5">
            Ada yang keliru atau terlewat? <Link href="/koreksi">Kirim Koreksi</Link>
          </p>
        )}
      </section>
      <BukaLipatan />
    </div>
  );
}
