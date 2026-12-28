import type { BeritaItem } from "./sumber";

/** Satu judul: tautan ke artikel asli, tanda tautan keluar, lalu nama media dan waktunya. */
export default function ItemBerita({ berita, waktu }: { berita: BeritaItem; waktu: (iso: string) => string }) {
  return (
    <li data-sumber={berita.sumberId}>
      <a href={berita.tautan} target="_blank" rel="noopener noreferrer">
        {berita.judul}
        <svg className="bch-berita-keluar" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M3 9 9 3M4.5 3H9v4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </a>
      <span className="bch-berita-meta">
        <b>{berita.sumber}</b>
        {berita.waktu && ` · ${waktu(berita.waktu)}`}
      </span>
    </li>
  );
}
