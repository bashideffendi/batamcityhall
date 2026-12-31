"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import PanelMenu from "@/components/site/PanelMenu";
import { MENU_RUBRIK, menuDiAlamat } from "@/lib/site";

const PANAH = "m6 9 6 6 6-6";
/** Jeda sebelum panel menutup, supaya tetikus sempat pindah dari namanya ke panel di bawahnya. */
const JEDA_TUTUP = 180;

/**
 * Menu di sebelah logo: Berita, Liputan, Opini, Infografik, Dataset. Rubrik yang ditunjuk memunculkan tulisan
 * terbarunya dengan gambar kecil (pemilik, 30 Des 2026); Dataset tidak punya panel. Hanya Liputan yang punya isi lain,
 * yaitu sepuluh rubriknya, jadi hanya Liputan yang punya tombol panah untuk keyboard. Esc menutup. Di ponsel panel tidak
 * dipakai: tiap rubrik membuka halamannya, dan rubrik Liputan tampil sebagai submenu di sana.
 */
export default function MenuBagian({ path }: { path: string }) {
  const aktif = menuDiAlamat(path)?.menu.id;
  const idPanel = useId();
  const nav = useRef<HTMLElement>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const jeda = useRef<number | undefined>(undefined);
  // Panel terbuka hanya untuk alamat tempat ia dibuka, jadi pindah halaman otomatis menutupnya. `tetap`: dibuka dengan
  // tombol, jadi tidak ikut menutup saat tetikus pergi.
  const [buka, setBuka] = useState<{ id: string; path: string; tetap: boolean } | null>(null);
  const kini = buka?.path === path ? buka : null;
  const terbuka = kini !== null;

  useEffect(() => {
    if (!terbuka) return;
    const tutup = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        if (nav.current?.contains(document.activeElement)) tombol.current?.focus();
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
  useEffect(() => () => window.clearTimeout(jeda.current), []);

  const masuk = (id: string) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(jeda.current);
    setBuka((b) => (b?.path === path && b.id === id ? b : { id, path, tetap: false }));
  };
  const keluar = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(jeda.current);
    jeda.current = window.setTimeout(() => setBuka((b) => (b?.tetap ? b : null)), JEDA_TUTUP);
  };

  return (
    <nav ref={nav} className="bch-menu" aria-label="Rubrik">
      {MENU_RUBRIK.map((m) => {
        const ini = kini?.id === m.id;
        const berpanah = m.id === "liputan";
        return (
          <div
            key={m.id}
            className="bch-menu-butir"
            data-rubrik={m.id}
            data-terbuka={ini || undefined}
            onPointerEnter={masuk(m.id)}
            onPointerLeave={keluar}
          >
            <Link href={m.href} aria-current={m.id === aktif ? "page" : undefined} onClick={() => setBuka(null)}>
              {m.nama}
            </Link>
            {berpanah && (
              <button
                ref={tombol}
                type="button"
                className="bch-menu-buka"
                aria-expanded={ini}
                aria-controls={idPanel}
                aria-label="Isi Liputan"
                // Klik pada panel yang terbuka karena tetikus menahannya tetap terbuka, bukan malah menutupnya.
                onClick={() => setBuka(ini && kini.tetap ? null : { id: m.id, path, tetap: true })}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={PANAH} />
                </svg>
              </button>
            )}
            {/* Selalu ada di halaman supaya aria-controls menunjuk elemen yang ada; isinya hanya dibuat saat dibuka. */}
            {(berpanah || ini) && (
              <div id={berpanah ? idPanel : undefined} className="bch-menu-panel" hidden={!ini}>
                {ini && <PanelMenu id={m.id} path={path} tutup={() => setBuka(null)} />}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
