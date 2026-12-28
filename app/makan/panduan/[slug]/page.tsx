import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/site/JsonLd";
import { PanduanHalaman } from "@/features/makan/components/HalamanMakan";
import { getPanduan, panduan } from "@/features/makan/lib/panduan";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";
import { SITE_NAME } from "@/lib/site";

// Hanya panduan yang ada di data: slug lain langsung 404.
export function generateStaticParams() {
  return panduan.map((g) => ({ slug: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getPanduan(slug);
  if (!g) return {};
  return { title: g.judul("id"), description: g.dek("id") };
}

export default async function Halaman({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getPanduan(slug);
  if (!g) notFound();
  return (
    <>
      <JsonLd
        data={grafLd(
          artikel({
            judul: g.judul("id"),
            ringkasan: g.dek("id"),
            alamat: `/makan/panduan/${g.id}`,
            penulis: `Redaksi ${SITE_NAME}`,
          }),
          organisasi(),
        )}
      />
      <PanduanHalaman id={slug} />
    </>
  );
}
