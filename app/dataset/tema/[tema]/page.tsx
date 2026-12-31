import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import IkonKomik from "@/components/site/IkonKomik";
import Remah from "@/components/site/Remah";
import { barisDataset, datasetDiTema, IKON_TEMA, TEMA, temaDari } from "@/features/dataset/data";
import SaringTema from "@/features/dataset/SaringTema";
import "@/features/dataset/dataset.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return TEMA.map((t) => ({ tema: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ tema: string }> }): Promise<Metadata> {
  const t = temaDari((await params).tema);
  return t
    ? { title: `Dataset Batam: ${t.nama}`, description: `${t.jumlah} dataset tentang Kota Batam bertema ${t.nama}, dengan pratinjau isi dan nama penyedianya.` }
    : {};
}

export default async function TemaDataset({ params }: { params: Promise<{ tema: string }> }) {
  const t = temaDari((await params).tema);
  if (!t) notFound();
  return (
    <div className="bch-page">
      <Remah jejak={[{ nama: "Dataset", href: "/dataset" }]} kini={t.nama} />
      <div className="ds-dua">
        <nav className="ds-sisi" aria-label="Tema Dataset">
          <ul>
            {TEMA.map((x) => (
              <li key={x.id}>
                <Link href={`/dataset/tema/${x.id}`} prefetch={false} aria-current={x.id === t.id ? "page" : undefined}>
                  <IkonKomik nama={IKON_TEMA[x.id]} ukuran={30} />
                  <span>{x.nama}</span>
                  <small>{x.jumlah.toLocaleString("id-ID")}</small>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ds-isi">
          <header className="ds-kepala">
            <IkonKomik nama={IKON_TEMA[t.id]} ukuran={72} />
            <div>
              <h1>{t.nama}</h1>
              <p>{t.jumlah.toLocaleString("id-ID")} dataset</p>
            </div>
          </header>
          <SaringTema nama={t.nama} baris={datasetDiTema(t.id).map(barisDataset)} />
        </div>
      </div>
    </div>
  );
}
