"use client";

import Link from "next/link";
import { CARI, Icon, MOON, SUN } from "@/components/site/SiteNav";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import { toggleTheme } from "@/lib/theme";

/** Cari, tema, dan Darurat di kanan atas peta sampul. */
export function AlatSampul() {
  const theme = useSiteTheme();
  return (
    <>
      <Link href="/cari" prefetch={false} className="bch-icon-btn bch-sampul-alat" aria-label="Cari">
        <Icon d={CARI} />
      </Link>
      <button
        type="button"
        className="bch-icon-btn bch-sampul-alat"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"}
      >
        <Icon d={theme === "dark" ? SUN : MOON} />
      </button>
      <Link href="/info/darurat" prefetch={false} className="bch-sampul-darurat">
        Darurat
      </Link>
    </>
  );
}
