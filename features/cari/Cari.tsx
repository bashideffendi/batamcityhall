"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParamUrl } from "@/features/budaya/useParamUrl";
import type { BarisIndeks } from "@/features/direktori/data";
import { cariBertahap, susunKosakata, type Kosakata } from "@/lib/kata-dicari";
import { namaRingkas } from "@/lib/nama-ringkas";
import { RUBRIK_TAMPIL } from "@/lib/rubrik";
import { BAGIAN } from "@/lib/site";
import { cariSiap, halamanSitus, LANGKAH_HASIL, menuCocok, siapkan, type IsiSitus } from "./cocok";

// Rubrik Liputan dan Opini bukan bagian situs, tetapi halamannya juga dicari orang.
const HALAMAN: IsiSitus[] = [
  ...halamanSitus(BAGIAN),
  { nama: "Liputan", href: "/liputan", bagian: "Cerita Batam" },
  ...RUBRIK_TAMPIL.filter((r) => r.kelompok !== "berita").map((r) => ({ nama: r.nama, href: r.href, bagian: r.ket })),
];
const CONTOH = ["Jadwal Feri", "Koridor 7", "Mi Lendir", "Paspor", "Apotek", "Nagoya"];
/** Halaman dan tulisan tampil lebih pendek, supaya daftar tempat tidak terlalu jauh di bawah. */
const LANGKAH_ATAS = 6;

type Isi = { tulisan: IsiSitus[]; halaman: IsiSitus[] };

async function ambil<T>(alamat: string): Promise<T> {
  const r = await fetch(alamat);
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<T>;
}

// Spasi yang tidak terputus: di ponsel barisnya patah setelah titik pemisah, bukan di tengah "Lubuk Baja".
const keterangan = (b: BarisIndeks, q: string) =>
  [menuCocok(q, b.nama, b.m), b.sl, b.c?.replaceAll(" ", "\u00a0")].filter(Boolean).join("\u00a0· ");

const teksIsi = (h: IsiSitus) => [h.nama, h.bagian, h.kata ?? ""];
const teksTempat = (b: BarisIndeks) => [
  b.nama,
  (b.alt ?? []).join(" "),
  (b.m ?? []).join(" "),
  b.sl ?? "",
  b.c ?? "",
  b.l ?? "",
  b.kk ?? "",
];

/** Satu kelompok hasil. Yang tampil bertambah per langkah, dan jumlah seluruhnya tertulis di judul. */
function Kelompok<T>({ nama, isi, langkah, baris }: { nama: string; isi: T[]; langkah: number; baris: (x: T) => React.ReactNode }) {
  const [tampil, setTampil] = useState(langkah);
  if (!isi.length) return null;
  return (
    <section aria-label={nama}>
      <h2 className="bch-judul-seksi">
        {nama} <span className="bch-data">{isi.length.toLocaleString("id-ID")}</span>
      </h2>
      <ul className="bch-cari-daftar">{isi.slice(0, tampil).map(baris)}</ul>
      {isi.length > tampil && (
        <button type="button" className="bch-btn bch-cari-lagi" data-variant="ghost" onClick={() => setTampil((n) => n + LANGKAH_HASIL)}>
          Tampilkan Lainnya
        </button>
      )}
    </section>
  );
}

const barisIsi = (h: IsiSitus) => (
  <li key={h.href}>
    <Link href={h.href} prefetch={false}>
      <span>{h.nama}</span>
      <span className="ket">{h.bagian}</span>
    </Link>
  </li>
);

/** Pencarian di peramban: halaman situs, tulisan, dan seluruh direktori. Kata yang dicari tidak dikirim ke server. */
export default function Cari() {
  const { param, tulis } = useParamUrl();
  const kata = param.get("q") ?? "";
  const setKata = (v: string) => tulis({ q: v || null });
  const [baris, setBaris] = useState<BarisIndeks[] | null>(null);
  const [isi, setIsi] = useState<Isi | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let hidup = true;
    ambil<BarisIndeks[]>("/info/direktori/indeks.json").then(
      (d) => hidup && setBaris(d),
      () => hidup && setGagal(true),
    );
    // Tanpa indeks ini pencarian tetap jalan untuk halaman utama dan tempat.
    ambil<Isi>("/cari/isi.json").then(
      (d) => hidup && setIsi(d),
      () => hidup && setIsi({ tulisan: [], halaman: [] }),
    );
    return () => {
      hidup = false;
    };
  }, []);

  const q = kata.trim();
  const siap = useMemo(() => {
    const halaman = siapkan([...HALAMAN, ...(isi?.halaman ?? [])], teksIsi);
    const tulisan = siapkan(isi?.tulisan ?? [], teksIsi);
    const tempat = siapkan(baris ?? [], teksTempat);
    // Baru disusun saat ada yang salah ketik.
    let kata: Kosakata | undefined;
    const kosakata = () => (kata ??= susunKosakata([...halaman, ...tulisan, ...tempat].map((s) => s.semua)));
    return { halaman, tulisan, tempat, kosakata };
  }, [isi, baris]);
  const lengkap = !!isi && (!!baris || gagal);
  const { hasil, untuk } = useMemo(() => {
    const cari = (varian: string[]) => ({
      halaman: cariSiap(siap.halaman, varian),
      tulisan: cariSiap(siap.tulisan, varian),
      tempat: cariSiap(siap.tempat, varian),
    });
    type Hasil = ReturnType<typeof cari>;
    // Sebelum semua data termuat, belum tentu kata aslinya tidak ada.
    const ada = (h: Hasil) => !lengkap || h.halaman.length + h.tulisan.length + h.tempat.length > 0;
    return q ? cariBertahap(q, cari, ada, siap.kosakata) : { hasil: cari([]), untuk: undefined };
  }, [q, siap, lengkap]);
  const { halaman, tulisan, tempat } = hasil;
  const kosong = lengkap && !halaman.length && !tulisan.length && !tempat.length;

  return (
    <div className="bch-cari">
      <div className="bch-cari-baris" role="search">
        <input
          className="bch-input bch-cari-besar"
          type="search"
          value={kata}
          autoFocus
          onChange={(e) => setKata(e.target.value)}
          placeholder="Tulisan, tempat, atau makanan"
          aria-label="Cari di Barelang.co"
          enterKeyHint="search"
          autoComplete="off"
        />
      </div>
      {!q && (
        <ul className="bch-cari-contoh" aria-label="Contoh pencarian">
          {CONTOH.map((k) => (
            <li key={k}>
              <button type="button" onClick={() => setKata(k)}>
                {k}
              </button>
            </li>
          ))}
        </ul>
      )}
      {gagal && <p className="bch-note">Daftar tempat tidak dapat dimuat. Halaman dan tulisan tetap bisa dicari.</p>}
      {q && (
        <div className="bch-cari-hasil" aria-live="polite">
          {untuk && <p className="bch-note">Tidak ada “{q}”. Ini hasil untuk “{untuk}”.</p>}
          <Kelompok key={`h${q}`} nama="Halaman" isi={halaman} langkah={LANGKAH_ATAS} baris={barisIsi} />
          <Kelompok key={`t${q}`} nama="Tulisan" isi={tulisan} langkah={LANGKAH_ATAS} baris={barisIsi} />
          <Kelompok
            key={`p${q}`}
            nama="Tempat"
            isi={tempat}
            langkah={LANGKAH_HASIL}
            baris={(b) => (
              <li key={b.id}>
                {b.h ? (
                  <Link href={`/info/tempat/${b.id}`} prefetch={false}>
                    <span>{namaRingkas(b.nama)}</span>
                    <span className="ket">{keterangan(b, q)}</span>
                  </Link>
                ) : (
                  <span className="polos">
                    <span>{namaRingkas(b.nama)}</span>
                    <span className="ket">{keterangan(b, q)}</span>
                  </span>
                )}
              </li>
            )}
          />
          {kosong && <p>Tidak ada hasil untuk “{q}”. Coba kata lain.</p>}
        </div>
      )}
    </div>
  );
}
