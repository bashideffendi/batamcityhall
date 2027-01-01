import Link from "next/link";
import type { BarisTempat as Isi } from "./data";

// Baris tempat (PEDOMAN 3.8, 4.5): nama, {jenis} · {kelurahan}, {kecamatan}, dan satu status di kanan. Hanya yang
// ada isinya yang tampil. Tempat yang hanya punya nama tidak punya halaman, jadi namanya tidak ditautkan.
/** Jam buka yang panjang ("Selasa—Minggu 09.00—17.00 WIB; Senin tutup") ditulis di baris sendiri, bukan berdesakan di kanan. */
const PANJANG = 28;

export default function BarisTempat({ b, tandaPeta = false }: { b: Isi; tandaPeta?: boolean }) {
  const panjang = !!b.s && b.s.length > PANJANG;
  return (
    <article className="bch-baris">
      <h3 className="nama">
        {b.h0 ? (
          b.n
        ) : (
          <Link href={`/info/tempat/${b.id}`} prefetch={false}>
            {b.n}
          </Link>
        )}
      </h3>
      {b.s && !panjang && (
        <span className="bch-status" data-tone={b.igd ? "ok" : undefined}>
          {b.s}
        </span>
      )}
      <p className="meta">
        {b.m}
        {tandaPeta && b.y != null && (
          <>
            {b.m && " · "}
            <b>Ada di peta</b>
          </>
        )}
      </p>
      {panjang && <p className="meta jam">{b.s}</p>}
      {b.tel && (
        <a className="bch-baris-tel" href={`tel:${b.tel.replace(/[^+\d]/g, "")}`} aria-label={`Telepon ${b.n}, ${b.tel}`}>
          {b.tel}
        </a>
      )}
    </article>
  );
}
