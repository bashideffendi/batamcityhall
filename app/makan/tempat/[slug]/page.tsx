import { bagikan } from "@/lib/bagikan";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/site/JsonLd";
import { tempatPerId } from "@/features/direktori/data";
import HujanKecamatan from "@/features/direktori/HujanKecamatan";
import { terminalDariMakan } from "@/features/jalan/feri-data";
import FeriTerakhirMuat from "@/features/jalan/FeriTerakhirMuat";
import DetailView from "@/features/makan/components/DetailView";
import { categoryMap, ferryMap, getPlace, places } from "@/features/makan/lib/data";
import { grafLd, tempatMakan } from "@/lib/data-terstruktur";

// Hanya tempat yang ada di data: slug lain langsung 404.
export function generateStaticParams() {
  return places.map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getPlace(slug);
  if (!p) return {};
  const jenis = categoryMap[p.category]?.name_id;
  // Keterangan yang pendek dilengkapi dengan isi halamannya, supaya hasil pencarian tidak hanya satu frasa.
  const keterangan = p.desc_id.length < 90 ? `${p.desc_id} ${jenis ? `${jenis}. ` : ""}Alamat, jam buka, dan titiknya di peta.` : p.desc_id;
  return { title: p.name, description: keterangan, openGraph: bagikan(p.name, keterangan, false) };
}

export default async function Halaman({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tempat = getPlace(slug);
  if (!tempat) notFound();
  const kecamatan = tempatPerId.get(slug)?.kecamatan;
  const terminal = terminalDariMakan(tempat.nearestFerryId);
  return (
    <>
      <JsonLd data={grafLd(tempatMakan(tempat, categoryMap[tempat.category]?.name_id))} />
      <DetailView
        slug={slug}
        cuaca={kecamatan ? <HujanKecamatan kecamatan={kecamatan} /> : null}
        feri={
          terminal ? (
            <FeriTerakhirMuat terminal={terminal} namaTerminal={ferryMap[tempat.nearestFerryId]?.label} />
          ) : null
        }
      />
    </>
  );
}
