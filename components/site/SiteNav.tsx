"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Logo from "@/components/site/Logo";
import MenuBagian from "@/components/site/MenuBagian";
import TautanMenu from "@/components/site/TautanMenu";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import { MENU_INFO, menuDiAlamat, submenuDi } from "@/lib/site";
import { followSystemTheme, toggleTheme } from "@/lib/theme";

const Icon = ({ d }: { d: string }) => (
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
const MOON = "M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z";
const SUN =
  "M12 4v2m0 12v2M4 12h2m12 0h2M6.3 6.3l1.4 1.4m8.6 8.6 1.4 1.4m0-11.4-1.4 1.4m-8.6 8.6-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z";
const CARI = "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4";

/** Butir yang aktif digeser ke dalam layar bila barisnya lebih lebar dari layar. */
function useGeserAktif(kunci: string | undefined) {
  const baris = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wadah = baris.current;
    const el = wadah?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !wadah || wadah.scrollWidth <= wadah.clientWidth) return;
    const [k, w] = [el.getBoundingClientRect(), wadah.getBoundingClientRect()];
    wadah.scrollLeft += k.left - w.left - (w.width - k.width) / 2;
  }, [kunci]);
  return baris;
}

/** Baris hitam di puncak semua halaman: info kota. Nomor darurat ada di kaki situs dan di Layanan Warga. */
function BarisInfo({ path }: { path: string }) {
  const aktif = menuDiAlamat(path)?.menu.id;
  const baris = useGeserAktif(aktif);
  return (
    <nav className="bch-info" aria-label="Info Kota">
      <div className="bch-info-gulir" ref={baris}>
        {MENU_INFO.map((m) => (
          <Link key={m.id} href={m.href} prefetch={false} aria-current={m.id === aktif ? "page" : undefined}>
            {m.nama}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** Submenu menu yang sedang dibuka, satu baris. Yang ditandai adalah alamat terpanjang yang cocok. */
function Submenu({ path }: { path: string }) {
  const kini = submenuDi(path);
  const baris = useGeserAktif(kini?.href);
  if (!kini) return null;
  return (
    <nav className="bch-submenu" aria-label={kini.menu.nama}>
      <div className="bch-submenu-dalam" ref={baris}>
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
 * Kepala situs, sama di semua halaman (rekonstruksi 30 Des 2026): baris info kota, lalu logo, menu rubrik, tombol Kirim
 * Tulisan (pemilik 1 Jan 2027), cari, dan tema. Saat digulir baris info dan menu rubrik sama-sama menempel. Di bawah
 * 1024 px logo di atas menu dan ikut tergulir; di layar lebar logo dan menu satu baris. Di ponsel (sampai 700 px) menu
 * rubriknya bilah di dasar layar, jadi yang menempel di atas hanya baris info. Tidak ada tombol burger (pemilik 12 Nov 2026).
 */
export default function SiteNav() {
  const path = usePathname();
  const theme = useSiteTheme();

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
      <BarisInfo path={path} />
      <header className="bch-kepala">
        <div className="bch-kepala-utama">
          <TautanMenu href="/" className="bch-wordmark" aria-current={path === "/" ? "page" : undefined}>
            <Logo />
          </TautanMenu>
          <div className="bch-pita-menu">
            <MenuBagian path={path} />
          </div>
          <div className="bch-nav-tools">
            <Link
              href="/kirim-tulisan"
              prefetch={false}
              className="bch-kirim"
              aria-current={path === "/kirim-tulisan" ? "page" : undefined}
            >
              <span className="panjang">Kirim Tulisan</span>
              <span className="pendek">Tulis</span>
            </Link>
            <Link href="/cari" prefetch={false} className="bch-icon-btn" aria-label="Cari">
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
  );
}
