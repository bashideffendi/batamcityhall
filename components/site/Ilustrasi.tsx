import { salinanKecil, salinanMini } from "@/lib/gambar-kecil";

/** Lebar gambar di layar. `besar` untuk kartu utama dan pita, `kisi` untuk tiga kartu berjajar, `baris` untuk kartu kecil. */
const UKURAN = {
  besar: "(max-width: 760px) 100vw, 700px",
  kisi: "(max-width: 760px) 100vw, 400px",
  baris: "(max-width: 760px) 128px, 210px",
};

/** Ilustrasi 3:2 dari public/grafis beserta salinan kecilnya. Gambar budaya punya susunan salinan sendiri. */
export default function Ilustrasi({ src, alt, ukuran = "besar" }: { src: string; alt: string; ukuran?: keyof typeof UKURAN }) {
  const budaya = src.startsWith("/grafis/budaya/");
  const set = budaya
    ? `${src.replace(".webp", "-kecil.webp")} 640w, ${src} 1400w`
    : [[salinanMini(src), 384], [salinanKecil(src), 768], [src, 1200]].filter(([a]) => a).map(([a, w]) => `${a} ${w}w`).join(", ");
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element -- salinan kecilnya sudah disiapkan di public/grafis */}
      <img src={src} srcSet={set} sizes={UKURAN[ukuran]} width={1200} height={800} alt={alt} loading="lazy" decoding="async" />
    </figure>
  );
}
