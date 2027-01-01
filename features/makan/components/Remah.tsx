"use client";

import Link from "next/link";
import JsonLd from "@/components/site/JsonLd";
import { grafLd, remahLd } from "@/lib/data-terstruktur";
import { useI18n } from "../lib/i18n";

/** Remah roti halaman Makanan. */
export default function Remah({ isi, diMenu = false }: { isi: { teks: string; href?: string }[]; diMenu?: boolean }) {
  const { t } = useI18n();
  const data = <JsonLd data={grafLd(remahLd(isi.map((x) => ({ nama: x.teks, href: x.href }))))} />;
  // Halaman yang sudah menyala di submenu tidak menulis jejaknya lagi.
  if (diMenu) return data;
  return (
    <nav className="bch-remah" aria-label={t("breadcrumb")}>
      {data}
      {isi.map((x, i) => (
        <span key={x.teks}>
          {i > 0 && " / "}
          {x.href ? <Link href={x.href} prefetch={false}>{x.teks}</Link> : <span aria-current="page">{x.teks}</span>}
        </span>
      ))}
    </nav>
  );
}
