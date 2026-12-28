import type { BeritaItem } from "./sumber";

/** Satu judul: tautan ke artikel asli, tanda tautan keluar, lalu nama media dan waktunya. */
export default function ItemBerita({ berita, waktu }: { berita: BeritaItem; waktu: (iso: string) => string }) {
  // Kata terakhir dan tandanya tidak terpisah baris, kecuali katanya terlalu panjang untuk layar sempit.
  const awal = berita.judul.lastIndexOf(" ") + 1;
  const i = berita.judul.length - awal > 24 ? berita.judul.length : awal;
  return (
    <li data-sumber={berita.sumberId}>
      <a href={berita.tautan} target="_blank" rel="noopener noreferrer">
        {berita.judul.slice(0, i)}
        <span className="bch-berita-akhir">
          {berita.judul.slice(i)}
          <svg className="bch-berita-keluar" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M3 9 9 3M4.5 3H9v4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </span>
      </a>
      <span className="bch-berita-meta">
        <b>{berita.sumber}</b>
        {berita.waktu && ` · ${waktu(berita.waktu)}`}
      </span>
    </li>
  );
}
