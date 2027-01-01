"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import LabelRubrik from "@/components/site/LabelRubrik";

export type Slaid = {
  slug: string;
  rubrik: string;
  judul: string;
  ringkasan: string;
  gambar: string;
  penulis: string;
  tanggal: string;
  contoh?: boolean;
};

const TENANG = "(prefers-reduced-motion: reduce)";
const langgan = (ubah: () => void) => {
  const m = window.matchMedia(TENANG);
  m.addEventListener("change", ubah);
  return () => m.removeEventListener("change", ubah);
};
/** Geseran jari yang dihitung sebagai pindah tulisan, px. */
const GESER = 48;

const Ikon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/**
 * Kartu besar beranda, berganti sendiri (pemilik, 1 Jan 2027: "bisa dibuat ganti ganti ga sih ga statis ini terus").
 * Waktunya dari animasi bilah di CSS: berhenti selama kursor atau fokus ada di kartu, dan tidak jalan sama sekali bila
 * pengunjung meminta gerak dikurangi. Semua tulisan menempati sel yang sama, jadi tinggi kartunya tidak berubah. Tanpa
 * JavaScript yang tampil tulisan pertama.
 */
export default function UtamaBerganti({ slaid }: { slaid: Slaid[] }) {
  const n = slaid.length;
  const [kini, setKini] = useState(0);
  const [henti, setHenti] = useState(false);
  /** Gambar yang sudah boleh diunduh: yang tampil dan satu sesudahnya. */
  const [muat, setMuat] = useState<readonly number[]>([0]);
  const tenang = useSyncExternalStore(langgan, () => window.matchMedia(TENANG).matches, () => true);
  const sentuh = useRef<{ x: number; y: number } | null>(null);
  const berganti = n > 1;
  const jalan = berganti && !tenang && !henti;

  const siapkan = (...i: number[]) => setMuat((m) => [...new Set([...m, ...i.map((x) => (x + n) % n)])]);
  const ke = (i: number) => {
    setKini((i + n) % n);
    siapkan(i, i + 1);
  };
  /** Dipilih sendiri oleh pembaca, jadi tidak dipindahkan lagi darinya. */
  const pilih = (i: number) => {
    setHenti(true);
    ke(i);
  };

  return (
    <section className="mx-utama" aria-label="Tulisan Pilihan" data-berganti={berganti || undefined}>
      <div
        className="mx-slaid"
        aria-live={berganti && !jalan ? "polite" : "off"}
        onTouchStart={(e) => {
          sentuh.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          const awal = sentuh.current;
          sentuh.current = null;
          if (!awal || !berganti) return;
          const [dx, dy] = [e.changedTouches[0].clientX - awal.x, e.changedTouches[0].clientY - awal.y];
          if (Math.abs(dx) > GESER && Math.abs(dx) > 2 * Math.abs(dy)) pilih(kini + (dx < 0 ? 1 : -1));
        }}
      >
        {slaid.map((t, i) => (
          <Link key={t.slug} href={`/jurnal/${t.slug}`} prefetch={false} data-kini={i === kini || undefined} inert={i !== kini}>
            {muat.includes(i) && (
              <Image className="bch-grafis" src={t.gambar} alt="" width={1200} height={800} unoptimized loading="eager" />
            )}
            <span className="teks">
              <LabelRubrik nama={t.rubrik} />
              <h2 className="mx-judul-utama">{t.judul}</h2>
              <span className="mx-ringkas">{t.ringkasan}</span>
              <span className="jd-kaki bch-data">
                <b>{t.penulis}</b>
                <span>{t.tanggal}</span>
                {t.contoh && <span>Contoh</span>}
              </span>
            </span>
          </Link>
        ))}
      </div>
      {berganti && (
        <div className="mx-putar">
          <span className="bilah" aria-hidden="true">
            {slaid.map((t, i) => (
              <i key={t.slug}>
                {i === kini && (
                  <b data-jalan={jalan || undefined} onAnimationStart={() => siapkan(kini + 1)} onAnimationEnd={() => ke(kini + 1)} />
                )}
              </i>
            ))}
          </span>
          {!tenang && (
            <button type="button" aria-label={henti ? "Putar Otomatis" : "Jeda"} onClick={() => setHenti(!henti)}>
              <Ikon d={henti ? "M8 5.5v13l10.5-6.5z" : "M9 6v12M15 6v12"} />
            </button>
          )}
          <button type="button" aria-label="Tulisan Sebelumnya" onClick={() => pilih(kini - 1)}>
            <Ikon d="M14.5 6l-6 6 6 6" />
          </button>
          <button type="button" aria-label="Tulisan Berikutnya" onClick={() => pilih(kini + 1)}>
            <Ikon d="M9.5 6l6 6-6 6" />
          </button>
        </div>
      )}
    </section>
  );
}
