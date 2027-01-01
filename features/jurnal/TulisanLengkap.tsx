import Link from "next/link";
import JsonLd from "@/components/site/JsonLd";
import Remah from "@/components/site/Remah";
import type { Infografik } from "@/features/infografik/data";
import { artikel, grafLd, organisasi } from "@/lib/data-terstruktur";
import { srcSetTulisan } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import { tanggalTulisan, type BacaJuga, type Tulisan } from "./data";
import IsiDok from "./IsiDok";
import KakiTulisan from "./KakiTulisan";
import { penggal } from "@/lib/penggal";
import { cariRubrik } from "@/lib/rubrik";
import { atasNamaRedaksi, labelTulisan } from "./rubrik";
import "./tulisan.css";

/** Satu tulisan lengkap. Dipakai /jurnal/[slug] dan pratinjau di dashboard, supaya yang dilihat redaksi sama dengan yang terbit. */
export default function TulisanLengkap({ t, bacaan, infografik }: { t: Tulisan; bacaan: BacaJuga[]; infografik: Infografik[] }) {
  const redaksi = atasNamaRedaksi(t.penulis);
  const rubrik = cariRubrik(t.rubrik);
  const opini = rubrik?.kelompok === "opini";
  return (
    <article className="bch-page bch-tulisan">
      {/* Tulisan contoh tidak diumumkan ke mesin pencari sebagai berita. */}
      {!t.contoh && (
        <JsonLd
          data={grafLd(
            artikel({
              jenis: opini ? "OpinionNewsArticle" : "NewsArticle",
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
      )}
      <header>
        <Remah
          jejak={[
            ...(rubrik?.kelompok === "liputan" ? [{ nama: "Liputan", href: "/liputan" }] : []),
            { nama: rubrik?.nama ?? "Tulisan Terbaru", href: rubrik?.href ?? "/jurnal" },
          ]}
          kini={t.judul}
          tampil={labelTulisan(t) === t.rubrik ? null : (t.topik ?? null)}
        />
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
        {t.contoh && <p className="bch-tulisan-opini">Tulisan contoh. Isinya karangan, bukan kejadian sungguhan.</p>}
        {opini && <p className="bch-tulisan-opini">Opini adalah pendapat penulisnya, bukan sikap redaksi Barelang.co.</p>}
      </header>
      <figure className="bch-tulisan-gambar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="bch-grafis"
          src={versiIlustrasi(t.gambar)}
          srcSet={srcSetTulisan(t.gambar, t.ukuranGambar?.w)}
          sizes="(max-width: 680px) calc(100vw - 32px), 648px"
          alt={t.altGambar ?? ""}
          width={t.ukuranGambar?.w ?? 1200}
          height={t.ukuranGambar?.h ?? 800}
          fetchPriority="high"
        />
        {t.ketGambar && <figcaption>{t.ketGambar}</figcaption>}
      </figure>
      <div className="bch-tulisan-isi">{t.dok ? <IsiDok dok={t.dok} infografik={infografik} /> : t.isi.map((p) => <p key={p}>{penggal(p)}</p>)}</div>
      <KakiTulisan judul={t.judul} rujukan={t.rujukan} bacaan={bacaan} />
    </article>
  );
}
