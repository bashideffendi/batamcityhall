"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import MenuBagian from "@/components/site/MenuBagian";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import { SITE_LOGO, submenuDi } from "@/lib/site";
import { followSystemTheme, toggleTheme } from "@/lib/theme";

export const Icon = ({ d }: { d: string }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
export const MOON = "M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z";
export const SUN =
  "M12 4v2m0 12v2M4 12h2m12 0h2M6.3 6.3l1.4 1.4m8.6 8.6 1.4 1.4m0-11.4-1.4 1.4m-8.6 8.6-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z";
export const CARI = "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4";

// Nomor nasional dari data/darurat. Ditulis di sini supaya tetap tampil walau data lain gagal dimuat.
const DARURAT = [
  { nomor: "112", nama: "Darurat" },
  { nomor: "110", nama: "Polisi" },
  { nomor: "113", nama: "Damkar" },
  { nomor: "115", nama: "SAR" },
  { nomor: "119", nama: "Ambulans" },
];

/** Baris darurat di puncak setiap halaman selain beranda. */
function BarisDarurat() {
  return (
    <nav className="bch-darurat" aria-label="Nomor Darurat">
      <div className="bch-darurat-dalam">
        <Link href="/info/darurat" prefetch={false} className="bch-darurat-tanda">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2.5 1.5 21h21L12 2.5Zm-1.2 7h2.4l-.3 6h-1.8l-.3-6Zm1.2 7.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Z" />
          </svg>
          <span className="bch-darurat-tanda-teks">Darurat</span>
        </Link>
        <ul>
          {DARURAT.map((d) => (
            <li key={d.nomor}>
              <a href={`tel:${d.nomor}`} aria-label={`${d.nomor} ${d.nama}, telepon`}>
                <b>{d.nomor}</b>{" "}
                <span>{d.nama}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

/** Submenu kelompok yang sedang dibuka, satu baris. Yang ditandai adalah alamat terpanjang yang cocok. */
function Submenu({ path }: { path: string }) {
  const dalam = useRef<HTMLDivElement>(null);
  const kini = submenuDi(path);
  // Di ponsel submenu bisa lebih lebar dari layar: butir yang aktif digeser ke dalam layar.
  useEffect(() => {
    const wadah = dalam.current;
    const el = wadah?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !wadah || wadah.scrollWidth <= wadah.clientWidth) return;
    const [k, w] = [el.getBoundingClientRect(), wadah.getBoundingClientRect()];
    wadah.scrollLeft += k.left - w.left - (w.width - k.width) / 2;
  }, [kini?.href]);
  if (!kini) return null;
  return (
    <nav className="bch-submenu" aria-label={kini.menu.nama}>
      <div className="bch-submenu-dalam" ref={dalam}>
        {kini.isi.map((s) => (
          <Link key={s.href} href={s.href} prefetch={false} aria-current={s.href === kini.href ? "page" : undefined}>
            {s.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/**
 * Kepala situs. Beranda tidak memakainya: di sana peta sampul ada paling atas, lalu menu tepat di bawahnya
 * (components/site/SampulBeranda.tsx), dan nomor darurat menjadi tombol merah di pojok peta. Halaman lain memakai baris
 * darurat, lalu satu baris berisi nama situs, menu yang sama, dan tombol tema (29 Des 2026). Di layar sempit nama situs
 * dan alatnya satu baris di atas menu; saat digulir hanya menunya yang menempel. Tidak ada tombol burger (pemilik
 * 12 Nov 2026).
 */
export default function SiteNav() {
  const path = usePathname();
  const theme = useSiteTheme();
  const beranda = path === "/";

  useEffect(() => followSystemTheme(), []);

  // Next.js hanya menggulir sampai segmen yang berubah, jadi kepala halaman bisa terpotong saat pindah di dalam
  // satu bagian. Tombol kembali dan tautan ke tanda pagar tetap memakai posisi masing-masing.
  const lewatRiwayat = useRef(false);
  const pertama = useRef(true);
  useEffect(() => {
    const tandai = () => {
      lewatRiwayat.current = true;
    };
    window.addEventListener("popstate", tandai);
    return () => window.removeEventListener("popstate", tandai);
  }, []);
  useEffect(() => {
    if (pertama.current) {
      pertama.current = false;
    } else if (lewatRiwayat.current) {
      lewatRiwayat.current = false;
    } else if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, [path]);

  return (
    <>
      {!beranda && (
        <>
          <BarisDarurat />
          <header className="bch-kepala">
            <div className="bch-kepala-utama">
              <Link href="/" className="bch-wordmark">
                {SITE_LOGO}
              </Link>
              <div className="bch-pita-menu">
                <MenuBagian path={path} />
              </div>
              <div className="bch-nav-tools">
                {/* Hanya di layar sempit: di sana Cari di ujung menu berada di luar layar. */}
                <Link href="/cari" prefetch={false} className="bch-icon-btn bch-kepala-cari" aria-label="Cari">
                  <Icon d={CARI} />
                </Link>
                <button
                  type="button"
                  className="bch-icon-btn"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"}
                >
                  <Icon d={theme === "dark" ? SUN : MOON} />
                </button>
              </div>
            </div>
          </header>
          <Submenu path={path} />
        </>
      )}
    </>
  );
}
