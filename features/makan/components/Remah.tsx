"use client";

import Link from "next/link";
import JsonLd from "@/components/site/JsonLd";
import { grafLd, remahLd } from "@/lib/data-terstruktur";
import { useI18n } from "../lib/i18n";

/** Remah roti halaman Makanan. */
export default function Remah({ isi }: { isi: { teks: string; href?: string }[] }) {
  const { t } = useI18n();
  return (
    <nav className="bch-remah" aria-label={t("breadcrumb")}>
      <JsonLd data={grafLd(remahLd(isi.map((x) => ({ nama: x.teks, href: x.href }))))} />
      {isi.map((x, i) => (
        <span key={x.teks}>
          {i > 0 && " / "}
          {x.href ? <Link href={x.href}>{x.teks}</Link> : <span aria-current="page">{x.teks}</span>}
        </span>
      ))}
    </nav>
  );
}
