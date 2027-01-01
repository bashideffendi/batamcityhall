import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  DAFTAR_KATEGORI,
  kaidahJudul,
  kategoriDariSlug,
  ledeKategori,
  SLUG_KATEGORI_LAMA,
  slugBaru,
  slugKategori,
  tempatDiKategori,
} from "@/features/direktori/data";
import HalamanKategori from "@/features/direktori/HalamanKategori";
import { diBatam } from "@/lib/judul";

export function generateStaticParams() {
  return [...DAFTAR_KATEGORI.map((k) => slugKategori(k.kategori)), ...SLUG_KATEGORI_LAMA].map((kategori) => ({
    kategori,
  }));
}

type Props = { params: Promise<{ kategori: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = kategoriDariSlug((await params).kategori);
  return k ? { title: diBatam(kaidahJudul(k.nama)), description: ledeKategori(k, tempatDiKategori(k.kategori).length) } : {};
}

export default async function Kategori({ params }: Props) {
  const { kategori } = await params;
  const baru = slugBaru(kategori);
  if (baru) permanentRedirect(`/info/direktori/${baru}`);
  const k = kategoriDariSlug(kategori);
  if (!k) notFound();
  return <HalamanKategori k={k} />;
}
