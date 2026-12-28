import type { Infografik } from "./data";
import Poster from "./Poster";

/** Cuplikan persegi untuk beranda, daftar, dan Infografik Lain: angka dan gambarnya saja. Judul dan ringkasannya
 *  ditulis di sampingnya sebagai teks biasa, isinya dibaca di halaman infografik. */
export default function Cuplikan({ i, segera = false }: { i: Infografik; segera?: boolean }) {
  return (
    <span className="ig-cuplikan" aria-hidden="true">
      {i.poster ? (
        <Poster id={i.poster} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={i.gambar?.src} alt="" width={i.gambar?.w} height={i.gambar?.h} loading={segera ? "eager" : "lazy"} />
      )}
    </span>
  );
}
