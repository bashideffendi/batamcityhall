import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bacaJuga, TULISAN } from "@/features/jurnal/data";
import TulisanLengkap from "@/features/jurnal/TulisanLengkap";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { repoTayang } from "@/lib/jadwal-repo";

export const revalidate = 300;

const cariTulisan = async (slug: string) => (await semuaTulisan()).find((t) => t.slug === slug);

export function generateStaticParams() {
  return repoTayang(TULISAN, new Date()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = await cariTulisan(slug);
  return t
    ? { title: t.contoh ? `Contoh: ${t.judul}` : t.judul, description: t.ringkasan, authors: [{ name: t.penulis }], ...(t.contoh ? { robots: { index: false, follow: false } } : {}) }
    : {};
}

export default async function HalamanTulisan({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [semua, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  const t = semua.find((x) => x.slug === slug);
  if (!t) notFound();
  return <TulisanLengkap t={t} bacaan={bacaJuga(t, semua, infografik)} infografik={infografik} />;
}
