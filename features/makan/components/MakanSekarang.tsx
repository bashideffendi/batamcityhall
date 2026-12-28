"use client";

import Image from "next/image";
import Link from "next/link";
import { statusJam } from "../lib/format";
import { useSekarang } from "../lib/waktu";

export type TempatRingkas = {
  id: string;
  nama: string;
  hidangan: string;
  kawasan: string;
  jam: string;
  harga: string;
  gambar: string;
};

const JUMLAH = 3;
const HARI_MS = 86_400_000;
const WIB_MS = 7 * 3_600_000;

/** Yang sedang buka, berganti urutan tiap hari WIB supaya bukan tempat yang sama terus. */
export function pilihBuka(daftar: TempatRingkas[], sekarang: number, jumlah = JUMLAH) {
  const buka = daftar.flatMap((t) => {
    const s = statusJam(t.jam, new Date(sekarang));
    return s?.buka ? [{ ...t, sampai: s.jam }] : [];
  });
  const mulai = buka.length ? (Math.floor((sekarang + WIB_MS) / HARI_MS) * jumlah) % buka.length : 0;
  return [...buka.slice(mulai), ...buka.slice(0, mulai)].slice(0, jumlah);
}

/**
 * Tiga tempat makan yang sedang buka menurut jam WIB. Dipilih di peramban karena jam build bukan jam pembaca; sebelum
 * itu tempatnya ditahan setinggi kartu supaya halaman tidak melompat.
 */
export default function MakanSekarang({ daftar, total }: { daftar: TempatRingkas[]; total: number }) {
  const sekarang = useSekarang();
  const pilihan = sekarang === null ? null : pilihBuka(daftar, sekarang);
  return (
    <section className="mx-seksi mx-makan" aria-labelledby="mx-makan">
      <h2 id="mx-makan" className="mx-label">
        <span>Makan Sekarang</span>
        <Link className="bch-aksi" href="/makan" prefetch={false}>
          Lihat {total} Tempat →
        </Link>
      </h2>
      <ul className="mx-makan-daftar" data-jumlah={pilihan?.length}>
        {pilihan?.map((t) => (
          <li key={t.id}>
            <Link href={`/makan/tempat/${t.id}`} prefetch={false}>
              <Image src={t.gambar} alt="" width={176} height={176} loading="lazy" unoptimized />
              <span className="teks">
                <span className="judul">{t.nama}</span>
                <span className="ket">{[t.hidangan, t.kawasan].filter(Boolean).join(" · ")}</span>
                <span className="buka">{t.sampai ? `Buka sampai ${t.sampai} WIB` : "Buka 24 jam"}</span>
                {t.harga && <span className="ket">{t.harga}</span>}
              </span>
            </Link>
          </li>
        ))}
        {pilihan?.length === 0 && <li className="kosong">Belum ada tempat yang tercatat buka pada jam ini.</li>}
      </ul>
    </section>
  );
}
