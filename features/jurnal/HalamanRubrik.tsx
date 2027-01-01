import Link from "next/link";
import Remah from "@/components/site/Remah";
import type { Infografik } from "@/features/infografik/data";
import type { Jejak } from "@/lib/data-terstruktur";
import DaftarTulisan from "./DaftarTulisan";
import type { Tulisan } from "./data";
import { berinfografik } from "./susunan";

/** Namanya sudah menyala di menu, jadi judulnya hanya untuk pembaca layar. Halaman satu rubrik, dan halaman Liputan yang mengumpulkan semua rubriknya. */
export default function HalamanRubrik({
  nama,
  ket,
  jejak,
  tulisan,
  semua,
  infografik,
}: {
  nama: string;
  ket: string;
  jejak?: Required<Jejak>[];
  tulisan: Tulisan[];
  semua: Tulisan[];
  infografik: Infografik[];
}) {
  return (
    <div className="bch-page">
      {jejak && <Remah jejak={jejak} kini={nama} tampil={null} />}
      <h1 className="sr-only">{nama}</h1>
      <p className="bch-lede">{ket}</p>
      {tulisan.length > 0 ? (
        <DaftarTulisan tulisan={tulisan} berinfografik={berinfografik(infografik, semua)} />
      ) : (
        <p className="jd-kosong">
          Belum ada tulisan di {nama}. Yang sudah terbit ada di{" "}
          <Link href="/jurnal" prefetch={false}>
            Tulisan Terbaru
          </Link>
          , dan tulisan warga diterima lewat{" "}
          <Link href="/kirim-tulisan" prefetch={false}>
            Kirim Tulisan
          </Link>
          .
        </p>
      )}
    </div>
  );
}
