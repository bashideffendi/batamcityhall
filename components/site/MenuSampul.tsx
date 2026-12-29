"use client";

import Link from "next/link";
import { Icon, MOON, SUN } from "@/components/site/SiteNav";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import { toggleTheme } from "@/lib/theme";

/** Tema dan Darurat di kanan atas peta sampul. Kotak cari ada tepat di bawah menu (app/page.tsx). */
export function AlatSampul() {
  const theme = useSiteTheme();
  return (
    <>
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
