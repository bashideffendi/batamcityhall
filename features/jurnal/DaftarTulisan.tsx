import Image from "next/image";
import Link from "next/link";
import { salinanKecil } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import { tanggalTulisan, type Tulisan } from "./data";
import { labelTulisan } from "./rubrik";
import "./daftar.css";

/** Tulisan berjajar ke bawah dengan gambar besar. `berinfografik` berisi alamat tulisan yang memuat infografik. */
export default function DaftarTulisan({
  tulisan,
  berinfografik,
  segera = false,
}: {
  tulisan: Tulisan[];
  berinfografik: ReadonlySet<string>;
  /** Daftar ini ada di layar pertama, jadi gambar pertamanya dimuat lebih dulu. */
  segera?: boolean;
}) {
  return (
    <ul className="bch-jurnal-daftar">
      {tulisan.map((t, n) => (
        <li key={t.slug}>
          <Link href={`/jurnal/${t.slug}`} prefetch={false}>
            <Image
              className="bch-grafis"
              src={salinanKecil(t.gambar) ?? versiIlustrasi(t.gambar)}
              alt=""
              width={720}
              height={480}
              unoptimized
              priority={segera && n === 0}
            />
            <span className="teks">
              <span className="bch-kicker">{labelTulisan(t)}</span>
              <span className="judul">{t.judul}</span>
              <span className="ringkas">{t.ringkasan}</span>
              <span className="bch-data">
                {t.penulis} · {tanggalTulisan(t.tanggal)}
                {berinfografik.has(t.slug) && " · Dengan Infografik"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Tiga tulisan berdampingan di baris satu rubrik. Rubriknya sudah tertulis di kepala baris, jadi labelnya topik saja. */
export function KartuTulisan({ tulisan, berinfografik }: { tulisan: Tulisan[]; berinfografik: ReadonlySet<string> }) {
  return (
    <ul className="jd-kartu">
      {tulisan.map((t) => (
        <li key={t.slug}>
          <Link href={`/jurnal/${t.slug}`} prefetch={false}>
            <Image
              className="bch-grafis"
              src={salinanKecil(t.gambar) ?? versiIlustrasi(t.gambar)}
              alt=""
              width={720}
              height={480}
              unoptimized
            />
            <span className="teks">
              {t.topik && <span className="bch-kicker">{t.topik}</span>}
              <span className="judul">{t.judul}</span>
              <span className="bch-data">
                {tanggalTulisan(t.tanggal)}
                {berinfografik.has(t.slug) && " · Dengan Infografik"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
