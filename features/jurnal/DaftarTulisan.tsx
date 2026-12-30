import Image from "next/image";
import Link from "next/link";
import LabelRubrik from "@/components/site/LabelRubrik";
import { salinanKecil } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import { tanggalKartu, type Tulisan } from "./data";
import "./daftar.css";

/**
 * Daftar tulisan satu halaman: yang terbaru besar dengan gambar di kiri, selebihnya kartu tiga kolom. `berinfografik`
 * berisi alamat tulisan yang memuat infografik.
 */
export default function DaftarTulisan({ tulisan, berinfografik }: { tulisan: Tulisan[]; berinfografik: ReadonlySet<string> }) {
  return (
    <ul className="jd-daftar" data-utama>
      {tulisan.map((t, n) => (
        <li key={t.slug}>
          <KartuTulisan t={t} infografik={berinfografik.has(t.slug)} utama={n === 0} />
        </li>
      ))}
    </ul>
  );
}

const Gambar = ({ t, segera = false }: { t: Tulisan; segera?: boolean }) => (
  <Image
    className="bch-grafis"
    src={salinanKecil(t.gambar) ?? versiIlustrasi(t.gambar)}
    alt=""
    width={720}
    height={480}
    unoptimized
    priority={segera}
  />
);

/** Tanda pada tulisan karangan yang hanya ada di laptop (features/jurnal/contoh.ts). */
const TandaContoh = ({ t }: { t: Tulisan }) => (t.contoh ? <span className="jd-contoh">Contoh</span> : null);

const Kaki = ({ t, infografik = false }: { t: Tulisan; infografik?: boolean }) => (
  <span className="jd-kaki">
    <b>{t.penulis}</b>
    <span>{tanggalKartu(t.tanggal)}</span>
    {infografik && <span>Dengan Infografik</span>}
  </span>
);

/** Kartu bergambar: label rubrik di sudut gambar, judul, garis putus-putus, lalu penulis dan tanggal. */
export function KartuTulisan({ t, infografik = false, utama = false }: { t: Tulisan; infografik?: boolean; utama?: boolean }) {
  return (
    <Link href={`/jurnal/${t.slug}`} prefetch={false} className="jd-kartu" data-utama={utama || undefined}>
      <span className="gambar">
        <Gambar t={t} segera={utama} />
        <LabelRubrik nama={t.rubrik} />
        <TandaContoh t={t} />
      </span>
      <span className="teks">
        <span className="judul">{t.judul}</span>
        {utama && <span className="ringkas">{t.ringkasan}</span>}
        <Kaki t={t} infografik={infografik} />
      </span>
    </Link>
  );
}

/** Baris bergambar kecil untuk daftar Terbaru: gambar di kiri, rubrik, judul, penulis, dan tanggal di kanan. */
export function BarisTulisan({ t }: { t: Tulisan }) {
  return (
    <Link href={`/jurnal/${t.slug}`} prefetch={false} className="jd-baris">
      <Gambar t={t} />
      <span className="teks">
        <span className="rubrik">
          {t.rubrik}
          <TandaContoh t={t} />
        </span>
        <span className="judul">{t.judul}</span>
        <Kaki t={t} />
      </span>
    </Link>
  );
}
