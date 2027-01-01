import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  alamatJenisLama,
  bacaJenis,
  DAFTAR_KATEGORI,
  jenisDiKategori,
  kaidahJudul,
  kategoriDariSlug,
  MIN_SUB_DICARI,
  slugBaru,
  slugKategori,
  slugSub,
} from "@/features/direktori/data";
import HalamanKategori from "@/features/direktori/HalamanKategori";
import { diBatam } from "@/lib/judul";
import { ROBOTS_KOSONG } from "@/lib/site";

export function generateStaticParams() {
  return [
    ...DAFTAR_KATEGORI.flatMap((k) =>
      jenisDiKategori(k.kategori).map((j) => ({ kategori: slugKategori(k.kategori), sub: slugSub(j.id) })),
    ),
    ...alamatJenisLama(),
  ];
}

type Props = { params: Promise<{ kategori: string; sub: string }> };

function baca(kategori: string, sub: string) {
  const k = kategoriDariSlug(kategori);
  const isi = k && bacaJenis(k.kategori, sub);
  return k && isi ? { k, isi } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kategori, sub } = await params;
  const h = baca(kategori, sub);
  if (!h || !("jenis" in h.isi)) return {};
  const { jenis } = h.isi;
  const nama = kaidahJudul(jenis.nama);
  const judul = jenis.id === "lainnya" ? `${h.k.nama}: ${nama}` : nama;
  return {
    title: diBatam(judul),
    description: `Daftar ${jenis.jumlah.toLocaleString("id-ID")} tempat di kategori ${nama} di Batam, dengan alamat, peta, dan petunjuk arah.`,
    ...(jenis.jumlah < MIN_SUB_DICARI || jenis.id === "lainnya" ? { robots: ROBOTS_KOSONG } : {}),
  };
}

export default async function HalamanJenis({ params }: Props) {
  const { kategori, sub } = await params;
  const baru = slugBaru(kategori);
  const h = baca(baru ?? kategori, sub);
  if (!h) notFound();
  const jenis = "alih" in h.isi ? h.isi.alih : slugSub(h.isi.jenis.id);
  if (baru || "alih" in h.isi) permanentRedirect(`/info/direktori/${baru ?? kategori}${jenis ? `/${jenis}` : ""}`);
  return <HalamanKategori k={h.k} jenis={h.isi.jenis} />;
}
