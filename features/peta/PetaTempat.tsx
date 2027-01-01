"use client";

import type { Map as MapLibre } from "maplibre-gl";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { IkonLingkaran, JENIS_PETA, KELOMPOK_PETA, KELOMPOK_URUT } from "@/components/map/icons";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import { useNow } from "@/features/langit-laut/hooks/useBrowser";
import { useOfs } from "@/features/langit-laut/hooks/useOfs";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import CctvLayer from "@/features/langit-laut/components/CctvLayer";
import CctvPlayer from "@/features/langit-laut/components/CctvPlayer";
import LandMask from "@/features/langit-laut/components/LandMask";
import OfsField from "@/features/langit-laut/components/OfsField";
import PetaKerja, { usePeta } from "@/features/peta/PetaKerja";
import PetaMarker from "@/features/peta/PetaMarker";
import RadarLayer from "@/features/langit-laut/components/RadarLayer";
import type { FramesResponse } from "@/features/langit-laut/lib/api-types";
import type { Cam } from "@/features/langit-laut/lib/cctv";
import type { SumberGelombang } from "@/features/langit-laut/lib/copernicus";
import { PREF, bmkgBaruGagal, catatBmkgGagal, readPref } from "@/features/langit-laut/lib/prefs";
import { ageMinutesOf } from "@/features/langit-laut/lib/radar";
import { RADAR_OLD_MIN } from "@/features/langit-laut/lib/status";
import { namaRingkas } from "@/lib/nama-ringkas";
import { cariPin, type PesanLokasi } from "./CariPeta";
import DaftarJenis from "./DaftarJenis";
import { jenisDari, jenisPenting } from "./jenis-tempat";
import KartuPin from "./KartuPin";
import LapisanTempat, { type FiturPin } from "./LapisanTempat";
import type { PinPeta } from "./lapisan";
import { type DasarPeta, KREDIT_SATELIT, MAP_BOUNDS } from "./style";
import { ZOOM_TEMPAT } from "./zoom";
import "@/features/langit-laut/langit-laut.css";
import "@/features/langit-laut/cuaca.css";
import "./peta.css";

/** Tampilan awal Peta Tempat: Pulau Batam, seperti contoh tampilan. Rempang dan Galang terlihat setelah digeser. */
const TAMPILAN_TEMPAT: [[number, number], [number, number]] = [
  [103.8, 0.975],
  [104.18, 1.205],
];

const PILIHAN_DASAR: { id: DasarPeta; nama: string }[] = [
  { id: "peta", nama: "Peta" },
  { id: "satelit", nama: "Satelit" },
  { id: "gabungan", nama: "Satelit dan Nama" },
];

type Lapisan = "radar" | "gelombang" | "kamera";
const LAPISAN: { id: Lapisan; nama: string; label: string; ikon: ReactNode }[] = [
  {
    id: "radar",
    nama: "Hujan",
    label: "Radar Hujan",
    ikon: <path d="M7 15a4 4 0 0 1-.6-7.96 5.5 5.5 0 0 1 10.6-.9A4.5 4.5 0 0 1 17 15M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5" />,
  },
  {
    id: "gelombang",
    nama: "Gelombang",
    label: "Tinggi Gelombang",
    ikon: <path d="M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 16c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />,
  },
  {
    id: "kamera",
    nama: "CCTV",
    label: "Kamera CCTV",
    ikon: <path d="M3 7h11v10H3ZM14 10.5 21 7v10l-7-3.5Z" />,
  },
];
const LAPISAN_MATI: Record<Lapisan, boolean> = { radar: false, gelombang: false, kamera: false };

/** Titik sebanyak ini atau kurang tidak berdesakan, jadi ikon dan namanya langsung tampil. */
const SEDIKIT = 60;
/** Mulai zoom ini semua tempat bernama. */
const ZOOM_NAMA = 15;
/** Jalan dan bangunan di sekitar tempatnya sudah terlihat. */
const ZOOM_PASTI = 16.5;
/** Titik perkiraan bisa meleset, jadi dibuka lebih lebar. */
const ZOOM_PERKIRAAN = 14;

const JENIS = new Map(JENIS_PETA.map((j) => [j.id, j]));
const SEMUA_JENIS: ReadonlySet<string> = new Set(JENIS.keys());
const TANPA_JENIS: ReadonlySet<string> = new Set();

type PinBerjenis = PinPeta & { jenis: string };

/** Bagian tinggi peta yang ditutup daftar jenis di ponsel (max-height .br-daftar[data-buka] di beranda.css). */
const LEMBAR_DAFTAR = 0.64;
/** Lebar kartu tempat dan tombol zoom di sisi kanan peta. */
const LEBAR_KARTU = 400;
/** Di lebar ini kartu tempat menjadi lembar bawah (beranda.css). */
const layarSempit = () => window.matchMedia("(max-width: 800px)").matches;
const gerakTenang = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function keFitur(p: PinBerjenis): FiturPin {
  const j = JENIS.get(p.jenis);
  const k = j?.kelompok ?? "makan";
  return {
    id: p.id,
    nama: p.nama,
    lat: p.lat,
    lng: p.lng,
    glyph: j?.glyph ?? "",
    warna: KELOMPOK_PETA[k].warna,
    perkiraan: p.perkiraan,
    penting: jenisPenting(p.jenis),
  };
}

/** Tombol perbesar, perkecil, dan layar penuh di kanan atas, serta akses peta untuk kendali di luar kanvas. */
function KendaliPeta({ onMap, penuh, onPenuh }: { onMap: (m: MapLibre) => void; penuh: boolean; onPenuh: () => void }) {
  const map = usePeta();
  useEffect(() => onMap(map), [map, onMap]);
  return (
    <div className="br-zoom">
      <button type="button" aria-label="Perbesar peta" onClick={() => map.zoomIn({ animate: !gerakTenang() })}>
        +
      </button>
      <button type="button" aria-label="Perkecil peta" onClick={() => map.zoomOut({ animate: !gerakTenang() })}>
        −
      </button>
      <button type="button" aria-label={penuh ? "Keluar dari layar penuh" : "Layar penuh"} onClick={onPenuh}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          {penuh ? <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" /> : <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />}
        </svg>
      </button>
    </div>
  );
}

function CariTempat({ pins, onPilih }: { pins: PinPeta[]; onPilih: (p: PinPeta) => void }) {
  const [q, setQ] = useState("");
  const idHasil = useId();
  const hasil = useMemo(() => cariPin(pins, q), [pins, q]);
  const ketik = q.trim().length >= 2;
  const pilih = (p: PinPeta) => {
    onPilih(p);
    setQ("");
  };
  return (
    <div className="br-cari">
      <input
        className="bch-input"
        type="search"
        aria-label="Cari tempat atau kecamatan"
        placeholder="Cari tempat atau kecamatan"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          // Fokus pindah ke tombol tutup kartu; tanpa preventDefault, Enter yang sama langsung menutupnya.
          if (e.key === "Enter" && hasil[0]) {
            e.preventDefault();
            pilih(hasil[0]);
          }
          if (e.key === "Escape" && q) {
            e.stopPropagation();
            setQ("");
          }
        }}
        aria-controls={ketik ? idHasil : undefined}
      />
      {ketik && (
        <ul id={idHasil} className="br-cari-hasil">
          {hasil.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => pilih(p)}>
                {namaRingkas(p.nama)} <span>{p.lokasi}</span>
              </button>
            </li>
          ))}
          {!hasil.length && (
            <li className="br-cari-kosong">
              Tidak ada di peta ini. <Link href={`/cari?${new URLSearchParams({ q: q.trim() })}`}>Cari “{q.trim()}” di seluruh situs</Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

const SEGAR_MS = 2 * 60 * 1000;
const tanpaAksi = () => {};

/** Peta Tempat di beranda (PEDOMAN 3.2, 5.2, 5.3). */
export default function PetaTempat() {
  const theme = useSiteTheme();
  const [map, setMap] = useState<MapLibre | null>(null);
  const [semuaPin, setSemuaPin] = useState<PinBerjenis[] | null>(null);
  const [pinGagal, setPinGagal] = useState(false);
  const [pilihan, setPilihan] = useState(SEMUA_JENIS);
  // Titik disembunyikan sendiri supaya lapisan cuaca terbaca, lalu kembali saat lapisannya dimatikan.
  const [tersembunyi, setTersembunyi] = useState(false);
  const [daftarBuka, setDaftarBuka] = useState(false);
  const idDaftar = useId();
  const [lapisan, setLapisan] = useState(LAPISAN_MATI);
  const [dasar, setDasar] = useState<DasarPeta>("peta");
  const [penuh, setPenuh] = useState(false);
  // Peta yang sudah diklik digulir tanpa Ctrl sampai tetikusnya keluar.
  const [aktif, setAktif] = useState(false);
  const [pilihId, setPilihId] = useState<string | null>(() => new URLSearchParams(window.location.search).get("tempat"));
  const [saya, setSaya] = useState<[number, number] | null>(null);
  const [pesan, setPesan] = useState<PesanLokasi>(null);
  const [kamera, setKamera] = useState<Cam | null>(null);
  const [mati, setMati] = useState<Map<string, number | null>>(() => new Map());
  const now = useNow(30_000);

  const frames = useResource<FramesResponse>("/api/frames", SEGAR_MS, lapisan.radar, false);
  // Sumber gelombang mengikuti pilihan di halaman Tinggi Gelombang; BMKG gagal dimuat → Copernicus.
  const [bmkgMati, setBmkgMati] = useState(bmkgBaruGagal);
  const sumberGelombang: SumberGelombang =
    bmkgMati || readPref(PREF.sumberGelombang) === "copernicus" ? "copernicus" : "bmkg";
  const ofs = useOfs({ enabled: lapisan.gelombang, playing: false, onSweepEnd: tanpaAksi, sumber: sumberGelombang });
  const { setTilesDown: setOfsDown, gantiSumber } = ofs;
  const ubinGelombangDown = useCallback(
    (down: boolean) => {
      setOfsDown(down);
      if (down && sumberGelombang === "bmkg") {
        setBmkgMati(true);
        catatBmkgGagal(true);
        gantiSumber("copernicus");
      }
    },
    [setOfsDown, gantiSumber, sumberGelombang],
  );
  const citra = frames.data?.frames?.at(-1);
  const umur = citra ? ageMinutesOf(citra.ts, now) : null;
  const urlRadar = citra && umur !== null && umur <= RADAR_OLD_MIN ? citra.url : null;
  const validOfs = ofs.ofs?.frames[ofs.idx];

  useEffect(() => {
    let hidup = true;
    fetch("/info/direktori/pin.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<(PinPeta & { s?: string | null })[]>;
      })
      .then((d) => {
        if (!hidup) return;
        const berjenis = d.flatMap((p) => {
          const jenis = jenisDari(p.k, p.s);
          return jenis ? [{ ...p, jenis }] : [];
        });
        setSemuaPin(berjenis);
      })
      .catch(() => hidup && setPinGagal(true));
    return () => {
      hidup = false;
    };
  }, []);

  const jumlah = useMemo(() => {
    const m = new Map<string, number>();
    // Tempat lain di titik yang sama ikut dihitung.
    for (const p of semuaPin ?? []) m.set(p.jenis, (m.get(p.jenis) ?? 0) + 1 + p.lain.length);
    return m;
  }, [semuaPin]);
  const semuaDipilih = [...jumlah.keys()].every((j) => pilihan.has(j));
  const kelompokDipilih = KELOMPOK_URUT.filter((k) => JENIS_PETA.some((j) => j.kelompok === k && jumlah.has(j.id) && pilihan.has(j.id)));

  const ubahPilihan = (ids: string[], nyala: boolean) => {
    const baru = new Set(pilihan);
    for (const id of ids) if (nyala) baru.add(id); else baru.delete(id);
    // Jenis yang belum punya titik tidak ikut menahan "Hapus Semua".
    setPilihan([...baru].some((j) => jumlah.has(j)) ? baru : TANPA_JENIS);
    setTersembunyi(false);
  };

  const ubahLapisan = (id: Lapisan) => {
    const baru = { ...lapisan, [id]: !lapisan[id] };
    setLapisan(baru);
    const adaLapisan = baru.radar || baru.gelombang || baru.kamera;
    if (adaLapisan && semuaDipilih) {
      setPilihan(TANPA_JENIS);
      setTersembunyi(true);
    }
    if (!adaLapisan && tersembunyi) {
      setPilihan(SEMUA_JENIS);
      setTersembunyi(false);
    }
    // Warna gelombang hanya terbaca di atas peta biasa.
    if (baru.gelombang) setDasar("peta");
  };

  const pilihDasar = (d: DasarPeta) => {
    setDasar(d);
    if (d !== "peta" && lapisan.gelombang) ubahLapisan("gelombang");
  };

  useEffect(() => {
    if (!penuh) return;
    const akar = document.documentElement;
    const semula = akar.style.overflow;
    akar.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPenuh(false);
    window.addEventListener("keydown", esc);
    return () => {
      akar.style.overflow = semula;
      window.removeEventListener("keydown", esc);
    };
  }, [penuh]);

  const pilih = useMemo(() => semuaPin?.find((p) => p.id === pilihId) ?? null, [semuaPin, pilihId]);
  const tampil = useMemo(
    () => (semuaPin ?? []).filter((p) => p.id === pilihId || pilihan.has(p.jenis)),
    [semuaPin, pilihan, pilihId],
  );

  const fitur = useMemo(() => tampil.map(keFitur), [tampil]);

  const ubahPilih = useCallback((id: string | null) => {
    setPilihId(id);
    if (id) setDaftarBuka(false);
    const u = new URL(window.location.href);
    if (id) u.searchParams.set("tempat", id);
    else u.searchParams.delete("tempat");
    window.history.replaceState(null, "", u);
  }, []);

  // Di ponsel kartu menutupi separuh bawah peta, jadi titiknya ditaruh di bagian atas yang masih terlihat.
  const keTitik = useCallback(
    (p: PinPeta, zoom: number) =>
      map?.easeTo({
        center: [p.lng, p.lat],
        zoom: Math.max(map.getZoom(), zoom),
        offset: layarSempit() ? [0, -0.2 * map.getContainer().clientHeight] : [0, 0],
        animate: !gerakTenang(),
      }),
    [map],
  );
  const dekati = useCallback((p: PinPeta) => keTitik(p, p.perkiraan ? ZOOM_PERKIRAAN : ZOOM_PASTI), [keTitik]);

  const pilihDiPeta = (id: string | null) => {
    ubahPilih(id);
    const p = semuaPin?.find((x) => x.id === id);
    if (!map || !p) return;
    const { x, y } = map.project([p.lng, p.lat]);
    const { clientWidth: w, clientHeight: h } = map.getContainer();
    if (layarSempit() ? y > 0.45 * h : x > w - LEBAR_KARTU) keTitik(p, 0);
  };

  // Di ponsel daftar jenis menutupi bagian bawah peta, jadi pulaunya digeser ke bagian yang masih terlihat.
  useEffect(() => {
    if (!map || !layarSempit()) return;
    map.easeTo({ padding: { top: 0, left: 0, right: 0, bottom: daftarBuka ? LEMBAR_DAFTAR * map.getContainer().clientHeight : 0 }, animate: !gerakTenang() });
  }, [map, daftarBuka]);

  // Tautan ?tempat=: bawa peta ke pin itu setelah data dan peta siap.
  const sudahBawa = useRef(false);
  useEffect(() => {
    if (!map || !pilih || sudahBawa.current) return;
    sudahBawa.current = true;
    dekati(pilih);
  }, [map, pilih, dekati]);

  const keSekitar = () => {
    if (!navigator.geolocation) {
      setPesan({ teks: "Peramban ini tidak dapat memberi lokasi. Cari tempatnya lewat kotak cari." });
      return;
    }
    setPesan({ teks: "Mencari lokasi" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const [[w, s], [e, n]] = MAP_BOUNDS;
        if (coords.longitude < w || coords.longitude > e || coords.latitude < s || coords.latitude > n) {
          setPesan({ teks: "Lokasimu berada di luar peta Batam." });
          return;
        }
        setSaya([coords.latitude, coords.longitude]);
        setPesan({ teks: "Titik lokasimu hanya ada di layar ini dan tidak dikirim ke mana pun." });
        map?.easeTo({ center: [coords.longitude, coords.latitude], zoom: Math.max(map.getZoom(), 15), animate: !gerakTenang() });
      },
      () => setPesan({ teks: "Lokasi tidak tersedia. Izinkan akses lokasi, lalu coba lagi." }),
      { timeout: 10_000, maximumAge: 0 },
    );
  };

  const sedikit = tampil.length <= SEDIKIT;
  const adaTitik = pilihan.size > 0;
  const adaLapisan = lapisan.radar || lapisan.gelombang || lapisan.kamera;
  const banyak = tampil.reduce((n, p) => n + 1 + p.lain.length, 0);

  const onMati = useCallback((slug: string, lastSeen: number | null) => {
    setMati((m) => new Map(m).set(slug, lastSeen));
  }, []);

  return (
    <div className="br-tempat" data-pin-tampil={semuaPin ? tampil.length : undefined} data-penuh={penuh || undefined}>
      <div className="br-tombol">
        {semuaPin && (
          <CariTempat
            pins={semuaPin}
            onPilih={(p) => {
              ubahPilih(p.id);
              dekati(p);
            }}
          />
        )}
        <button type="button" className="bch-btn br-sekitar" data-variant="ghost" aria-label="Di Sekitar Saya" onClick={keSekitar}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          <span className="br-sekitar-teks">Di Sekitar Saya</span>
        </button>
      </div>
      {pesan && (
        <p className="br-pesan" role="status">
          {pesan.teks}
        </p>
      )}

      <button type="button" className="br-daftar-buka" aria-expanded={daftarBuka} aria-controls={idDaftar} onClick={() => setDaftarBuka(!daftarBuka)}>
        Jenis Tempat
        <span>
          {semuaDipilih
            ? "Semua"
            : kelompokDipilih.length > 2
              ? `${kelompokDipilih.length} Dipilih`
              : kelompokDipilih.map((k) => KELOMPOK_PETA[k].nama).join(", ") || "Tidak Ada"}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div className="br-kerja">
        <DaftarJenis id={idDaftar} jumlah={jumlah} pilihan={pilihan} ubah={ubahPilihan} buka={daftarBuka} onTutup={() => setDaftarBuka(false)} />
        <div
          className="app-root br-peta"
          onPointerDown={(e) => e.pointerType === "mouse" && setAktif(true)}
          onPointerLeave={() => setAktif(false)}
        >
          <PetaKerja
            theme={theme === "dark" ? "dark" : "light"}
            opsi={{
              bounds: TAMPILAN_TEMPAT,
              maxBounds: MAP_BOUNDS,
              koperatif: !aktif && !penuh,
              pesanGulir: "Klik peta dulu, lalu gulir untuk memperbesar",
              selubung: true,
              tanpaAtribusi: true,
              zoomMaks: ZOOM_TEMPAT,
              dasar,
            }}
          >
            <KendaliPeta onMap={setMap} penuh={penuh} onPenuh={() => setPenuh(!penuh)} />
            {semuaPin && (
              <LapisanTempat
                fitur={fitur}
                pilihId={pilihId}
                onPilih={pilihDiPeta}
                zoomIkon={sedikit ? 0 : undefined}
                zoomNama={sedikit ? 11 : ZOOM_NAMA}
                latarGelap={theme === "dark" || dasar !== "peta"}
              />
            )}
            {lapisan.radar && <RadarLayer url={urlRadar} opacity={0.85} onBroken={tanpaAksi} />}
            {lapisan.gelombang && ofs.ofs?.baserun && validOfs && (ofs.ofs.source === "copernicus") === (sumberGelombang === "copernicus") && (
              <OfsField
                sumber={sumberGelombang}
                baserun={ofs.ofs.baserun}
                valid={validOfs}
                opacity={0.4}
                onTilesDown={ubinGelombangDown}
              />
            )}
            {lapisan.gelombang && <LandMask theme={theme === "dark" ? "dark" : "light"} onStatus={ofs.setMaskOk} />}
            {lapisan.kamera && (
              <CctvLayer onPick={setKamera} dead={mati} />
            )}
            {saya && (
              <PetaMarker posisi={saya} className="br-saya-penanda">
                <i className="br-saya" aria-label="Lokasimu" />
              </PetaMarker>
            )}
          </PetaKerja>
          <div className="br-dasar" role="group" aria-label="Pilihan peta">
            {PILIHAN_DASAR.map((d) => (
              <button key={d.id} type="button" aria-pressed={dasar === d.id} onClick={() => pilihDasar(d.id)}>
                {d.nama}
              </button>
            ))}
          </div>
          {dasar !== "peta" && (
            <a className="br-kredit-satelit" href={KREDIT_SATELIT.href} target="_blank" rel="noopener noreferrer">
              {KREDIT_SATELIT.teks}
            </a>
          )}
          {pilih && <KartuPin pin={pilih} onTutup={() => ubahPilih(null)} onDekat={pilih.perkiraan ? undefined : () => keTitik(pilih, 17.5)} />}
          {pinGagal && <p className="br-pesan-peta">Data tempat tidak dapat dimuat. Coba muat ulang dalam beberapa saat.</p>}
        </div>
      </div>

      <div className="br-bawah">
        <div className="br-lapisan" role="group" aria-label="Cuaca dan laut di peta">
          {LAPISAN.map((l) => (
            <button key={l.id} type="button" className="bch-pil" aria-label={l.label} aria-pressed={lapisan[l.id]} onClick={() => ubahLapisan(l.id)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {l.ikon}
              </svg>
              {l.nama}
            </button>
          ))}
        </div>
        <p className="br-keadaan" role="status">
          {[
            adaTitik && semuaPin && `${banyak.toLocaleString("id-ID")} tempat`,
            !adaTitik && !adaLapisan && "Belum ada jenis tempat yang dipilih",
            lapisan.radar && urlRadar && `Radar pukul ${citra?.time} WIB`,
            lapisan.radar && !urlRadar && (frames.data || frames.error) && "Radar belum tersedia",
            lapisan.gelombang && ofs.failed && "Gelombang belum tersedia",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {adaTitik && (
          <div className="br-legenda">
            <span>
              <IkonLingkaran glyph="seafood" warna={KELOMPOK_PETA.makan.warna} ukuran={18} /> Lokasi pasti
            </span>
            <span>
              <IkonLingkaran glyph="seafood" warna={KELOMPOK_PETA.makan.warna} ukuran={18} garis /> Lokasi perkiraan
            </span>
          </div>
        )}
        <p className="br-kredit">© OpenStreetMap · Protomaps</p>
      </div>

      {kamera && <CctvPlayer key={kamera.slug} cam={kamera} onClose={() => setKamera(null)} onDead={onMati} autoStart />}
    </div>
  );
}
