"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { KartuMenu } from "@/app/api/menu/route";
import { LIPUTAN, punyaTulisan } from "@/lib/rubrik";

const RUBRIK_LIPUTAN = LIPUTAN.filter(punyaTulisan);

type Isi = Record<string, KartuMenu[]>;
// Cukup diambil sekali selama situs terbuka.
let simpanan: Promise<Isi> | null = null;
export const ambilMenu = () =>
  (simpanan ??= fetch("/api/menu")
    .then((r) => (r.ok ? (r.json() as Promise<Isi>) : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      simpanan = null;
      throw e;
    }));

type Props = { id: string; path: string; tutup: () => void };

/** Isi panel satu rubrik: tulisan terbaru dengan gambar kecil. Liputan juga memuat rubriknya di kiri. */
export default function PanelMenu({ id, path, tutup }: Props) {
  const liputan = id === "liputan";
  const [pilih, setPilih] = useState(() => RUBRIK_LIPUTAN.find((r) => path.startsWith(r.href)) ?? RUBRIK_LIPUTAN[0]);
  const [isi, setIsi] = useState<Isi | "gagal" | null>(null);
  useEffect(() => {
    let batal = false;
    ambilMenu().then(
      (d) => !batal && setIsi(d),
      () => !batal && setIsi("gagal"),
    );
    return () => {
      batal = true;
    };
  }, []);
  const kartu = isi && isi !== "gagal" ? (isi[liputan ? pilih.id : id] ?? []) : null;
  // Rubrik lain tanpa tulisan tidak memunculkan kotak kosong.
  if (!liputan && !kartu?.length) return null;

  return (
    <div className="bch-panel-isi" data-liputan={liputan || undefined} data-poster={id === "infografik" || undefined}>
      {liputan && (
        <ul className="rubrik">
          {RUBRIK_LIPUTAN.map((r) => (
            <li key={r.id}>
              <Link
                href={r.href}
                prefetch={false}
                data-ditunjuk={r.id === pilih.id || undefined}
                aria-current={path === r.href ? "page" : undefined}
                onPointerEnter={() => setPilih(r)}
                onFocus={() => setPilih(r)}
                onClick={tutup}
              >
                {r.nama}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="tulisan">
        {kartu?.length ? (
          <ul>
            {kartu.map((t) => (
              <li key={t.href}>
                <Link href={t.href} prefetch={false} onClick={tutup}>
                  <Image src={t.gambar} alt="" width={180} height={120} unoptimized />
                  <span>
                    {t.contoh && <small>Contoh · </small>}
                    {t.judul}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            <b>{pilih.nama}</b>
            {pilih.ket}
            {kartu && <span>Belum ada tulisan.</span>}
          </p>
        )}
      </div>
    </div>
  );
}
