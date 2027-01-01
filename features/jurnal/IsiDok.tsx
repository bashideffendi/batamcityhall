// Menampilkan isi tulisan dari dashboard. Komponen server biasa tanpa Tiptap, jadi halaman publik tidak memuat kode editor.
import Link from "next/link";
import type { Infografik } from "@/features/infografik/data";
import Sisipan from "@/features/infografik/Sisipan";
import { penggal } from "@/lib/penggal";
import { srcSetUnggahan, unggahanBerukuran } from "@/lib/gambar-unggahan";
import { ketDanKredit, type Dok, type Sebaris } from "./dok";

function Teks({ s, potong }: { s: Sebaris; potong?: boolean }) {
  if (s.type === "hardBreak") return <br />;
  return (s.marks ?? []).reduce<React.ReactNode>((isi, m) => {
    if (m.type === "bold") return <strong>{isi}</strong>;
    if (m.type === "italic") return <em>{isi}</em>;
    return m.attrs.href.startsWith("/") ? (
      <Link href={m.attrs.href} prefetch={false}>
        {isi}
      </Link>
    ) : (
      <a href={m.attrs.href} target="_blank" rel="noopener noreferrer">
        {isi}
      </a>
    );
  }, potong ? penggal(s.text) : s.text);
}

/** `potong` untuk paragraf yang rata kanan-kiri. */
const Baris = ({ isi, potong }: { isi: Sebaris[]; potong?: boolean }) => isi.map((s, i) => <Teks key={i} s={s} potong={potong} />);

/** `infografik` adalah yang sudah terbit. Sisipan yang infografiknya tidak ada di sana dilewati. */
export default function IsiDok({ dok, infografik }: { dok: Dok; infografik: Infografik[] }) {
  return dok.content.map((b, i) => {
    switch (b.type) {
      case "paragraph":
        return (
          <p key={i}>
            <Baris isi={b.content} potong />
          </p>
        );
      case "heading":
        return (
          <h2 key={i}>
            <Baris isi={b.content} />
          </h2>
        );
      case "blockquote":
        return (
          <blockquote key={i}>
            {b.content.map((p, n) => (
              <p key={n}>
                <Baris isi={p.content} potong />
              </p>
            ))}
          </blockquote>
        );
      case "daftar": {
        const Daftar = b.attrs.urut ? "ol" : "ul";
        return (
          <Daftar key={i}>
            {b.content.map((p, n) => (
              <li key={n}>
                <Baris isi={p.content} />
              </li>
            ))}
          </Daftar>
        );
      }
      case "infografik": {
        const g = infografik.find((x) => x.slug === b.attrs.slug);
        return g && <Sisipan key={i} i={g} />;
      }
      case "gambar": {
        const g = b.attrs;
        const ket = ketDanKredit(g);
        return (
          <figure key={i} className="bch-tulisan-gambar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="bch-grafis"
              src={g.src}
              srcSet={unggahanBerukuran(g.src) ? srcSetUnggahan(g.src, g.w) : undefined}
              sizes="(max-width: 680px) calc(100vw - 32px), 648px"
              alt={g.alt}
              width={g.w}
              height={g.h}
              loading="lazy"
            />
            {ket && <figcaption>{ket}</figcaption>}
          </figure>
        );
      }
    }
  });
}
