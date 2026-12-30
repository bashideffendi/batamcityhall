import type { Infografik } from "./data";

/** Cuplikan persegi untuk beranda, daftar, dan Infografik Lain. Gambarnya selalu utuh (pemilik, 30 Des 2026: "jangan
 *  terpotong"): sampul persegi bila ada, atau posternya diperkecil. Judul dan ringkasannya ditulis di sampingnya. */
export default function Cuplikan({ i, segera = false }: { i: Infografik; segera?: boolean }) {
  return (
    <span className="ig-cuplikan" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={i.gambar.sampul ?? i.gambar.src} alt="" width={640} height={640} loading={segera ? "eager" : "lazy"} />
    </span>
  );
}
