"use client";

import Image from "next/image";
import Link from "next/link";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import { useEffect, useMemo, useState } from "react";
import { barisFeriSingapura, hitungFeri, ringkasHariIni } from "@/features/jalan/feri-terakhir";
import { useEntriFeri } from "@/features/jalan/useFeri";
import { useMedia, useNow, useOffline } from "@/features/langit-laut/hooks/useBrowser";
import { BATAS_PONSEL, BATAS_SATU_KOLOM, GAMBAR_DESKTOP, GAMBAR_PONSEL, GARIS_DESKTOP, GARIS_PONSEL } from "./peta-dasar";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import { IconWarn } from "@/features/langit-laut/components/icons";
import type {
  EchoSummary,
  FramesResponse,
  GempaResponse,
  PerairanEntry,
  PerairanResponse,
  PeringatanResponse,
} from "@/features/langit-laut/lib/api-types";
import { gempaRelevan, ringkasGempa, sebutTsunami } from "@/features/langit-laut/lib/gempa";
import { rainyKec, type RainLevel } from "@/features/langit-laut/lib/kecamatan";
import { currentSlot, warnAt } from "@/features/langit-laut/lib/perairan";
import { statusUntukBatam } from "@/features/langit-laut/lib/peringatan-cuaca";
import { LEGEND, LEGEND_LABELS, RADAR_BOUNDS, radarCitra } from "@/features/langit-laut/lib/radar";
import { jamDari, kategoriUdara, type UdaraResponse } from "@/features/langit-laut/lib/udara";
import { arahLengkap, fmtM, joinNames, ktToKmh, radarView, RADAR_OLD_MIN } from "@/features/langit-laut/lib/status";
import { setDiperbarui } from "@/lib/diperbarui";

const NOL = new Set<string>();
const SEGAR_MS = 2 * 60 * 1000;
const OMBAK_MS = 10 * 60 * 1000;
const PERINGATAN_MS = 2 * 60 * 1000;
const GEMPA_MS = 5 * 60 * 1000;
const UDARA_MS = 15 * 60 * 1000;
const TICK_MS = 30 * 1000;
const ULANG_MS = 20 * 1000;

const jamWib = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" })
    .format(Date.parse(iso))
    .replace(":", ".");

/** Kalimat laut di judul utama (PEDOMAN 3.11). Data gelombang tidak ada: kalimatnya dihapus. */
function kalimatLaut(e: PerairanEntry | null): string {
  const k = e?.waveCat?.trim().toLowerCase();
  if (!k) return "";
  return k === "tenang" ? "Laut tenang." : `Gelombang ${k}.`;
}

type Hujan = { nama: string[]; level: RainLevel; jumlah: number; deras: string };
type RadarPeta = "memuat" | "tersedia" | "lama" | "gagal";
function hujanBatam(echo: EchoSummary | null): Hujan | null {
  const r = rainyKec(echo?.kec);
  if (!r.length) return null;
  return { nama: r.map((k) => k.name), level: r[0].level, jumlah: r.length, deras: r[0].name };
}

function judulUtama(a: { peringatan: string | null; terputus: boolean; hujan: Hujan | null; adaEcho: boolean; laut: string }): string {
  if (a.peringatan) return `Peringatan gelombang ${a.peringatan} di perairan Batam.`;
  if (a.terputus) return ["Data radar belum diperbarui.", a.laut].filter(Boolean).join(" ");
  if (!a.adaEcho) return a.laut || "Memuat data";
  if (!a.hujan) return ["Belum ada hujan di Batam.", a.laut].filter(Boolean).join(" ");
  const depan =
    a.hujan.jumlah <= 3
      ? `Hujan ${a.hujan.level} di ${joinNames(a.hujan.nama)}.`
      : `Hujan di ${a.hujan.jumlah} kecamatan, paling deras di ${a.hujan.deras}.`;
  return [depan, a.laut].filter(Boolean).join(" ");
}

const kapital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/**
 * Hari Ini di Batam: Peta Hari Ini dan baris angka. Versi lengkap memuat judul utama dan paragraf pembuka;
 * versi ringkas tampil tepat di bawah menu beranda (kolom kanan di layar lebar), tanpa H1 karena H1 beranda
 * adalah judul tulisan Jurnal utama.
 */
export default function HariIni({ ringkas = false }: { ringkas?: boolean }) {
  const offline = useOffline();
  const satuKolom = useMedia(BATAS_SATU_KOLOM);
  const now = useNow(TICK_MS);
  const frames = useResource<FramesResponse>("/api/frames", SEGAR_MS, true, false);
  const perairan = useResource<PerairanResponse>("/api/perairan", OMBAK_MS, true, false);
  const cuaca = useResource<PeringatanResponse>("/api/peringatan-cuaca", PERINGATAN_MS, true, false);
  const gempa = useResource<GempaResponse>("/api/gempa", GEMPA_MS, true, false);
  const udara = useResource<UdaraResponse>("/api/kualitas-udara", UDARA_MS, true, false);
  const udaraKini = udara.data?.status === "ok" ? udara.data.sekarang : null;
  const feri = useEntriFeri();
  const hasilFeri = useMemo(() => (feri.data ? hitungFeri(feri.data, new Date(now)) : null), [feri.data, now]);
  const baris = hasilFeri ? barisFeriSingapura(hasilFeri) : null;
  const ringkasFeri = hasilFeri ? ringkasHariIni(hasilFeri) : null;

  // Sumber gelombang sering gagal di permintaan pertama lalu pulih. Jadwal ulangnya 10 menit, terlalu lama untuk ditunggu.
  const { error: ombakGagal, data: ombak, load: muatOmbak } = perairan;
  useEffect(() => {
    if (!ombakGagal || ombak) return;
    const t = setInterval(() => void muatOmbak(), ULANG_MS);
    return () => clearInterval(t);
  }, [ombakGagal, ombak, muatOmbak]);

  const daftar = frames.data?.frames ?? [];
  const rv = radarView({
    frames: daftar,
    idx: Math.max(0, daftar.length - 1),
    status: frames.error && !daftar.length ? "error" : daftar.length ? "ok" : "loading",
    offline,
    now,
    broken: NOL,
  });
  const jam = rv.latest?.time ?? "";
  const terputus = (frames.error && !daftar.length) || (rv.latestAge !== null && rv.latestAge > RADAR_OLD_MIN);
  useEffect(() => setDiperbarui(jam), [jam]);

  const echo = terputus ? null : (frames.data?.echo ?? null);
  const hujan = hujanBatam(echo);
  let radarPeta: RadarPeta = "memuat";
  if (!offline && rv.latest && !terputus) radarPeta = "tersedia";
  else if (terputus && jam) radarPeta = "lama";
  else if (frames.error || frames.data || offline) radarPeta = "gagal";
  const slot = currentSlot(perairan.data, now).entry;
  const { current } = warnAt(perairan.data?.warns, now);
  const tingkatPeringatan = current.status === "ok" && current.text ? current.text.replace(/^Peringatan gelombang /, "") : null;

  const judul = judulUtama({ peringatan: tingkatPeringatan, terputus, hujan, adaEcho: !!echo, laut: kalimatLaut(slot) });
  const tinggi = slot?.waveM != null ? fmtM(slot.waveM) : null;
  const kecAngin = slot?.windKt != null ? ktToKmh(slot.windKt) : null;
  const arahAngin = slot?.windFrom ? arahLengkap(slot.windFrom) : "";
  const paragrafLaut =
    tinggi && kecAngin !== null
      ? `Gelombang ${tinggi} m di perairan Batam, angin ${kecAngin} km/jam${arahAngin ? ` dari ${arahAngin}` : ""}.`
      : "";
  const paragrafFeri = baris?.jam
    ? `Feri terakhir ke Singapura pukul ${baris.jam} WIB.`
    : ringkasFeri
      ? ringkasFeri.judul
      : "";

  const sCuaca = statusUntukBatam(cuaca.data, cuaca.error, now);
  const relevan = gempaRelevan(gempa.data?.gempa, now);
  const rGempa = relevan ? ringkasGempa(relevan, now) : null;

  const barisPeringatan =
    !perairan.data && !perairan.error
      ? null
      : current.status !== "ok"
        ? "Peringatan gelombang: status belum dapat dimuat."
        : current.text
          ? `${current.text} untuk perairan Batam${current.until ? ` sampai pukul ${jamWib(current.until)} WIB` : ""}.`
          : "Peringatan gelombang: tidak ada untuk perairan Batam.";

  // Keadaan tiap angka: gagal (belum pernah termuat) dan basi (yang tampil adalah data terakhir) ditandai warna dan kata.
  const keadaan = (gagal: boolean, ada: boolean, basi = false) => (basi ? "basi" : ada ? undefined : gagal ? "gagal" : "memuat");

  return (
    <section className={ringkas ? "br-pertama br-ringkas" : "br-pertama"} aria-labelledby="br-judul">
      <div className="br-hari">
        {ringkas ? (
          <h2 id="br-judul" className="mx-label">
            <span>Hari Ini di Batam</span>
            {jam && <span className="bch-data">Pukul {jam} WIB</span>}
          </h2>
        ) : (
          <>
            <p className="bch-kicker bch-penanda-biru m-0">Hari ini di Batam{jam && ` · Pukul ${jam} WIB`}</p>
            <h1 id="br-judul" className="br-judul">
              {judul}
            </h1>
          </>
        )}
        {(paragrafLaut || paragrafFeri) && (
          <p className={ringkas ? "br-pembuka sr-only" : "br-pembuka"}>{[paragrafLaut, paragrafFeri].filter(Boolean).join(" ")}</p>
        )}
        {sCuaca.jenis === "aktif" && (
          <p className="bch-note br-peringatan" data-tone="danger" data-baris="cuaca">
            <Link href="/cuaca/peringatan" prefetch={false}>
              Peringatan dini: {sCuaca.teks}
            </Link>
          </p>
        )}
        {sCuaca.jenis === "gagal" && (
          <p className="br-catatan" data-baris="cuaca">
            {sCuaca.teks}
          </p>
        )}
      </div>

      {/* Di beranda ponsel cukup empat angka: petanya ada di Radar Hujan (brief rancang ulang 28 Des 2026). */}
      {!(ringkas && satuKolom) && (
        <PetaHariIni
          hujan={hujan}
          radar={radarPeta}
          adaRingkasan={!!echo && (!!echo.kec || !echo.near)}
          citra={radarPeta === "tersedia" && rv.latest ? radarCitra(rv.latest.ts) : null}
          jam={jam}
          jamFeri={baris?.jam ?? null}
          sempit={ringkas}
        />
      )}

      <div className="br-angka">
        <dl>
          <div data-baris="hujan" data-keadaan={keadaan(frames.error, !!echo, terputus && !!jam)}>
            <dt>
              <Link href="/cuaca/hujan" prefetch={false}>
                Hujan
              </Link>
            </dt>
            <dd className="nilai">{terputus ? "Belum ada" : hujan ? kapital(hujan.level) : echo ? "Tidak ada" : "Memuat"}</dd>
            <dd className="ket">
              {terputus && jam
                ? `Radar terakhir pukul ${jam} WIB`
                : hujan
                  ? hujan.jumlah <= 3
                    ? joinNames(hujan.nama)
                    : `${hujan.jumlah} dari 12 kecamatan`
                  : jam
                    ? `Radar pukul ${jam} WIB`
                    : "Memuat data"}
            </dd>
          </div>
          <div data-baris="gelombang" data-keadaan={keadaan(perairan.error, !!slot, perairan.error && !!slot)}>
            <dt>
              <Link href="/cuaca/gelombang" prefetch={false}>
                Gelombang
              </Link>
            </dt>
            <dd className="nilai">{tinggi ? `${tinggi} m` : perairan.error ? "Belum ada" : "Memuat"}</dd>
            <dd className="ket">
              {slot
                ? `${kapital((slot.waveCat || "").trim())}, sampai pukul ${jamWib(slot.validTo)} WIB`
                : perairan.error
                  ? "Data belum dapat dimuat"
                  : "Memuat data"}
            </dd>
          </div>
          <div data-baris="angin" hidden={ringkas}>
            <dt>
              <Link href="/cuaca/gelombang" prefetch={false}>
                Angin
              </Link>
            </dt>
            <dd className="nilai">{kecAngin !== null ? `${kecAngin} km/jam` : perairan.error ? "Belum ada" : "Memuat"}</dd>
            <dd className="ket">{arahAngin ? `Dari ${arahAngin}` : "Perairan Batam"}</dd>
          </div>
          <div data-baris="udara" data-keadaan={keadaan(udara.error, !!udaraKini, udara.error && !!udaraKini)}>
            <dt>
              <Link href="/cuaca/udara" prefetch={false}>
                Kualitas Udara
              </Link>
            </dt>
            <dd className="nilai">{udaraKini ? `AQI ${udaraKini.aqi}` : udara.error ? "Belum ada" : "Memuat"}</dd>
            <dd className="ket">
              {udaraKini
                ? `${kategoriUdara(udaraKini.aqi).label}, pukul ${jamDari(udaraKini.waktu)} WIB`
                : udara.error
                  ? "Data belum dapat dimuat"
                  : "Memuat data"}
            </dd>
          </div>
          <div data-baris="feri" data-keadaan={keadaan(!!feri.gagal, !!hasilFeri)}>
            <dt>
              <Link href="/jalan/feri#terakhir" prefetch={false}>
                {ringkas ? "Feri Terakhir" : "Feri Terakhir ke Singapura"}
              </Link>
            </dt>
            <dd className="nilai">
              {feri.gagal ? "Belum ada" : !hasilFeri ? "Memuat" : !baris ? "Belum ada" : baris.jam ? baris.jam : "Habis"}
            </dd>
            <dd className="ket">
              {feri.gagal
                ? "Jadwal belum dapat dimuat"
                : baris?.jam
                  ? ringkas
                    ? `Ke Singapura, ${baris.terminal}`
                    : baris.terminal
                  : baris?.besok
                    ? `Besok ${ringkas ? "" : "mulai "}pukul ${baris.besok} WIB`
                    : ringkasFeri
                      ? ringkasFeri.rincian
                      : "Memuat data"}
            </dd>
          </div>
          {relevan && rGempa && (
            <div data-baris="gempa">
              <dt>
                <Link href="/cuaca/gempa" prefetch={false}>
                  {sebutTsunami(relevan.potensi) && <IconWarn className="bch-ikon-status" />}
                  Gempa
                </Link>
              </dt>
              <dd className="ket" style={{ gridColumn: "1 / -1" }}>
                {rGempa.judul} {rGempa.rincian}
              </dd>
            </div>
          )}
        </dl>
        {/* Versi ringkas hanya menyebut peringatan gelombang bila ada; baris Gelombang sudah menyebut data yang gagal. */}
        {barisPeringatan && !(ringkas && !current.text) && <p className="br-catatan">{barisPeringatan}</p>}
        <p className="m-0">
          <TautanSelengkapnya href="/cuaca" tentang="Cuaca dan Laut" />
        </p>
      </div>
    </section>
  );
}

// ---- Peta Hari Ini (PEDOMAN 5.1) ----
type Bingkai = { w: number; h: number; lon: [number, number]; lat: [number, number]; gambar: string; garis: string; skala: number };
const DESKTOP: Bingkai = { w: 760, h: 780, lon: [103.8, 104.26], lat: [0.7703, 1.2424], gambar: GAMBAR_DESKTOP, garis: GARIS_DESKTOP, skala: 9.77 };
const PONSEL: Bingkai = { w: 358, h: 400, lon: [103.84, 104.16], lat: [0.895, 1.2525], gambar: GAMBAR_PONSEL, garis: GARIS_PONSEL, skala: 14.04 };

const proyeksi = (b: Bingkai, lat: number, lon: number) => ({
  x: ((lon - b.lon[0]) / (b.lon[1] - b.lon[0])) * b.w,
  y: ((b.lat[1] - lat) / (b.lat[1] - b.lat[0])) * b.h,
});

// Letak label dibalik dari persen di contoh tampilan (bingkai desktop), supaya bisa dipakai di kedua bingkai.
const dariPersen = (x: number, y: number) => ({
  lon: DESKTOP.lon[0] + (x / 100) * (DESKTOP.lon[1] - DESKTOP.lon[0]),
  lat: DESKTOP.lat[1] - (y / 100) * (DESKTOP.lat[1] - DESKTOP.lat[0]),
});
const LABEL = [
  { nama: "Batam Centre", ...dariPersen(55.48, 23.62) },
  { nama: "Harbour Bay", ...dariPersen(42.85, 18.75) },
  { nama: "Sekupang", ...dariPersen(27.24, 23.51) },
  { nama: "Nongsapura", ...dariPersen(64.11, 11.44) },
  { nama: "Bandara Hang Nadim", lat: 1.12083, lon: 104.11861 },
];
const GEO = [
  { nama: "Pulau Batam", kelas: "geo", ...dariPersen(50, 35.46) },
  { nama: "Rempang", kelas: "geo", ...dariPersen(69.57, 71.47) },
  { nama: "Selat Singapura", kelas: "laut", ...dariPersen(43.48, 1.57) },
];
function PetaHariIni({ hujan, radar, adaRingkasan, citra, jam, jamFeri, sempit = false }: {
  hujan: Hujan | null;
  radar: RadarPeta;
  adaRingkasan: boolean;
  citra: string | null;
  jam: string;
  jamFeri: string | null;
  /** Di kolom kanan beranda peta selebar ponsel: label bandara terpotong di tepi, jadi disembunyikan seperti di ponsel. */
  sempit?: boolean;
}) {
  const ponsel = useMedia(BATAS_PONSEL);
  const b = ponsel ? PONSEL : DESKTOP;
  const [citraDimuat, setCitraDimuat] = useState<string | null>(null);
  const [citraGagal, setCitraGagal] = useState<string | null>(null);
  const [[selatan, barat], [utara, timur]] = RADAR_BOUNDS;
  const kiriAtas = proyeksi(b, utara, barat);
  const kananBawah = proyeksi(b, selatan, timur);
  const gagal = citra !== null && citra === citraGagal;
  const siap = !gagal && citra !== null && citra === citraDimuat;
  const persen = (v: number, total: number) => `${(v / total) * 100}%`;
  let ringkasRadar = "Memuat radar";
  if (gagal) ringkasRadar = "Citra radar belum dapat dimuat";
  else if (radar === "lama") ringkasRadar = `Data radar belum diperbarui sejak pukul ${jam} WIB`;
  else if (radar === "gagal") ringkasRadar = "Data radar belum tersedia";
  else if (siap) {
    if (!adaRingkasan) ringkasRadar = "Ringkasan hujan per kecamatan belum tersedia";
    else if (!hujan) ringkasRadar = "Belum ada hujan yang terpantau di Batam";
    else {
      const lokasi = hujan.jumlah <= 3 ? joinNames(hujan.nama) : `${hujan.jumlah} kecamatan`;
      ringkasRadar = `Hujan terpantau di ${lokasi}`;
    }
  }

  return (
    <figure className="br-peta-hari" data-peta-hari-ini data-hujan={hujan?.jumlah ?? 0}>
      <div className="br-kepala-peta">
        <b className="bch-kicker">Peta Hari Ini</b>
        {siap && <span>Radar · {jam} WIB</span>}
      </div>
      <div className="br-bingkai" style={{ aspectRatio: `${b.w} / ${b.h}` }}>
        <Image src={b.gambar} alt="" width={b.w} height={b.h} loading="eager" fetchPriority="high" unoptimized className="bch-grafis" />
        {citra && !gagal && (
          <Image
            key={citra}
            src={citra}
            alt=""
            width={480}
            height={480}
            unoptimized
            className="br-citra-radar"
            style={{
              left: persen(kiriAtas.x, b.w),
              top: persen(kiriAtas.y, b.h),
              width: persen(kananBawah.x - kiriAtas.x, b.w),
              height: persen(kananBawah.y - kiriAtas.y, b.h),
              opacity: siap ? 0.9 : 0,
            }}
            onLoad={() => setCitraDimuat(citra)}
            onError={() => setCitraGagal(citra)}
          />
        )}
        {siap && (
          <Image src={b.garis} alt="" width={b.w} height={b.h} unoptimized className="br-garis-peta" />
        )}
        {LABEL.filter((l) => !((ponsel || sempit) && l.nama.startsWith("Bandara"))).map((l) => {
          const p = proyeksi(b, l.lat, l.lon);
          if (p.x < 0 || p.x > b.w || p.y < 0 || p.y > b.h) return null;
          return (
            <span key={l.nama} className="br-lbl" style={{ left: persen(p.x, b.w), top: persen(p.y, b.h) }}>
              {l.nama}
            </span>
          );
        })}
        {GEO.map((g) => {
          const p = proyeksi(b, g.lat, g.lon);
          if (p.x < 0 || p.x > b.w || p.y < 0 || p.y > b.h) return null;
          return (
            <span key={g.nama} className={`br-${g.kelas}`} style={{ left: persen(p.x, b.w), top: persen(p.y, b.h) }}>
              {g.nama}
            </span>
          );
        })}
        {jamFeri && (
          <div className="br-catatan-peta" data-feri style={sempit ? { right: "3%", top: "3%" } : { left: ponsel ? "52%" : "57%", top: "3%" }}>
            <span>Feri ke Singapura</span>
            <br />
            terakhir pukul {jamFeri} WIB
          </div>
        )}
        <div className="br-skala" style={{ width: `${b.skala}%` }}>
          <i />
          <span>5 km</span>
        </div>
      </div>
      <figcaption className="br-legenda-peta">
        <span className="br-status-radar">{ringkasRadar}</span>
        {siap && (
          <div className="br-skala-radar" role="group" aria-label="Intensitas hujan">
            <div className="br-batang-radar" aria-hidden="true">
              {LEGEND.map((warna) => <i key={warna} style={{ backgroundColor: warna }} />)}
            </div>
            <div className="br-kelas-radar">{LEGEND_LABELS.map((kelas) => <span key={kelas}>{kelas}</span>)}</div>
          </div>
        )}
        <span className="br-kunci-peta">
          <i className="br-sampel-feri" aria-hidden="true" />
          Rute feri ke Singapura (skematis)
        </span>
        <Link href="/cuaca/hujan" prefetch={false}>Lihat Radar Hujan →</Link>
      </figcaption>
    </figure>
  );
}
