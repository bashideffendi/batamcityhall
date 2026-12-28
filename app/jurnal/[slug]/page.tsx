import Remah from "@/components/site/Remah";
import { srcSetTulisan } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/site/JsonLd";
import KakiTulisan from "@/features/jurnal/KakiTulisan";
import "@/features/jurnal/tulisan.css";
import { bacaJuga, tanggalTulisan, TULISAN } from "@/features/jurnal/data";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";

export const revalidate = 300;

const cariTulisan = async (slug: string) => (await semuaTulisan()).find((t) => t.slug === slug);

export function generateStaticParams() {
  return TULISAN.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = await cariTulisan(slug);
  return t ? { title: t.judul, description: t.ringkasan, authors: [{ name: t.penulis }] } : {};
}

export default async function HalamanTulisan({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [semua, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  const t = semua.find((x) => x.slug === slug);
  if (!t) notFound();
  const redaksi = /^redaksi\b/i.test(t.penulis);
  return (
    <article className="bch-page bch-tulisan">
      <JsonLd
        data={grafLd(
          artikel({
            jenis: "NewsArticle",
            judul: t.judul,
            ringkasan: t.ringkasan,
            tanggal: t.tanggal,
            diperbarui: t.diperbarui,
            gambar: [t.gambar, `/jurnal/${t.slug}/opengraph-image`],
            alamat: `/jurnal/${t.slug}`,
            penulis: t.penulis,
          }),
          organisasi(),
        )}
      />
      <header>
        <Remah jejak={[{ nama: "Jurnal", href: "/jurnal" }]} kini={t.judul} tampil={t.rubrik} />
        <h1>{t.judul}</h1>
        <p className="bch-tulisan-dek">{t.ringkasan}</p>
        <p className="bch-tulisan-byline">
          {/* Tulisan atas nama Redaksi menaut ke halaman yang menjelaskan siapa redaksinya. */}
          <span>
            Oleh{" "}
            {redaksi ? (
              <Link href="/tentang" prefetch={false}>
                {t.penulis}
              </Link>
            ) : (
              t.penulis
            )}
          </span>
          <span className="tanggal">
            Terbit <time dateTime={t.tanggal}>{tanggalTulisan(t.tanggal)}</time>
            {t.diperbarui && t.diperbarui > t.tanggal && (
              <>
                {" · "}Diperbarui <time dateTime={t.diperbarui}>{tanggalTulisan(t.diperbarui)}</time>
              </>
            )}
          </span>
        </p>
      </header>
      <figure className="bch-tulisan-gambar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="bch-grafis"
          src={versiIlustrasi(t.gambar)}
          srcSet={srcSetTulisan(t.gambar)}
          sizes="(max-width: 680px) calc(100vw - 32px), 648px"
          alt=""
          width={1200}
          height={800}
          fetchPriority="high"
        />
        {t.ketGambar && <figcaption>{t.ketGambar}</figcaption>}
      </figure>
      <div className="bch-tulisan-isi">
        {t.isi.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <KakiTulisan rujukan={t.rujukan} bacaan={bacaJuga(t, semua, infografik)} />
    </article>
  );
}
