"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { MENU, menuDiAlamat } from "@/lib/site";

const RUMAH = "M3 11 12 4l9 7M5.5 9.5V20h5v-6h3v6h5V9.5";
const PANAH = "m6 9 6 6 6-6";
const KACA = "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4";

const Ikon = ({ d, ukuran = 20 }: { d: string; ukuran?: number }) => (
  <svg
    width={ukuran}
    height={ukuran}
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

/**
 * Menu utama: Beranda, enam kelompok, dan Cari (brief rancang ulang 28 Des 2026). Sama di beranda dan di kepala halaman
 * lain, menempel di atas layar saat halaman digulir. Ponsel: satu baris yang bisa digeser, isi kelompok tampil sebagai
 * submenu di halamannya. Layar lebar: tombol panah di samping nama membuka isi kelompok; Esc menutup.
 */
export default function MenuBagian({ path }: { path: string }) {
  const beranda = path === "/";
  const aktif = menuDiAlamat(path);
  const awalan = useId();
  const nav = useRef<HTMLElement>(null);
  const gulir = useRef<HTMLDivElement>(null);
  // Panel terbuka hanya untuk alamat tempat ia dibuka, jadi pindah halaman otomatis menutupnya.
  const [buka, setBuka] = useState<{ path: string; id: string } | null>(null);
  const terbuka = buka?.path === path ? buka.id : null;

  useEffect(() => {
    if (!terbuka) return;
    const tutup = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        nav.current?.querySelector<HTMLElement>('button[aria-expanded="true"]')?.focus();
        setBuka(null);
      } else if (!nav.current?.contains(e.target as Node)) setBuka(null);
    };
    document.addEventListener("keydown", tutup);
    document.addEventListener("pointerdown", tutup);
    return () => {
      document.removeEventListener("keydown", tutup);
      document.removeEventListener("pointerdown", tutup);
    };
  }, [terbuka]);

  // Di ponsel barisnya lebih lebar dari layar: kelompok yang sedang dibuka digeser ke dalam layar.
  const idAktif = aktif?.menu.id;
  useEffect(() => {
    const wadah = gulir.current;
    const el = wadah?.querySelector<HTMLElement>('[data-kelompok] > [aria-current="page"]');
    if (!wadah || !el || wadah.scrollWidth <= wadah.clientWidth) return;
    const [k, w] = [el.getBoundingClientRect(), wadah.getBoundingClientRect()];
    wadah.scrollLeft += k.left - w.left - (w.width - k.width) / 2;
  }, [idAktif]);

  return (
    <nav ref={nav} className="bch-menu" aria-label="Bagian situs">
      <div ref={gulir} className="bch-menu-gulir">
        <Link href="/" className="bch-menu-beranda" aria-current={beranda ? "page" : undefined} title="Beranda">
          <Ikon d={RUMAH} />
          <span className="sr-only">Beranda</span>
        </Link>
        {MENU.map((m) => (
          <div key={m.id} className="bch-menu-butir" data-kelompok={m.id}>
            <Link href={m.href} aria-current={m.id === idAktif ? "page" : undefined}>
              {m.nama}
            </Link>
            <button
              type="button"
              className="bch-menu-buka"
              aria-expanded={terbuka === m.id}
              aria-controls={`${awalan}-${m.id}`}
              aria-label={`Isi ${m.nama}`}
              onClick={() => setBuka(terbuka === m.id ? null : { path, id: m.id })}
            >
              <Ikon d={PANAH} ukuran={16} />
            </button>
            {/* Selalu ada di halaman supaya aria-controls menunjuk elemen yang ada; isinya hanya tampil saat dibuka. */}
            <ul id={`${awalan}-${m.id}`} className="bch-menu-panel" hidden={terbuka !== m.id}>
              {m.isi.map((s) => (
                <li key={s.href}>
                  <Link
                    href={s.href}
                    prefetch={false}
                    aria-current={aktif?.menu.id === m.id && aktif.href === s.href ? "page" : undefined}
                    onClick={() => setBuka(null)}
                  >
                    {s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <Link href="/cari" prefetch={false} className="bch-menu-cari" aria-current={path === "/cari" ? "page" : undefined} title="Cari">
          <Ikon d={KACA} />
          <span className="sr-only">Cari</span>
        </Link>
      </div>
    </nav>
  );
}
