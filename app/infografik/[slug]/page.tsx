import Remah from "@/components/site/Remah";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import JsonLd from "@/components/site/JsonLd";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import IsiInfografik from "@/features/infografik/IsiInfografik";
import JajarPoster from "@/features/infografik/JajarPoster";
import "@/features/infografik/infografik.css";
import KakiTulisan from "@/features/jurnal/KakiTulisan";
import "@/features/jurnal/tulisan.css";
import { tanggalTulisan } from "@/features/jurnal/data";
import { tulisanPemuat } from "@/features/jurnal/susunan";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";
import { repoTayang } from "@/lib/jadwal-repo";

export const revalidate = 300;

export function generateStaticParams() {
  return repoTayang(INFOGRAFIK_REPO, new Date()).map((i) => ({ slug: i.slug }));
}

const cari = async (slug: string) => (await semuaInfografik()).find((i) => i.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const i = await cari((await params).slug);
  return i ? { title: i.judul, description: i.ringkasan } : {};
}

export default async function HalamanInfografik({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [semua, tulisan] = await Promise.all([semuaInfografik(), semuaTulisan()]);
  const i = semua.find((x) => x.slug === slug);
  if (!i) notFound();
  const pemuat = tulisanPemuat(slug, tulisan);
  const lain = semua.filter((x) => x.slug !== slug).slice(0, 4);

  return (
    <article className="bch-page ig-detail">
      <JsonLd
        data={grafLd(
          artikel({
            judul: i.judul,
            ringkasan: i.ringkasan,
            tanggal: i.tanggal,
            gambar: [i.gambar.src, `/infografik/${i.slug}/opengraph-image`],
            alamat: `/infografik/${i.slug}`,
            penulis: i.penulis,
          }),
          organisasi(),
        )}
      />
      <Remah jejak={[{ nama: "Infografik", href: "/infografik" }]} kini={i.judul} tampil={i.topik} />
      <h1>{i.judul}</h1>
      <p className="bch-tulisan-dek">{i.ringkasan}</p>
      <p className="bch-tulisan-byline">
        <span>
          Oleh{" "}
          <Link href="/tentang" prefetch={false}>
            {i.penulis}
          </Link>
        </span>
        <span className="tanggal">
          Terbit <time dateTime={i.tanggal}>{tanggalTulisan(i.tanggal)}</time>
        </span>
      </p>
      <figure className="ig-figur">
        <Image
          src={i.gambar.src}
          alt={`Infografik: ${i.judul}`}
          aria-describedby="ig-isi-teks"
          width={i.gambar.w}
          height={i.gambar.h}
          unoptimized
          priority
        />
        <figcaption>
          <a href={i.gambar.src} className="bch-aksi" target="_blank" rel="noopener noreferrer">
            Buka Gambar Penuh
          </a>
        </figcaption>
      </figure>
      <section className="ig-isi" aria-labelledby="ig-isi">
        <h2 id="ig-isi">Isi Infografik dalam Teks</h2>
        <IsiInfografik i={i} id="ig-isi-teks" />
        {i.sumber && <p className="ig-sumber">Data dari {i.sumber}</p>}
      </section>
      {pemuat.length > 0 && (
        <p>
          Dibahas di tulisan{" "}
          {pemuat.map((x, n) => (
            <Fragment key={x.slug}>
              {n > 0 && ", "}
              <Link href={`/jurnal/${x.slug}`} prefetch={false}>
                {x.judul}
              </Link>
            </Fragment>
          ))}
          .
        </p>
      )}
      {i.terkait && (
        <p>
          <Link href={i.terkait.href} className="bch-aksi" prefetch={false}>
            {i.terkait.teks} →
          </Link>
        </p>
      )}

      <KakiTulisan judul={i.judul} bacaan={[]} />

      {lain.length > 0 && (
        <section className="bch-seksi-rapat" aria-labelledby="ig-lain">
          <h2 id="ig-lain" className="bch-judul-seksi">
            Infografik Lain
          </h2>
          <JajarPoster kartu={lain.map((x) => ({ i: x, href: `/infografik/${x.slug}`, judul: x.judul, label: x.topik }))} />
        </section>
      )}
    </article>
  );
}
