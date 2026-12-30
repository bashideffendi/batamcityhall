import Remah from "@/components/site/Remah";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import JsonLd from "@/components/site/JsonLd";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import Cuplikan from "@/features/infografik/Cuplikan";
import IsiInfografik from "@/features/infografik/IsiInfografik";
import Poster from "@/features/infografik/Poster";
import "@/features/infografik/infografik.css";
import KakiTulisan from "@/features/jurnal/KakiTulisan";
import "@/features/jurnal/tulisan.css";
import { tanggalTulisan } from "@/features/jurnal/data";
import { tulisanPemuat } from "@/features/jurnal/susunan";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";

export const revalidate = 300;

export function generateStaticParams() {
  return INFOGRAFIK_REPO.map((i) => ({ slug: i.slug }));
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
  const lain = semua.filter((x) => x.slug !== slug).slice(0, 3);

  return (
    <article className="bch-page ig-detail">
      <JsonLd
        data={grafLd(
          artikel({
            judul: i.judul,
            ringkasan: i.ringkasan,
            tanggal: i.tanggal,
            gambar: [...(i.gambar ? [i.gambar.src] : []), `/infografik/${i.slug}/opengraph-image`],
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
        {i.poster ? (
          <Poster id={i.poster} />
        ) : (
          i.gambar && (
            <>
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
            </>
          )
        )}
      </figure>
      <section className="ig-isi" aria-labelledby="ig-isi">
        <h2 id="ig-isi">{i.poster ? "Angkanya dalam Tabel" : "Isi Infografik dalam Teks"}</h2>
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

      <KakiTulisan bacaan={[]} />

      {lain.length > 0 && (
        <section className="bch-seksi-rapat" aria-labelledby="ig-lain">
          <h2 id="ig-lain" className="bch-judul-seksi">
            Infografik Lain
          </h2>
          <ul className="ig-kisi">
            {lain.map((x) => (
              <li key={x.slug}>
                <Link href={`/infografik/${x.slug}`} prefetch={false} className="ig-kartu">
                  <Cuplikan i={x} />
                  <span className="ig-kartu-teks">
                    <span className="bch-kicker">{x.topik}</span>
                    <span className="ig-kartu-judul">{x.judul}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
