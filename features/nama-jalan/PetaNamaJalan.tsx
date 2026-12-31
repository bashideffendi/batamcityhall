"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type CSSProperties, useCallback, useRef, useState } from "react";
import ItikBerbaris from "@/features/peta/ItikBerbaris";
import "@/features/peta/peta.css";
import type { JalanPeta } from "./data";

// MapLibre butuh WebGL dan cukup besar, jadi hanya dimuat di klien. Daftar jalannya tetap ada tanpa JavaScript.
const Kanvas = dynamic(() => import("./KanvasNamaJalan"), { ssr: false, loading: () => <ItikBerbaris /> });

export default function PetaNamaJalan({ jalan }: { jalan: JalanPeta[] }) {
  const [pilih, setPilih] = useState<string | null>(null);
  const bingkai = useRef<HTMLElement>(null);
  const j = jalan.find((x) => x.id === pilih) ?? null;

  const dariPeta = useCallback((id: string) => setPilih(id), []);
  const dariDaftar = (id: string | null) => {
    setPilih(id);
    // Di ponsel daftarnya panjang: petanya dibawa ke layar supaya pilihan langsung terlihat.
    const kotak = bingkai.current?.getBoundingClientRect();
    if (kotak && kotak.top < 0) bingkai.current?.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <section ref={bingkai} className="peta nj-peta" aria-label="Peta jalan bernama tokoh">
        <Kanvas nama={jalan} pilih={pilih} onPilih={dariPeta} />
        {j && (
          <aside
            className="peta-kartu nj-kartu-jalan"
            aria-label={`Jalan ${j.nama}`}
            aria-live="polite"
            onKeyDown={(e) => {
              if (e.key === "Escape") setPilih(null);
            }}
          >
            <button type="button" className="peta-kartu-tutup" aria-label="Tutup kartu" onClick={() => setPilih(null)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <h3>
              <span className="nj-warna" style={warna(j)} aria-hidden="true" />
              Jalan {j.nama}
            </h3>
            {j.tokohNama !== j.nama && <p className="nj-kartu-tokoh">{j.tokohNama}</p>}
            <p className="nj-kartu-ringkas">{j.ringkasan}</p>
            <Link href={`/cerita/nama-jalan/${j.tokohId}`} prefetch={false}>
              Baca Kisahnya
            </Link>
          </aside>
        )}
      </section>
      <ul className="nj-jalan" data-daftar-jalan>
        <li className="nj-jalan-semua">
          <button type="button" aria-pressed={!pilih} onClick={() => dariDaftar(null)}>
            Semua Jalan
          </button>
        </li>
        {jalan.map((x) => (
          <li key={x.id}>
            <button type="button" aria-pressed={pilih === x.id} data-jalan={x.id} onClick={() => dariDaftar(x.id)}>
              <span className="nj-warna" style={warna(x)} aria-hidden="true" />
              {x.nama}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const warna = (j: JalanPeta) => ({ "--t": j.terang, "--g": j.gelap }) as CSSProperties;
