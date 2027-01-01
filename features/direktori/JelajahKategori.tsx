"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { KECAMATAN } from "@/lib/data/konstanta";
import { ejaanLain } from "@/lib/ejaan";
import { cariBertahap, susunKosakata, type Kosakata } from "@/lib/kata-dicari";
import BarisTempat from "./BarisTempat";
import type { BarisTempat as Baris, Jenis } from "./data";
import PetaKategori, { type PinKategori } from "./PetaKategori";
import { susunUbin } from "./susun-ubin";

/** Ubin yang tampil di ponsel sebelum "Jenis Lain" diketuk, termasuk Semua. */
const UBIN_PONSEL = 5;
const LANGKAH = 48;

type Saring = { q: string; c: string; igd: boolean };
const KOSONG: Saring = { q: "", c: "", igd: false };

const keUrl = (f: Saring) => {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.c) p.set("kecamatan", f.c);
  if (f.igd) p.set("igd", "1");
  const s = p.toString();
  return s ? `?${s}` : "";
};
const dariUrl = (): Saring => {
  const p = new URLSearchParams(window.location.search);
  const c = p.get("kecamatan") ?? "";
  return { q: p.get("q") ?? "", c: (KECAMATAN as readonly string[]).includes(c) ? c : "", igd: p.get("igd") === "1" };
};

// Satu berkas per kategori, dipakai bersama semua halaman jenisnya, jadi pindah jenis tidak mengunduh ulang.
const simpanan = new Map<string, Promise<Baris[]>>();
function muat(slug: string): Promise<Baris[]> {
  const ada = simpanan.get(slug);
  if (ada) return ada;
  const baru = fetch(`/info/direktori/baris/${slug}.json`).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<Baris[]>;
  });
  simpanan.set(slug, baru);
  baru.catch(() => simpanan.delete(slug));
  return baru;
}

const pecah = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
const teksBaris = (b: Baris) => `${b.n} ${b.a ?? ""} ${b.m}`;
/** Semua kata yang diketik harus menjadi awal salah satu kata di baris itu. "mi" dan "mie" dianggap sama. */
const cocok = (isi: string[], kata: string[]) => kata.every((k) => isi.some((i) => i.startsWith(k) || i === ejaanLain(k)));

const LEBAR = "(min-width: 801px)";
const pantauLebar = (f: () => void) => {
  const m = window.matchMedia(LEBAR);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};

type Props = {
  /** slug kategori */
  slug: string;
  namaKategori: string;
  jenis: Jenis[];
  /** id jenis yang sedang dibuka, null untuk semua jenis */
  aktif: string | null;
  awal: Baris[];
  total: number;
  adaIgd: boolean;
  /** tempat yang punya titik di peta */
  bertitik: number;
  ikon?: { glyph: string; warna: string };
  /** judul dan lede, di samping kotak cari */
  kepala: ReactNode;
  children: ReactNode;
};

/**
 * Isi halaman kategori dan halaman jenisnya (PEDOMAN 4.6). Baris pertama dan ubin jenis datang dari server, jadi
 * terbaca tanpa JavaScript. Sisanya dimuat dari baris/{kategori}.json untuk kotak cari, kecamatan, dan peta.
 */
export default function JelajahKategori({
  slug,
  namaKategori,
  jenis,
  aktif,
  awal,
  total,
  adaIgd,
  bertitik,
  ikon,
  kepala,
  children,
}: Props) {
  const [semua, setSemua] = useState<Baris[] | null>(null);
  const [gagal, setGagal] = useState(false);
  const [f, setF] = useState<Saring>(KOSONG);
  const [tampil, setTampil] = useState(awal.length);
  const [luas, setLuas] = useState(false);
  const [peta, setPeta] = useState(false);
  const lebar = useSyncExternalStore(
    pantauLebar,
    () => window.matchMedia(LEBAR).matches,
    () => false,
  );

  useEffect(() => {
    let hidup = true;
    muat(slug)
      .then((d) => {
        if (!hidup) return;
        setSemua(d);
        setF(dariUrl());
      })
      .catch(() => hidup && setGagal(true));
    return () => {
      hidup = false;
    };
  }, [slug]);

  const ubah = (bagian: Partial<Saring>) => {
    const baru = { ...f, ...bagian };
    setF(baru);
    setTampil(awal.length);
    window.history.replaceState(null, "", `${window.location.pathname}${keUrl(baru)}`);
  };

  const q = f.q.trim();
  const ada = !!q || !!f.c || f.igd;
  const siap = useMemo(() => {
    const isi = (semua ?? []).map((b) => ({ b, isi: pecah(teksBaris(b)) }));
    let kata: Kosakata | undefined;
    return { isi, kosakata: () => (kata ??= susunKosakata((semua ?? []).map(teksBaris))) };
  }, [semua]);
  // Nama yang diketik dicari di seluruh kategori dulu, jadi kecamatan yang kosong tidak dianggap salah ketik.
  const dicari = useMemo(() => {
    if (!q) return semua ?? [];
    const cari = (varian: string[]) => {
      const kata = varian.map(pecah).filter((k) => k.length);
      const urutan = siap.isi.map((s) => ({ b: s.b, ke: kata.findIndex((k) => cocok(s.isi, k)) })).filter((x) => x.ke >= 0);
      return urutan.sort((a, b) => Math.min(a.ke, 1) - Math.min(b.ke, 1)).map((x) => x.b);
    };
    return cariBertahap(q, cari, (h) => h.length > 0, siap.kosakata).hasil;
  }, [q, semua, siap]);
  const tersaring = useMemo(() => dicari.filter((b) => (!f.c || b.c === f.c) && (!f.igd || b.igd)), [dicari, f.c, f.igd]);
  const hasil = useMemo(
    () => (semua ? (aktif ? tersaring.filter((b) => b.g === aktif) : tersaring) : awal),
    [semua, aktif, tersaring, awal],
  );
  const pins = useMemo<PinKategori[]>(
    () =>
      (semua ? hasil : []).flatMap((b) =>
        b.y == null || b.x == null ? [] : [{ id: b.id, nama: b.n, lat: b.y, lng: b.x, perkiraan: !!b.p }],
      ),
    [semua, hasil],
  );

  const jumlah = semua ? hasil.length : total;
  const perJenis = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of tersaring) m.set(b.g, (m.get(b.g) ?? 0) + 1);
    return m;
  }, [tersaring]);
  const angka = (id: string | null, asli: number) => (semua && ada ? (id ? (perJenis.get(id) ?? 0) : tersaring.length) : asli);

  const ubin = [{ id: null as string | null, nama: "Semua", jumlah: jenis.reduce((n, j) => n + j.jumlah, 0) }, ...jenis];
  const u = { l: susunUbin(ubin.length, [4, 5, 6]), t: susunUbin(ubin.length, [3, 4]) };
  const diam = ubin.filter((j, i) => i < UBIN_PONSEL || j.id === aktif).length;
  const bisaLuas = ubin.length > UBIN_PONSEL + 1;
  const gaya = {
    "--kol-l": u.l.kolom,
    "--awal-l": u.l.awal,
    "--akhir-l": u.l.akhir,
    "--kol-t": u.t.kolom,
    "--awal-t": u.t.awal,
    "--akhir-t": u.t.akhir,
  } as CSSProperties;
  // Di ponsel dua kolom: ubin pertama melebar bila jumlahnya ganjil, termasuk ubin "Jenis Lain".
  const diPonsel = bisaLuas ? (luas ? ubin.length : diam) + 1 : ubin.length;
  const adaPeta = bertitik > 0 && !!ikon;
  const alat = total > awal.length || ada;

  return (
    <>
      <div className="bch-jelajah-kepala" data-alat={alat ? "" : undefined}>
        <div>{kepala}</div>
        {alat && (
          <div className="bch-jelajah-alat" role="search">
            <label className="sr-only" htmlFor="kat-cari">
              Cari di {namaKategori}
            </label>
            <input
              id="kat-cari"
              className="bch-input"
              type="search"
              placeholder={`Cari di ${namaKategori}`}
              value={f.q}
              onChange={(e) => ubah({ q: e.target.value })}
            />
            <label className="sr-only" htmlFor="kat-kecamatan">
              Kecamatan
            </label>
            <select id="kat-kecamatan" className="bch-select" value={f.c} onChange={(e) => ubah({ c: e.target.value })}>
              <option value="">Semua Kecamatan</option>
              {KECAMATAN.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            {adaIgd && (
              <label className="bch-cek-pil">
                <input type="checkbox" checked={f.igd} onChange={(e) => ubah({ igd: e.target.checked })} />
                <span>IGD 24 Jam</span>
              </label>
            )}
          </div>
        )}
      </div>

      {jenis.length > 1 && (
        <nav
          aria-label="Jenis"
          className="bch-jenis"
          style={gaya}
          data-luas={luas || !bisaLuas ? "" : undefined}
          data-ganjil={diPonsel % 2 ? "" : undefined}
        >
          {ubin.map((j, i) => {
            const n = angka(j.id, j.jumlah);
            return (
              <Link
                key={j.id ?? "semua"}
                href={`/info/direktori/${slug}${j.id ? `/${j.id.replace(/_/g, "-")}` : ""}${semua ? keUrl(f) : ""}`}
                prefetch={false}
                scroll={false}
                aria-current={j.id === aktif ? "page" : undefined}
                data-sisa={i >= UBIN_PONSEL && j.id !== aktif ? "" : undefined}
                data-nol={n === 0 ? "" : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ikon kecil 36 px, sudah dikecilkan */}
                {"gambar" in j && j.gambar && <img src={j.gambar} alt="" width={36} height={36} loading="lazy" />}
                <span className="nama">{j.nama}</span>
                <span className="angka">{n.toLocaleString("id-ID")}</span>
              </Link>
            );
          })}
          {bisaLuas && (
            <button type="button" aria-expanded={luas} onClick={() => setLuas(!luas)}>
              {luas ? "Tutup" : `${ubin.length - diam} Jenis Lain`}
            </button>
          )}
        </nav>
      )}

      <div className="bch-jelajah-bar">
        <p role="status" data-jumlah-kategori={jumlah}>
          <span>
            <b>{jumlah.toLocaleString("id-ID")}</b> tempat
          </span>
          {ada && (
            <button type="button" className="bch-tautan-tombol" onClick={() => ubah(KOSONG)}>
              Hapus Saringan
            </button>
          )}
        </p>
        {adaPeta && (
          <div className="bch-jelajah-mode" role="group" aria-label="Tampilan">
            <button type="button" aria-pressed={!peta} onClick={() => setPeta(false)}>
              Daftar
            </button>
            <button type="button" aria-pressed={peta} onClick={() => setPeta(true)}>
              Peta
            </button>
          </div>
        )}
      </div>

      <div className="bch-kategori-isi" data-ada-peta={adaPeta ? "" : undefined} data-mode={peta ? "peta" : "daftar"}>
        <div className="bch-kategori-daftar">
          <h2 className="sr-only">Daftar Tempat</h2>
          {jumlah === 0 ? (
            <p>
              Tidak ada yang cocok.{" "}
              {aktif && tersaring.length > 0 ? (
                <Link href={`/info/direktori/${slug}${keUrl(f)}`} prefetch={false} scroll={false}>
                  Lihat {tersaring.length.toLocaleString("id-ID")} tempat di {namaKategori}
                </Link>
              ) : (
                <Link href={`/info/direktori${keUrl(f)}`} prefetch={false}>
                  Cari di seluruh direktori
                </Link>
              )}
            </p>
          ) : (
            <ul className="bch-daftar-baris bch-daftar-tanpa-atas" data-kolom={adaPeta ? undefined : 2}>
              {hasil.slice(0, tampil).map((b) => (
                <li key={b.id}>
                  <BarisTempat b={b} />
                </li>
              ))}
            </ul>
          )}
          {jumlah > tampil && !gagal && (
            <button
              type="button"
              className="bch-btn mt-4"
              data-variant="ghost"
              disabled={!semua}
              onClick={() => setTampil(tampil + LANGKAH)}
            >
              Tampilkan {Math.min(LANGKAH, jumlah - tampil).toLocaleString("id-ID")} Tempat Lagi
            </button>
          )}
          {gagal && <p className="bch-catatan-halaman">Daftar lengkapnya tidak dapat dimuat. Coba muat ulang halaman.</p>}
          {children}
        </div>
        {adaPeta && (
          <aside className="bch-kategori-samping" aria-label="Peta">
            {lebar || peta ? (
              <PetaKategori pins={pins} glyph={ikon.glyph} warna={ikon.warna} ikuti={ada} />
            ) : (
              <div className="bch-kategori-peta-kosong" aria-hidden="true" />
            )}
            {!ada && bertitik < total && (
              <p className="bch-catatan-halaman" data-baru-bertitik>
                Baru {bertitik.toLocaleString("id-ID")} dari {total.toLocaleString("id-ID")} tempat punya titik di peta.
              </p>
            )}
          </aside>
        )}
      </div>
    </>
  );
}
