"use client";

import { versiIlustrasi } from "@/lib/ilustrasi";
import Image from "next/image";
import Link from "next/link";
import { categoryMap } from "../lib/acuan";
import { grafisHidanganKecil, RUMPUN, slugHidangan } from "../lib/hidangan";
import { catName, useI18n } from "../lib/i18n";

/** Satu hidangan yang sudah ada tempatnya: gambar, nama, dan jumlah tempat. */
export function UbinHidangan({ id, n, segera = false }: { id: string; n: number; segera?: boolean }) {
  const { lang } = useI18n();
  return (
    <Link href={`/makan/hidangan/${slugHidangan(id)}`} prefetch={false} className="mk-ubin">
      <Image src={versiIlustrasi(grafisHidanganKecil(id))} alt="" width={352} height={352} loading={segera ? "eager" : "lazy"} unoptimized />
      <span className="mk-ubin-nama">{catName(lang, categoryMap[id])}</span>
      <span className="mk-ubin-n">{n}</span>
    </Link>
  );
}

// Indeks hidangan: tiga baris enam ubin, dikelompokkan per rumpun. Angkanya diterima sebagai props, jadi berkas ini
// tidak mengimpor daftar tempat dan halaman indeks Hidangan tidak mengunduhnya.
export default function IndeksHidangan({
  jumlah,
  total,
  tanpaSemua = false,
}: {
  /** Jumlah tempat per kategori, dihitung pemanggil dari daftar tempat. */
  jumlah: Record<string, number>;
  /** Jumlah semua tempat, untuk ubin Semua. */
  total: number;
  tanpaSemua?: boolean;
}) {
  const { lang, t } = useI18n();
  return (
    <div className="mk-indeks">
      {RUMPUN.map((r) => (
        <div key={r.id} className="mk-rumpun" data-n={r.kategori.length} data-rumpun={r.id}>
          <p className="mk-rumpun-nama">{r.nama[lang]}</p>
          <ul>
            {r.kategori.map((id) => (
              <li key={id}>
                {jumlah[id] ? (
                  <UbinHidangan id={id} n={jumlah[id]} />
                ) : (
                  <span className="mk-ubin" data-kosong>
                    <Image src={versiIlustrasi(grafisHidanganKecil(id))} alt="" width={352} height={352} loading="lazy" unoptimized />
                    <span className="mk-ubin-nama">{catName(lang, categoryMap[id])}</span>
                    <span className="mk-ubin-n">Belum Ada</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {!tanpaSemua && (
        <div className="mk-rumpun mk-rumpun-semua" data-n={1}>
          <p className="mk-rumpun-nama" aria-hidden="true">
            {" "}
          </p>
          <Link href="/makan/peta" prefetch={false} className="mk-ubin-semua">
            <span className="mk-ubin-nama">{t("idx_all")}</span>
            <span className="mk-ubin-n">{total}</span>
            <span className="mk-panah" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}
