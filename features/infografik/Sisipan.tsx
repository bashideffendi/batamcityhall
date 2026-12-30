import Link from "next/link";
import type { Infografik } from "./data";
import IsiInfografik from "./IsiInfografik";
import Poster from "./Poster";
import "./infografik.css";

/** Infografik di tengah tulisan Jurnal: utuh selebar kolom, dengan asal data dan isinya sebagai teks. */
export default function Sisipan({ i }: { i: Infografik }) {
  return (
    <figure className="ig-figur ig-sisipan">
      {i.poster ? (
        <Poster id={i.poster} />
      ) : (
        i.gambar && (
          <a href={i.gambar.src} target="_blank" rel="noopener noreferrer" aria-label={`Buka gambar penuh: ${i.judul}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={i.gambar.src}
              alt={`Infografik: ${i.judul}`}
              width={i.gambar.w}
              height={i.gambar.h}
              loading="lazy"
            />
          </a>
        )
      )}
      <figcaption>
        <Link href={`/infografik/${i.slug}`} prefetch={false}>
          {i.judul}
        </Link>
        {i.sumber && <span>Data dari {i.sumber}</span>}
      </figcaption>
      <details>
        <summary>Isi Infografik dalam Teks</summary>
        <IsiInfografik i={i} />
      </details>
    </figure>
  );
}
