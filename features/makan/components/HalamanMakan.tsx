"use client";

import { versiIlustrasi } from "@/lib/ilustrasi";
import dynamic from "next/dynamic";
import { KIRIMAN_AKTIF } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import FeriTerakhirMuat from "@/features/jalan/FeriTerakhirMuat";
import { areaCounts, areaMap, categoryCounts, categoryMap, dalamKategori, ferries, kawasanBerisi, places } from "../lib/data";
import { FilterProvider, useAlamat, useFilters } from "../lib/filters";
import { DEK_HIDANGAN, grafisHidanganKecil, kategoriDariSlug, RUMPUN } from "../lib/hidangan";
import { catName, HALAL_LABEL, miring, useI18n, type KunciTeks } from "../lib/i18n";
import { getPanduan, ID_SAMPUL, panduan, type Panduan } from "../lib/panduan";
import { RADIUS_FERI_KM, tautanPeta } from "../lib/saring";
import type { Lang, PlaceWithGeo, RecLabel } from "../lib/types";
import BarisTempat from "./BarisTempat";
import { UbinHidangan } from "./IndeksHidangan";
import Remah from "./Remah";
import HalamanDaftar from "./HalamanDaftar";
import PetaCetak from "./PetaCetak";
import SearchBar, { PesanKosong } from "./SearchBar";

const TrailMap = dynamic(() => import("./TrailMap"), { ssr: false });

const Panah = () => (
  <span className="mk-panah" aria-hidden="true">
    →
  </span>
);

function TautanAksi({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="mk-aksi-tautan">
      {children} <Panah />
    </Link>
  );
}

function KepalaBagian({ judul, dek, tautan }: { judul: string; dek?: string; tautan?: ReactNode }) {
  return (
    <div className="mk-kepala">
      <h2>{judul}</h2>
      {dek && <p>{dek}</p>}
      {tautan && <div className="mk-kepala-tautan">{tautan}</div>}
    </div>
  );
}

// ---- Sebelum Feri Pulang ----
function ModulFeri() {
  const { t, lang } = useI18n();
  const [aktif, setAktif] = useState(ferries[0].id);
  const dekat = (id: string) =>
    places
      .filter((p) => p.nearestFerryId === id && p.nearestFerryKm <= RADIUS_FERI_KM)
      .sort((a, b) => a.nearestFerryKm - b.nearestFerryKm);
  const daftar = dekat(aktif);
  // Dua kolom di layar lebar, jadi jumlahnya selalu genap supaya baris terakhir terisi.
  const tampil = daftar.slice(0, Math.min(6, daftar.length - (daftar.length % 2) || 1));
  const nama = ferries.find((f) => f.id === aktif)?.label ?? "";

  return (
    <section className="bch-seksi mk-feri">
      <KepalaBagian
        judul={t("near_title")}
        dek={t("near_dek", { km: RADIUS_FERI_KM })}
        tautan={<TautanAksi href={`/makan/dekat-feri?terminal=${aktif}`}>{t("near_all", { nama })}</TautanAksi>}
      />
      <div className="mk-terminal" role="group" aria-label={t("near_terminal")}>
        {ferries.map((f) => (
          <button key={f.id} type="button" aria-pressed={aktif === f.id} onClick={() => setAktif(f.id)}>
            <span>{f.label}</span>
            <span className="mk-terminal-n">{dekat(f.id).length}</span>
          </button>
        ))}
      </div>
      <ul className="mk-daftar" key={lang}>
        {tampil.map((p) => (
          <li key={p.id}>
            <BarisTempat place={p} tanpaMenu />
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---- Entri panduan ----
function EntriPanduan({ g }: { g: Panduan }) {
  const { lang, t } = useI18n();
  const durasi = g.durasi(lang);
  return (
    <Link href={`/makan/panduan/${g.id}`} prefetch={false} className="mk-entri">
      <span className="mk-entri-gambar">
        <Image src={versiIlustrasi(g.grafis)} alt="" width={352} height={352} loading="lazy" unoptimized />
      </span>
      <span className="mk-entri-teks">
        <span className="mk-entri-judul">{g.judul(lang)}</span>
        <span className="mk-entri-dek">{miring(g.dek(lang))}</span>
        <span className="mk-entri-data">
          {g.tempat.length} {t("results")}
          {durasi && ` · ${durasi}`}
        </span>
      </span>
    </Link>
  );
}

function DaftarLabel({ label, judul }: { label: RecLabel; judul: KunciTeks }) {
  const { t } = useI18n();
  const isi = places.filter((p) => p.labels.includes(label));
  return (
    <section>
      <KepalaBagian judul={t(judul)} tautan={<TautanAksi href={tautanPeta({ labels: [label] })}>{`${t("see_all")} (${isi.length})`}</TautanAksi>} />
      <ul className="mk-daftar">
        {isi.slice(0, 3).map((p) => (
          <li key={p.id}>
            <BarisTempat place={p} ringkas />
          </li>
        ))}
      </ul>
    </section>
  );
}

// Tombol acak dipilih saat ditekan, jadi tidak ada beda antara server dan browser.
function TombolAcak() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <button
      type="button"
      className="bch-btn"
      onClick={() => router.push(`/makan/tempat/${places[Math.floor(Math.random() * places.length)].id}`)}
    >
      {t("random")}
    </button>
  );
}

// ---- Mau Makan Apa? ----
// Hanya hidangan yang sudah ada tempatnya, dalam satu kisi rapat. Kotak "Bingung Pilih?" mengisi sisa kolom baris
// terakhir, berapa pun jumlah hidangannya; `--sN` adalah sisa kolom untuk kisi N kolom.
const HIDANGAN_BERISI = RUMPUN.flatMap((r) => r.kategori).filter((id) => categoryCounts[id]);
const sisaKolom = (kolom: number) => kolom - (HIDANGAN_BERISI.length % kolom);
const SISA = { "--s3": sisaKolom(3), "--s5": sisaKolom(5), "--s7": sisaKolom(7) } as CSSProperties;

function KisiHidangan() {
  const { t } = useI18n();
  return (
    <ul className="mk-kisi" style={SISA}>
      {HIDANGAN_BERISI.map((id, i) => (
        <li key={id}>
          <UbinHidangan id={id} n={categoryCounts[id]} segera={i < 7} />
        </li>
      ))}
      <li className="mk-bingung">
        <div>
          <h3>{t("random_title")}</h3>
          <p>{t("random_dek", { n: places.length })}</p>
          <div className="mk-bingung-tombol">
            <TombolAcak />
            <Link href="/makan/peta" prefetch={false} className="bch-btn" data-variant="ghost">
              {t("idx_all")}
            </Link>
          </div>
        </div>
      </li>
    </ul>
  );
}

function BerandaIsi() {
  const { t, lang } = useI18n();
  const { state, results } = useFilters();
  const mencari = state.query.trim().length > 0;
  const sampul = getPanduan(ID_SAMPUL) ?? panduan[0];
  const lain = panduan.filter((g) => g.id !== sampul.id);
  const chips: { teks: string; href: string }[] = [
    { teks: t("open_now"), href: tautanPeta({ openNow: true }) },
    { teks: HALAL_LABEL.halal[lang], href: tautanPeta({ halal: ["halal"] }) },
    { teks: t("nav_ferry"), href: "/makan/dekat-feri" },
    { teks: t("breakfast"), href: tautanPeta({ waktu: ["sarapan"] }) },
    { teks: t("late"), href: tautanPeta({ waktu: ["larut"] }) },
    { teks: t("cheap"), href: tautanPeta({ murah: true }) },
  ];

  return (
    <div className="bch-page mk-beranda">
      <div className="mk-pembuka">
        <h1>
          <b>{places.length}</b> {t("home_count")}
        </h1>
        <SearchBar besar />
        <div className="mk-chips">
          {chips.map((c) => (
            <Link key={c.href} href={c.href} prefetch={false} className="mk-chip">
              {c.teks}
            </Link>
          ))}
        </div>
      </div>

      {mencari ? (
        <section className="bch-seksi">
          <div className="mk-hasil-baris">
            <span className="mk-hasil-n" role="status">
              {results.length} {t("results")}
            </span>
            <TautanAksi href={tautanPeta({ query: state.query })}>{t("see_all")}</TautanAksi>
          </div>
          {results.length === 0 ? (
            <PesanKosong />
          ) : (
            <ul className="mk-daftar">
              {results.slice(0, 10).map((p) => (
                <li key={p.id}>
                  <BarisTempat place={p} Judul="h2" />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          <section className="bch-seksi">
            <KepalaBagian judul={t("idx_title")} tautan={<TautanAksi href="/makan/hidangan">{t("dishes_all")}</TautanAksi>} />
            <KisiHidangan />
          </section>

          <section className="bch-seksi">
            <KepalaBagian judul={t("guides_title")} tautan={<TautanAksi href="/makan/panduan">{t("guides_all")}</TautanAksi>} />
            <div className="mk-panduan-lima">
              <EntriPanduan g={sampul} />
              <div>
                {lain.slice(0, 4).map((g) => (
                  <EntriPanduan key={g.id} g={g} />
                ))}
              </div>
            </div>
          </section>

          <ModulFeri />

          <section className="bch-seksi mk-kawasan-beranda">
            <PetaCetak />
            <div className="mk-kaki">
              <p className="mk-catatan">{t("map_legend")}</p>
              <TautanAksi href="/makan/peta">{t("map_open")}</TautanAksi>
            </div>
            <div className="mk-kawasan-daftar">
              <KepalaBagian judul={t("areas_title")} />
              <DaftarKawasan />
            </div>
            <div className="mk-kaki">
              <TautanAksi href="/makan/food-court">Food Court dan Pujasera</TautanAksi>
            </div>
          </section>

          <div className="bch-seksi mk-dua-kolom">
            <DaftarLabel label="legendaris" judul="legend_title" />
            <DaftarLabel label="hidden-gem" judul="rare_title" />
          </div>

          <aside className="bch-seksi mk-pita">
            <p>{t("trust")}</p>
            <div className="mk-pita-tautan">
              <TautanAksi href="/makan/cara-memilih">{t("how")}</TautanAksi>
              {KIRIMAN_AKTIF && <TautanAksi href="/koreksi">{t("fix")}</TautanAksi>}
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

export function BerandaMakan() {
  return (
    <FilterProvider>
      <BerandaIsi />
    </FilterProvider>
  );
}

function DaftarKawasan() {
  return (
    <ul className="mk-tautan-daftar" style={{ "--baris": Math.ceil(kawasanBerisi.length / 2) } as CSSProperties}>
      {kawasanBerisi.map((a) => (
        <li key={a.id}>
          <Link href={`/makan/kawasan/${a.id}`} prefetch={false}>
            <span>{a.name}</span>
            <span className="mk-tautan-n">{areaCounts[a.id]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ---- Halaman Peta ----
export function PetaSemua() {
  const { t } = useI18n();
  return (
    <FilterProvider>
      <HalamanDaftar penuh kepala={<h1 className="sr-only">{t("nav_map")}</h1>} />
    </FilterProvider>
  );
}

// ---- Hidangan ----
function KepalaHidangan({ kategori }: { kategori: string }) {
  const { t, lang } = useI18n();
  const nama = catName(lang, categoryMap[kategori]);
  return (
    <div className="mk-kepala-gambar">
      <div>
        <Remah isi={[{ teks: t("nav_home"), href: "/makan" }, { teks: t("nav_dish"), href: "/makan/hidangan" }, { teks: nama }]} />
        <h1 className="mk-judul">{nama}</h1>
        <p className="bch-lede">{miring(DEK_HIDANGAN[kategori]?.[lang] ?? "")}</p>
      </div>
      <Image className="bch-grafis" src={versiIlustrasi(grafisHidanganKecil(kategori))} alt="" width={352} height={352} priority unoptimized />
    </div>
  );
}

export function HidanganHalaman({ slug, bacaan }: { slug: string; bacaan?: ReactNode }) {
  const kategori = kategoriDariSlug(slug) ?? "";
  const dasar = useCallback((p: PlaceWithGeo) => dalamKategori(p, kategori), [kategori]);
  return (
    <FilterProvider dasar={dasar}>
      <HalamanDaftar kepala={<KepalaHidangan kategori={kategori} />} tanpa={["hidangan"]} bawah={bacaan} />
    </FilterProvider>
  );
}

// ---- Kawasan ----
export function KawasanIndeks() {
  const { t } = useI18n();
  return (
    <div className="bch-page">
      <Remah isi={[{ teks: t("nav_home"), href: "/makan" }, { teks: t("nav_area") }]} diMenu />
      <h1 className="sr-only">{t("nav_area")}</h1>
      <div className="mk-kawasan mk-kawasan-halaman">
        <div className="mk-kawasan-peta">
          <PetaCetak />
          <p className="mk-catatan">{t("map_legend")}</p>
        </div>
        <DaftarKawasan />
      </div>
    </div>
  );
}

const PERINGKAT_HIDANGAN = (dasar: PlaceWithGeo[], lang: Lang) => {
  const hitung: Record<string, number> = {};
  for (const p of dasar) hitung[p.category] = (hitung[p.category] ?? 0) + 1;
  return Object.entries(hitung)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => catName(lang, categoryMap[id]));
};

function KepalaKawasan({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const nama = areaMap[id]?.name ?? "";
  const dek = useMemo(() => PERINGKAT_HIDANGAN(places.filter((p) => p.area === id), lang).join(" · "), [id, lang]);
  return (
    <div>
      <Remah isi={[{ teks: t("nav_home"), href: "/makan" }, { teks: t("nav_area"), href: "/makan/kawasan" }, { teks: nama }]} />
      <h1 className="mk-judul">{nama}</h1>
      <p className="bch-lede">{miring(dek)}</p>
    </div>
  );
}

export function KawasanHalaman({ id }: { id: string }) {
  const dasar = useCallback((p: PlaceWithGeo) => p.area === id, [id]);
  return (
    <FilterProvider dasar={dasar}>
      <HalamanDaftar kepala={<KepalaKawasan id={id} />} tanpa={["kawasan"]} />
    </FilterProvider>
  );
}

// ---- Dekat feri ----
function KepalaFeri({ aktif }: { aktif: string }) {
  const { t } = useI18n();
  const { set } = useFilters();
  return (
    <div className="mk-kepala-gambar">
      <div>
        <Remah isi={[{ teks: t("nav_home"), href: "/makan" }, { teks: t("nav_ferry") }]} diMenu />
        <h1 className="sr-only">{t("nav_ferry")}</h1>
        <p className="bch-lede">{t("near_dek", { km: RADIUS_FERI_KM })}</p>
        <div className="mk-terminal mk-terminal-datar" role="group" aria-label={t("near_terminal")}>
          {ferries.map((f) => (
            <button key={f.id} type="button" aria-pressed={aktif === f.id} onClick={() => set({ ferry: f.id })}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <Image className="bch-grafis" src={versiIlustrasi("/grafis/panduan/kecil/dekat-feri.webp")} alt="" width={352} height={352} priority unoptimized />
    </div>
  );
}

/** `terminalPerMakan` dihitung di server (app/makan/dekat-feri) supaya data feri tidak ikut ke peramban. */
export function DekatFeri({ terminalPerMakan }: { terminalPerMakan: Record<string, string> }) {
  const search = useAlamat();
  const minta = new URLSearchParams(search).get("terminal");
  const aktif = ferries.some((f) => f.id === minta) ? (minta as string) : ferries[0].id;
  const dasar = useCallback(
    (p: PlaceWithGeo) => p.nearestFerryId === aktif && p.nearestFerryKm <= RADIUS_FERI_KM,
    [aktif],
  );
  const terminal = terminalPerMakan[aktif] ?? null;
  const nama = ferries.find((f) => f.id === aktif)?.label;
  return (
    <FilterProvider dasar={dasar} urutAwal="ferry">
      <HalamanDaftar
        kepala={<KepalaFeri aktif={aktif} />}
        tanpa={["terminal"]}
        urut={["ferry", "larut", "harga", "az"]}
        bawah={terminal ? <FeriTerakhirMuat terminal={terminal} namaTerminal={nama} /> : null}
      />
    </FilterProvider>
  );
}

// ---- Panduan ----
export function PanduanIndeks() {
  const { t } = useI18n();
  return (
    <div className="bch-page">
      <Remah isi={[{ teks: t("nav_home"), href: "/makan" }, { teks: t("nav_guides") }]} diMenu />
      <h1 className="sr-only">{t("nav_guides")}</h1>
      <div className="mk-entri-kisi mk-bagian">
        {panduan.map((g) => (
          <EntriPanduan key={g.id} g={g} />
        ))}
      </div>
    </div>
  );
}

function KepalaPanduan({ g }: { g: Panduan }) {
  const { t, lang } = useI18n();
  const durasi = g.durasi(lang);
  return (
    <div className="mk-kepala-gambar" data-lebar={g.berurut ? "" : undefined}>
      <div>
        <Remah isi={[{ teks: t("nav_home"), href: "/makan" }, { teks: t("nav_guides"), href: "/makan/panduan" }, { teks: g.judul(lang) }]} />
        <h1 className="mk-judul">{g.judul(lang)}</h1>
        <p className="bch-lede">{miring(g.dek(lang))}</p>
        <p className="mk-data-baris">
          {g.tempat.length} {t("results")}
          {durasi && ` · ${durasi}`}
        </p>
      </div>
      <Image className="bch-grafis" src={versiIlustrasi(g.grafis)} alt="" width={352} height={352} priority unoptimized />
    </div>
  );
}

// Jalur punya urutan, jadi tidak disaring. Daftar hitungan memakai halaman daftar biasa.
export function PanduanHalaman({ id }: { id: string }) {
  const { t } = useI18n();
  const g = getPanduan(id);
  const ids = useMemo(() => new Set(g?.tempat.map((p) => p.id)), [g]);
  const dasar = useCallback((p: PlaceWithGeo) => ids.has(p.id), [ids]);
  if (!g) return null;
  if (!g.berurut) {
    return (
      <FilterProvider dasar={dasar}>
        <HalamanDaftar kepala={<KepalaPanduan g={g} />} />
      </FilterProvider>
    );
  }
  return (
    <div className="bch-page mk-tata" data-tampil="daftar">
      <div className="mk-tata-kepala">
        <KepalaPanduan g={g} />
      </div>
      <div className="mk-tata-daftar">
        <ol className="mk-daftar">
          {g.tempat.map((p, i) => (
            <li key={p.id}>
              <BarisTempat place={p} Judul="h2" nomor={i + 1} />
            </li>
          ))}
        </ol>
      </div>
      <div className="mk-tata-peta" data-selalu>
        <div className="mk-tata-peta-dalam">
          <TrailMap stops={g.tempat} />
          <p className="mk-peta-catatan">{t("guide_line_note")}</p>
        </div>
      </div>
    </div>
  );
}
