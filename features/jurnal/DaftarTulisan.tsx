import Link from "next/link";
import LabelRubrik from "@/components/site/LabelRubrik";
import { salinanKecil, salinanMini } from "@/lib/gambar-kecil";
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

/** Lebar kartu biasa: 104 px di ponsel, separuh halaman di tablet, sepertiga di laptop. */
const UKURAN_KARTU = "(max-width: 700px) 104px, (max-width: 1023px) 50vw, 380px";
/** Kartu pertama satu bagian selebar layar di ponsel. */
const UKURAN_PERTAMA = "(max-width: 1023px) 100vw, 380px";
const UKURAN_UTAMA = "(max-width: 700px) 100vw, 700px";

/** `sempit` untuk gambar selebar jempol, yang cukup dengan salinan 384 px. */
const Gambar = ({ t, segera = false, sempit = false, ukuran = UKURAN_KARTU }: { t: Tulisan; segera?: boolean; sempit?: boolean; ukuran?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- dua ukuran sudah disiapkan tools/grafis/kecil.py
  <img
    className="bch-grafis"
    {...sumberKartu(t.gambar, sempit, ukuran)}
    alt=""
    width={720}
    height={480}
    loading={segera ? "eager" : "lazy"}
    fetchPriority={segera ? "high" : undefined}
    decoding="async"
  />
);

/** Di ponsel kartu biasa hanya memuat gambar 104 px, jadi ditawari salinan 384 px juga. */
function sumberKartu(gambar: string, sempit: boolean, ukuran: string) {
  const mini = salinanMini(gambar);
  const besar = salinanKecil(gambar) ?? versiIlustrasi(gambar);
  if (sempit) return { src: mini ?? besar };
  return mini ? { src: besar, srcSet: `${mini} 384w, ${besar} 768w`, sizes: ukuran } : { src: besar };
}

/** Tanda pada tulisan karangan yang hanya ada di laptop (features/jurnal/contoh.ts). */
const TandaContoh = ({ t }: { t: Tulisan }) => (t.contoh ? <span className="jd-contoh">Contoh</span> : null);

const Kaki = ({ t, infografik = false }: { t: Tulisan; infografik?: boolean }) => (
  <span className="jd-kaki">
    <b>{t.penulis}</b>
    <span>
      {tanggalKartu(t.tanggal)}
      {infografik && " · Dengan Infografik"}
    </span>
  </span>
);

/** Kartu bergambar: label rubrik di sudut gambar, judul, garis putus-putus, lalu penulis dan tanggal. */
export function KartuTulisan({ t, infografik = false, utama = false, pertama = false }: { t: Tulisan; infografik?: boolean; utama?: boolean; pertama?: boolean }) {
  return (
    <Link href={`/jurnal/${t.slug}`} prefetch={false} className="jd-kartu" data-utama={utama || undefined}>
      <span className="gambar">
        <Gambar t={t} segera={utama} ukuran={utama ? UKURAN_UTAMA : pertama ? UKURAN_PERTAMA : UKURAN_KARTU} />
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
      <Gambar t={t} sempit />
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
