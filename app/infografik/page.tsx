import type { Metadata } from "next";
import Link from "next/link";
import PembukaBagian from "@/components/site/PembukaBagian";
import Cuplikan from "@/features/infografik/Cuplikan";
import "@/features/infografik/infografik.css";
import { tanggalTulisan } from "@/features/jurnal/data";
import { semuaInfografik } from "@/features/konten/baca";

export const metadata: Metadata = {
  title: "Infografik",
  description: "Data Batam dalam satu gambar.",
};

export const revalidate = 300;

export default async function DaftarInfografik() {
  const daftar = await semuaInfografik();
  return (
    <div className="bch-page">
      <PembukaBagian id="infografik" />
      <ul className="ig-kisi">
        {daftar.map((i, n) => (
          <li key={i.slug}>
            <Link href={`/infografik/${i.slug}`} prefetch={false} className="ig-kartu">
              <Cuplikan i={i} segera={n < 3} />
              <span className="ig-kartu-teks">
                <span className="bch-kicker">{i.rubrik}</span>
                <span className="ig-kartu-judul">{i.judul}</span>
                <span className="ig-kartu-ringkas">{i.ringkasan}</span>
                <span className="bch-data">{tanggalTulisan(i.tanggal)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
