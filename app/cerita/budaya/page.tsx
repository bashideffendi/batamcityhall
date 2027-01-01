import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import PembukaHalaman from "@/components/site/PembukaHalaman";
import { CERITA_TRADISI, daftarTradisi, daftarWarisan, KATEGORI_BUDAYA, type KategoriBudaya, type TradisiPublik } from "@/features/budaya/data";
import SaringBudaya from "@/features/budaya/SaringBudaya";
import BacaTulisan from "@/features/jurnal/BacaTulisan";
import "@/features/kampung-tua/kisah.css";
import "@/features/budaya/melayu.css";

// Tautan ke tulisan yang dijadwalkan muncul sendiri setelah waktunya.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Budaya Melayu di Batam",
  description:
    "Adat, permainan rakyat, tari, musik, sastra, busana, makanan, rumah, dan perahu Melayu di Batam dan Kepulauan Riau.",
};

const TRADISI = new Map(daftarTradisi().map((t) => [t.id, t]));
const t = (id: string) => TRADISI.get(id)!;

/** Lebar gambar di layar: besar untuk kartu utama, pita, dan kartu dua; kecil untuk baris. */
const UKURAN = { besar: "(max-width: 760px) 100vw, 700px", baris: "(max-width: 760px) 128px, 210px" };

function Gambar({ t, ukuran = "besar" }: { t: TradisiPublik; ukuran?: keyof typeof UKURAN }) {
  const src = `/grafis/budaya/${t.gambar}`;
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element -- dua ukuran sudah disiapkan di public/grafis/budaya */}
      <img src={`${src}.webp`} srcSet={`${src}-kecil.webp 640w, ${src}.webp 1400w`} sizes={UKURAN[ukuran]} width={1400} height={933} alt={t.alt ?? ""} loading="lazy" decoding="async" />
    </figure>
  );
}

const Acara = ({ t }: { t: TradisiPublik }) =>
  t.acara && (
    <Link className="bm-acara" href={`/things-to-do#${t.acara}`} prefetch={false}>
      Lihat Acaranya
    </Link>
  );

const Fakta = ({ t }: { t: TradisiPublik }) =>
  t.fakta && (
    <dl className="bm-fakta">
      {t.fakta.map(([nama, isi]) => (
        <div key={nama}>
          <dt>{nama}</dt>
          <dd>{isi}</dd>
        </div>
      ))}
    </dl>
  );

/** Satu kartu besar di samping tiga baris kecil. */
function Utama({ id, baris, balik = false }: { id: string; baris: string[]; balik?: boolean }) {
  return (
    <div className="bm-adat" data-balik={balik ? "" : undefined}>
      <article className="bm-utama" id={id} data-tradisi={id}>
        <Gambar t={t(id)} />
        <h3>{t(id).nama}</h3>
        <p>{t(id).penjelasan}</p>
        <BacaTulisan slug={CERITA_TRADISI[id]} />
      </article>
      <div className="bm-tiga">
        {baris.map((b) => (
          <article key={b} className="bm-baris" id={b} data-tradisi={b}>
            <Gambar t={t(b)} ukuran="baris" />
            <div>
              <h3>{t(b).nama}</h3>
              <p>{t(b).penjelasan}</p>
              <Acara t={t(b)} />
              <BacaTulisan slug={CERITA_TRADISI[b]} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/** Gambar di satu sisi, isi di sisi lain, selebar halaman. */
function Pita({ id, balik = false, children }: { id: string; balik?: boolean; children?: ReactNode }) {
  return (
    <article className="bm-pita" id={id} data-tradisi={id} data-balik={balik ? "" : undefined}>
      <Gambar t={t(id)} />
      <div>
        <h3>{t(id).nama}</h3>
        <p>{t(id).penjelasan}</p>
        {children}
        <BacaTulisan slug={CERITA_TRADISI[id]} />
      </div>
    </article>
  );
}

const Langkah = ({ id }: { id: string }) => (
  <ol className="bm-langkah">
    {t(id).langkah!.map((l, i) => (
      <li key={l}>
        <b aria-hidden="true">{i + 1}</b>
        {l}
      </li>
    ))}
  </ol>
);

const Kartu = ({ id }: { id: string }) => (
  <article id={id} data-tradisi={id}>
    <Gambar t={t(id)} />
    <h3>{t(id).nama}</h3>
    <p>{t(id).penjelasan}</p>
    <Fakta t={t(id)} />
    <BacaTulisan slug={CERITA_TRADISI[id]} />
  </article>
);

const Bait = ({ baris }: { baris: string[] }) => (
  <p>
    {baris.map((b) => (
      <span key={b}>{b}</span>
    ))}
  </p>
);

const ISI: Record<KategoriBudaya, ReactNode> = {
  adat: (
    <>
      <Utama id="tr-001" baris={["tr-002", "tr-008", "tr-009"]} />
      <Pita id="tr-014">
        <Langkah id="tr-014" />
      </Pita>
    </>
  ),
  permainan: (
    <>
      <div className="bm-dua">
        <Kartu id="tr-016" />
        <Kartu id="tr-017" />
      </div>
      <Pita id="tr-018" balik>
        <Fakta t={t("tr-018")} />
      </Pita>
    </>
  ),
  tari: (
    <>
      <Pita id="tr-007">
        <Langkah id="tr-007" />
      </Pita>
      <div className="bm-dua" data-kolom="3">
        <Kartu id="tr-005" />
        <Kartu id="tr-006" />
        <Kartu id="tr-010" />
      </div>
    </>
  ),
  musik: <Utama id="tr-019" baris={["tr-020", "tr-012", "tr-011"]} balik />,
  sastra: (
    <>
      <Pita id="tr-004">
        <div className="bm-bait">
          {t("tr-004").bait!.map((b) => (
            <Bait key={b[0] + b[1]} baris={b} />
          ))}
        </div>
      </Pita>
      <Pita id="tr-003" balik>
        <dl className="bm-pantun">
          <div>
            <dt>Sampiran</dt>
            <dd>
              <Bait baris={t("tr-003").pantun!.slice(0, 2)} />
            </dd>
          </div>
          <div>
            <dt>Isi</dt>
            <dd>
              <Bait baris={t("tr-003").pantun!.slice(2)} />
            </dd>
          </div>
        </dl>
      </Pita>
    </>
  ),
  busana: (
    <div className="bm-busana">
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element -- dua ukuran sudah disiapkan di public/grafis/budaya */}
        <img src="/grafis/budaya/busana.webp" srcSet="/grafis/budaya/busana-kecil.webp 640w, /grafis/budaya/busana.webp 1100w" sizes="(max-width: 760px) 100vw, 560px" alt="Perempuan berbaju kurung dan laki-laki berbaju teluk belanga, berkain samping, dan bertanjak" loading="lazy" decoding="async" />
      </figure>
      <ul>
        {["tr-013", "tr-021", "tr-022"].map((b) => (
          <li key={b} id={b} data-tradisi={b}>
            <h3>{t(b).nama}</h3>
            <p>{t(b).penjelasan}</p>
          </li>
        ))}
      </ul>
    </div>
  ),
  makanan: (
    <div className="bm-dua">
      <Kartu id="tr-023" />
      <Kartu id="tr-024" />
    </div>
  ),
  rumah: (
    <div className="bm-dua">
      <Kartu id="tr-025" />
      <Kartu id="tr-026" />
    </div>
  ),
};

export default function HalamanBudaya() {
  return (
    <div className="bch-page bm">
      <PembukaHalaman judul="Budaya Melayu" />
      <SaringBudaya
        bagian={KATEGORI_BUDAYA.map((k) => ({ ...k, isi: ISI[k.slug] }))}
        penutup={
          <section className="bm-warisan" aria-labelledby="bm-warisan">
            <h2 id="bm-warisan" className="bch-judul-seksi">
              Diakui sebagai Warisan Budaya
            </h2>
            <ul>
              {daftarWarisan().map((w) => (
                <li key={w.nama}>
                  <b>{w.tahun}</b>
                  <span>{w.nama}</span>
                  <small>{w.unesco ? `${w.wilayah}, UNESCO ${w.unesco}` : w.wilayah}</small>
                </li>
              ))}
            </ul>
            <p>
              Tahunnya adalah tahun penetapan sebagai Warisan Budaya Takbenda Indonesia. Sebagian besar tradisi di halaman
              ini milik Melayu Kepulauan Riau, bukan hanya Batam.
            </p>
            <Link href="/cerita/kamus" className="bch-aksi" prefetch={false}>
              Kamus Melayu Kepri dan Bahasa Batam <span aria-hidden="true">→</span>
            </Link>
          </section>
        }
      />
    </div>
  );
}
