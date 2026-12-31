import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BacaanHalaman from "@/features/jurnal/BacaanHalaman";
import { HidanganHalaman } from "@/features/makan/components/HalamanMakan";
import { categoryCounts, categoryMap } from "@/features/makan/lib/data";
import { DEK_HIDANGAN, kategoriDariSlug, semuaSlugHidangan } from "@/features/makan/lib/hidangan";

export const revalidate = 3600;

export function generateStaticParams() {
  return semuaSlugHidangan.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const kategori = kategoriDariSlug(slug);
  if (!kategori) return {};
  return {
    title: categoryMap[kategori].name_id,
    description: `Daftar ${categoryCounts[kategori] ?? 0} tempat makan ${categoryMap[kategori].name_id} di Batam, dengan alamat, jam buka, dan petanya. ${DEK_HIDANGAN[kategori]?.id ?? ""}`.trim(),
  };
}

export default async function Halaman({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!kategoriDariSlug(slug)) notFound();
  return <HidanganHalaman slug={slug} bacaan={<BacaanHalaman href={`/makan/hidangan/${slug}`} />} />;
}
