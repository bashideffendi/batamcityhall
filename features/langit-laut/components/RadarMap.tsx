"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ConditionsResponse, ForecastResponse, PeringatanResponse } from "@/features/langit-laut/lib/api-types";
import {
  CCTV_HOST,
  MAPPED_CAMS,
  kameraDekat,
  kameraTidakAktif,
  loadHls,
  type Cam,
  type JawabanStatusKamera,
  type StatusKamera,
} from "@/features/langit-laut/lib/cctv";
import { saveData } from "@/features/langit-laut/lib/client";
import { SUMBER_GELOMBANG, type SumberGelombang } from "@/features/langit-laut/lib/copernicus";
import { ikonHujan, latarCuaca } from "@/features/langit-laut/lib/ikon-cuaca";
import { readInitialState } from "@/features/langit-laut/lib/initial-state";
import { aktifPada, kalimatPeringatan } from "@/features/langit-laut/lib/peringatan-cuaca";
import { currentSlot } from "@/features/langit-laut/lib/perairan";
import { PREF, bmkgBaruGagal, catatBmkgGagal, readPref, readRainOpacity, writePref } from "@/features/langit-laut/lib/prefs";
import { VIEW_KEYS, defaultViewFor, type Mode, type ViewKey } from "@/features/langit-laut/lib/radar";
import {
  RADAR_OLD_MIN,
  cctvAnswer,
  forecastStrip,
  kecTable,
  labelHujan,
  ofsAnswer,
  ofsCaption,
  ofsView,
  radarView,
  rainAnswer,
  rainCaption,
  rainyMap,
  scopeOf,
  statusRadar,
} from "@/features/langit-laut/lib/status";
import { useInstallPrompt, useMedia, useNow, useOffline, useShare } from "@/features/langit-laut/hooks/useBrowser";
import { useMapFullscreen } from "@/features/langit-laut/hooks/useMapFullscreen";
import { useOfs } from "@/features/langit-laut/hooks/useOfs";
import { useRevisit } from "@/features/langit-laut/hooks/usePolling";
import { useRadar } from "@/features/langit-laut/hooks/useRadar";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import Berteduh from "@/features/direktori/Berteduh";
import CctvLayer from "./CctvLayer";
import CctvPlayer from "./CctvPlayer";
import { IconWarn } from "./icons";
import IosInstallHint from "./IosInstallHint";
import KecamatanLayer, { TempatLayer } from "./KecamatanLayer";
import LandMask from "./LandMask";
import MapController, { type Fokus, type Padding } from "./MapController";
import OfsField from "./OfsField";
import PetaKerja from "@/features/peta/PetaKerja";
import GarisAtas from "./GarisAtas";
import RadarLayer from "./RadarLayer";
import CamDirectory from "./panel/CamDirectory";
import KondisiSaatIni from "./panel/Conditions";
import { Cakupan, ChipLapisan, PilihanSumber, Transport } from "./panel/Controls";
import { HujanPerKecamatan, PerairanInfo } from "./panel/DetailSections";
import { KategoriGelombang, LegendaGelombang, LegendaHujan, LegendaKamera, RainOpacity } from "./panel/Legends";
import { KartuJawaban } from "./panel/Status";
import StripPrakiraan from "./panel/StripPrakiraan";
import ZoomPeta from "./ZoomPeta";
import "../papan.css";

// ---------------------------------------------------------------------------
// Orkestrator satu halaman peta cuaca (PEDOMAN 3.3, 4.6): jawaban, peta, lalu panel. Di layar lebar jawaban dan panel
// di kiri dan peta memenuhi sisa layar; di ponsel ketiganya berurutan ke bawah.
// Logika data ada di hook, aturan tampilan + salinan ada di lib/status.ts.
// ---------------------------------------------------------------------------

const TICK_MS = 30 * 1000; // label "X menit lalu" dihitung ulang
const CONDITIONS_MS = 2 * 60 * 1000;
const FORECAST_MS = 30 * 60 * 1000; // prakiraan 3-jaman; server menahan 15–30 menit
const PERINGATAN_MS = 2 * 60 * 1000; // server menahan 1 menit
/** Batas kepekatan warna gelombang. Dulu 0,4 (PEDOMAN 5.2), dinaikkan atas koreksi pemilik 7 Nov 2026: terlalu pudar. 0,8 terlalu pekat dan menutupi peta. */
const REDAM_GELOMBANG = 0.65;

const JUDUL: Record<Mode, string> = { hujan: "Radar Hujan", ombak: "Tinggi Gelombang", cctv: "CCTV Lalu Lintas" };

type Lapisan = { radar: boolean; gelombang: boolean; kamera: boolean; batas: boolean };
const LAPISAN_AWAL: Record<Mode, Lapisan> = {
  hujan: { radar: true, gelombang: false, kamera: false, batas: true },
  ombak: { radar: false, gelombang: true, kamera: false, batas: false },
  cctv: { radar: false, gelombang: false, kamera: true, batas: false },
};
/** Lapisan tambahan per halaman, urutannya PEDOMAN 3.3. */
const LAPIS: Record<keyof Lapisan, { label: string; ikon: string }> = {
  radar: { label: "Radar Hujan", ikon: "radar" },
  gelombang: { label: "Tinggi Gelombang", ikon: "gelombang" },
  kamera: { label: "Kamera Lalu Lintas", ikon: "cctv" },
  batas: { label: "Batas Kecamatan", ikon: "peta" },
};
const SAKELAR: Record<Mode, (keyof Lapisan)[]> = {
  hujan: ["batas", "gelombang", "kamera"],
  ombak: ["radar", "kamera", "batas"],
  cctv: ["radar", "gelombang"],
};

/** Param URL tampilan sekarang (?view=&cam=), hanya yang bukan bawaan. */
function applyStateParams(p: URLSearchParams, mode: Mode, view: ViewKey, cam: Cam | null) {
  p.delete("view");
  p.delete("cam");
  if (view !== defaultViewFor(mode)) p.set("view", view);
  if (cam) p.set("cam", cam.slug);
  return p;
}

export default function RadarMap({ mode }: { mode: Mode }) {
  // Komponen ini client-only (dynamic ssr:false) jadi aman baca window/localStorage di initializer.
  const { full, setFull, container, button } = useMapFullscreen();
  const [opacity, setOpacity] = useState(readRainOpacity);
  const onOpacity = (value: number) => {
    setOpacity(value);
    writePref(PREF.rainOpacity, String(value));
  };
  const [init] = useState(() => readInitialState(mode));
  const [view, setView] = useState<ViewKey>(init.view);
  const [playing, setPlaying] = useState(false);
  // Kecamatan yang dipilih pembaca (diingat), dan tujuan terbang peta: objek baru = terbang lagi.
  const [kec, setKec] = useState<string | null>(() => readPref(PREF.kecamatan));
  const [fokus, setFokus] = useState<Fokus | null>(null);
  const [sorotCam, setSorotCam] = useState<string | null>(null);
  const [lapisan, setLapisan] = useState<Lapisan>(() => LAPISAN_AWAL[mode]);
  // Sumber peta gelombang pilihan pembaca (bawaan BMKG). Bila ubin BMKG gagal dimuat, peta memakai
  // Copernicus sampai pembaca memilih BMKG lagi.
  const [sumber, setSumber] = useState<SumberGelombang>(() =>
    readPref(PREF.sumberGelombang) === "copernicus" ? "copernicus" : "bmkg",
  );
  const [bmkgMati, setBmkgMati] = useState(bmkgBaruGagal);
  const sumberAktif: SumberGelombang = sumber === "bmkg" && bmkgMati ? "copernicus" : sumber;
  const wide = useMedia("(min-width: 900px)");

  // Kamera yang diputar (null = tidak ada stream), kamera yang gagal diputar di sesi ini, 3 kamera
  // terakhir dibuka, dan kelompok yang daftarnya terbuka.
  const [activeCam, setActiveCam] = useState<Cam | null>(init.cam);
  const [camAutoStart, setCamAutoStart] = useState(!init.cam); // dari link: tombol putar dulu
  const [deadCams, setDeadCams] = useState<Map<string, number | null>>(() => new Map());
  // Status semua kamera dari server (app/api/cctv-status): kamera mati ditandai sebelum diketuk.
  const [statusCams, setStatusCams] = useState<Record<string, StatusKamera>>({});
  const [recentCams, setRecentCams] = useState<Cam[]>(init.recentCams);

  const tampilRadar = lapisan.radar;
  const tampilGelombang = lapisan.gelombang;
  const tampilKamera = lapisan.kamera;

  // ---- data ----
  const offline = useOffline();
  const tick = useNow(TICK_MS);
  const stopPlaying = useCallback(() => setPlaying(false), []);
  const radar = useRadar({ enabled: tampilRadar, playing: mode === "hujan" && playing });
  const ofs = useOfs({
    enabled: tampilGelombang,
    playing: mode === "ombak" && playing,
    onSweepEnd: stopPlaying,
    sumber: sumberAktif,
  });
  const conditions = useResource<ConditionsResponse>("/api/conditions", CONDITIONS_MS, mode === "hujan", false);
  const forecast = useResource<ForecastResponse>("/api/prakiraan", FORECAST_MS, mode === "hujan", true);
  const cuaca = useResource<PeringatanResponse>("/api/peringatan-cuaca", PERINGATAN_MS, mode === "hujan", false);

  const theme = useSiteTheme();
  const { canInstall, install } = useInstallPrompt();
  const { share, toast } = useShare();

  // App kembali terlihat atau sinyal kembali: muat ulang data yang tampil.
  useRevisit((reopen) => {
    if (tampilRadar) radar.load();
    if (mode === "hujan") {
      conditions.load();
      cuaca.load();
    }
    if (tampilGelombang) {
      if (reopen) ofs.reopen();
      else ofs.load(false);
      if (navigator.onLine !== false) ofs.loadPerairan();
    }
  });

  // Ruang yang tertutup kendali di atas peta. Di ponsel pemutar waktu ada di bawah peta, bukan di atasnya.
  const getPadding = useCallback((): Padding => {
    const lebar = window.matchMedia("(min-width: 900px)").matches;
    if (mode === "cctv") return { paddingTopLeft: [28, 28], paddingBottomRight: [lebar ? 72 : 28, 28] };
    if (lebar && !full) return { paddingTopLeft: [24, 76], paddingBottomRight: [72, 132] };
    return { paddingTopLeft: [12, 64], paddingBottomRight: [12, 16] };
  }, [mode, full]);

  useEffect(() => {
    writePref(PREF.view, view);
  }, [view]);

  // URL mencerminkan keadaan (bisa dibagikan); param lain dipertahankan.
  useEffect(() => {
    try {
      const q = applyStateParams(new URLSearchParams(window.location.search), mode, view, activeCam).toString();
      const next = `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`;
      if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState(null, "", next);
      }
    } catch {
      /* abaikan */
    }
  }, [mode, view, activeCam]);

  // Lapisan kamera tampil: preconnect ke host kamera (tanpa muatan) dan chunk hls.js. Nol byte video
  // sebelum pin diketuk.
  useEffect(() => {
    if (!tampilKamera) return;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = CCTV_HOST;
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
    if (!saveData()) loadHls().catch(() => {});
    return () => {
      link.remove();
    };
  }, [tampilKamera]);

  // Satu permintaan kecil ke server kita sendiri, bukan ke server kamera. Gagal = tanpa tanda, tidak apa-apa.
  const adaStatus = Object.keys(statusCams).length > 0;
  useEffect(() => {
    if (!tampilKamera || adaStatus) return;
    const ctrl = new AbortController();
    fetch("/api/cctv-status", { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<JawabanStatusKamera>) : null))
      .then((j) => {
        if (j?.kamera) setStatusCams(j.kamera);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [tampilKamera, adaStatus]);

  // Kamera tidak aktif: menurut pemeriksaan server, atau terbukti mati saat dibuka di sesi ini.
  const kameraMati = useMemo(() => {
    const m = new Map(deadCams);
    for (const [slug, s] of Object.entries(statusCams)) {
      if (kameraTidakAktif(s.verdict) && !m.has(slug)) m.set(slug, s.lastSeen);
    }
    return m;
  }, [deadCams, statusCams]);

  // ---- aksi ----
  const togglePlay = () => {
    if (!playing && mode === "ombak") ofs.rewindIfAtEnd();
    if (playing && mode === "hujan") radar.tahanPosisi();
    setPlaying((p) => !p);
  };
  const scrub = (v: number) => {
    setPlaying(false);
    if (mode === "ombak") ofs.scrub(v);
    else radar.scrub(v);
  };
  const toNow = () => {
    setPlaying(false);
    if (mode === "ombak") ofs.toNow();
    else radar.scrub(Math.max(0, radar.frames.length - 1));
  };
  const { setTilesDown: setOfsDown, gantiSumber } = ofs;
  const pilihSumber = (v: SumberGelombang) => {
    setPlaying(false);
    setSumber(v);
    writePref(PREF.sumberGelombang, v);
    if (v === "bmkg") {
      // memilih BMKG lagi = coba BMKG lagi
      setBmkgMati(false);
      catatBmkgGagal(false);
    }
    if (v !== sumberAktif) gantiSumber(v);
  };
  const ubinDown = useCallback(
    (down: boolean) => {
      setOfsDown(down);
      if (down && sumberAktif === "bmkg") {
        setBmkgMati(true);
        catatBmkgGagal(true);
        gantiSumber("copernicus");
      }
    },
    [setOfsDown, gantiSumber, sumberAktif],
  );
  const closeCam = useCallback(() => {
    setActiveCam(null);
    setCamAutoStart(true);
  }, []);
  const pickCam = useCallback((cam: Cam) => {
    setFull(false);
    setCamAutoStart(true);
    setActiveCam(cam);
    writePref(PREF.camHint, "1");
    setRecentCams((prev) => {
      const next = [cam, ...prev.filter((c) => c.slug !== cam.slug)].slice(0, 3);
      writePref(PREF.recentCams, JSON.stringify(next.map((c) => c.slug)));
      return next;
    });
  }, [setFull]);
  const onDead = useCallback((slug: string, lastSeen: number | null) => {
    setDeadCams((m) => {
      const n = new Map(m);
      n.set(slug, lastSeen);
      return n;
    });
  }, []);
  const pilihKec = (kode: string) => {
    setKec(kode);
    writePref(PREF.kecamatan, kode);
    setFokus({ code: kode });
  };
  const pilihView = (v: ViewKey) => {
    setView(v);
    setFokus(null); // peta kembali ke wilayah yang dipilih, juga bila wilayahnya tetap sama
  };
  const pilihWilayah = useCallback((cams: Cam[] | null) => setFokus(cams ? { cams } : null), []);

  // ---- turunan tampilan ----
  const now = Math.max(tick, radar.loadedAt);
  const rv = radarView({
    frames: radar.frames,
    idx: radar.idx,
    status: radar.status,
    offline,
    now,
    broken: radar.broken,
  });
  // "Batam" menjawab untuk Kota Batam; "Kepulauan Riau" dan "Luas" untuk semua kab/kota Kepri.
  const scope = scopeOf(view);
  const rain = rainAnswer({ echo: radar.echo, frames: radar.frames, rv, status: radar.status, offline, now, scope });
  const rainCap = rainCaption(rv, now);
  const tiles = forecastStrip(forecast.data, forecast.error, now, 8);
  const rainyKecs = rainyMap(radar.echo);
  // Terputus: citra lebih tua dari 30 menit tidak ditampilkan (PEDOMAN 3.3).
  const radarTerputus = rv.latestAge !== null && rv.latestAge > RADAR_OLD_MIN;
  const showKec = rv.isLatest && !rv.currentBroken && radar.status === "ok" && !radarTerputus;
  const ov = ofsView({
    ofs: ofs.ofs,
    idx: ofs.idx,
    failed: ofs.failed,
    tilesDown: ofs.tilesDown,
    maskOk: ofs.maskOk,
    offline,
    cadangan: sumber === "bmkg" && sumberAktif === "copernicus",
  });
  const ombak = ofsAnswer(ofs.perairan, ofs.perairanError, ov, offline, now);
  const ombakCap = ofsCaption(ov);
  const cctv = cctvAnswer(MAPPED_CAMS.length, kameraMati.size);
  // Peringatan dini: poligon selalu digambar; kalimat di panel mengikuti cakupan yang dipilih.
  const cuacaAktif = useMemo(() => aktifPada(cuaca.data?.peringatan, now), [cuaca.data, now]);
  const cuacaSorot = scope === "batam" ? cuacaAktif.find((p) => p.batam.length > 0) : cuacaAktif[0];
  const cuacaKalimat = cuacaSorot ? `Peringatan dini: ${kalimatPeringatan(cuacaSorot, now)}` : "";
  const statRadar = statusRadar(rv.latestAge);
  const nadaRadar = statRadar === "Langsung" ? "ok" : statRadar === "Tertunda" ? "caution" : "danger";
  const jamRadar = rv.current?.time ?? "";
  const barisKec = kec && mode === "hujan" ? kecTable(radar.echo, "kepri").flatMap((g) => g.rows).find((r) => r.code === kec) : undefined;
  const gelombangKini = currentSlot(ofs.perairan, now).entry?.waveM ?? null;
  const peringatanGelombang = mode === "ombak" ? ombak.warning : null;

  // Pembaca layar: hanya keadaan terbaru (bukan tiap frame animasi atau geseran).
  const liveText =
    mode === "hujan" ? [cuacaKalimat, rain.live].filter(Boolean).join(" ") : mode === "ombak" ? ombak.live : "";

  const onShare = () => {
    const q = applyStateParams(new URLSearchParams(), mode, view, activeCam).toString();
    const url = `${window.location.origin}${window.location.pathname}${q ? `?${q}` : ""}`;
    const text =
      mode === "hujan"
        ? rain.share
        : mode === "ombak"
          ? ombak.share
          : activeCam
            ? `CCTV ${activeCam.name}, Batam`
            : "Kamera lalu lintas Batam";
    share({ title: "Cuaca · Barelang.co", text, url });
  };

  const modalOpen = !!activeCam;
  const firstTime = radar.frames[0]?.time;

  const cakupan = mode !== "cctv" && <Cakupan keys={VIEW_KEYS[mode]} view={view} onChange={pilihView} />;
  const waktu =
    mode === "hujan" ? (
      <Transport
        playing={playing}
        ready={rv.ready}
        onTogglePlay={togglePlay}
        playLabel={firstTime ? `Putar radar sejak pukul ${firstTime} WIB` : "Putar radar"}
        label="Waktu citra radar"
        valueText={rv.sliderText}
        max={Math.max(0, radar.frames.length - 1)}
        value={radar.idx}
        onScrub={scrub}
        caption={rainCap}
        jam={jamRadar}
        ketJam={rv.isLatest ? "Terbaru" : "Riwayat"}
        onToNow={toNow}
      />
    ) : mode === "ombak" ? (
      <Transport
        playing={playing}
        ready={ov.ready}
        onTogglePlay={togglePlay}
        playLabel={ov.lastWib ? `Putar prakiraan sampai ${ov.lastWib.day} ${ov.lastWib.time}` : "Putar prakiraan"}
        label="Waktu prakiraan gelombang"
        valueText={ov.sliderText}
        max={Math.max(0, ov.count - 1)}
        value={ofs.idx}
        onScrub={scrub}
        caption={ombakCap}
        jam={ov.wib?.time ?? ""}
        ketJam={ov.phase === "now" ? "Sekarang" : "Prakiraan"}
        onToNow={toNow}
      />
    ) : null;

  const kartu =
    mode === "hujan" ? (
      <KartuJawaban
        ikon={radar.echo ? ikonHujan(rain.dot) : "radar"}
        latar={radar.echo ? latarCuaca(ikonHujan(rain.dot)) : "netral"}
        kalimat={rain.headline}
        baris={rain.context}
        nada={nadaRadar}
        onRetry={rain.retry && !offline ? radar.load : undefined}
      >
        {barisKec && (
          <button type="button" className="pc-kartu-kec" onClick={() => pilihKec(barisKec.code)}>
            {barisKec.name}: <b>{barisKec.level ? labelHujan({ level: barisKec.level, sebagian: barisKec.sebagian }) : "tidak hujan"}</b>
          </button>
        )}
      </KartuJawaban>
    ) : mode === "ombak" ? (
      <KartuJawaban
        ikon="gelombang"
        latar="laut"
        kalimat={ombak.headline}
        baris={ombak.context}
        onRetry={ombak.retry ? () => ofs.load(true) : undefined}
      />
    ) : (
      <KartuJawaban ikon="cctv" latar="kamera" kalimat={cctv.headline} baris="Ketuk titik di peta atau pilih dari daftar">
        {kameraMati.size > 0 && <p className="cu-masalah">{cctv.context}</p>}
      </KartuJawaban>
    );

  return (
    <div className="app-root cu-halaman" data-mode={mode}>
      <div className="cu-kerja" inert={modalOpen}>
        <div className="cu-jawab">
          <h1 className="sr-only">{JUDUL[mode]}</h1>
          {kartu}
          {mode === "hujan" && cuacaKalimat && (
            <p className="cu-peringatan" data-peringatan-cuaca>
              <Link href="/cuaca/peringatan" prefetch={false}>
                <IconWarn />
                <span>{cuacaKalimat}</span>
              </Link>
            </p>
          )}
          {peringatanGelombang && (
            <p className="cu-peringatan" data-peringatan-gelombang>
              <IconWarn />
              <span>{peringatanGelombang}</span>
            </p>
          )}
          {mode === "ombak" && ov.problem && <p className="cu-masalah">{ov.problem}</p>}
          <div className="sr-only" role="status" aria-live="polite">
            {liveText}
          </div>
        </div>

        <div
          ref={container}
          className="cu-peta"
          data-fullscreen={full || undefined}
          role={full ? "dialog" : undefined}
          aria-modal={full || undefined}
          aria-label={full ? JUDUL[mode] : undefined}
        >
          <div className="cu-bidang">
            <PetaKerja theme={theme} opsi={{ koperatif: !full, ikutiUbin: true, netral: mode !== "cctv" }}>
              {tampilRadar && (
                <RadarLayer
                  url={rv.current && !rv.currentBroken && !radarTerputus ? rv.current.url : null}
                  opacity={opacity}
                  onBroken={radar.markBroken}
                />
              )}
              {mode !== "cctv" && <GarisAtas theme={theme} />}
              {lapisan.batas && (
                <KecamatanLayer rainy={rainyKecs} showRain={showKec && tampilRadar} theme={theme} sorot={mode === "hujan" ? kec : null} />
              )}
              {mode === "hujan" && <TempatLayer />}
              {/* Daftar waktu harus milik sumber yang aktif: waktu Copernicus bukan run BMKG. */}
              {tampilGelombang && ofs.ofs?.baserun && ov.valid && (ofs.ofs.source === "copernicus") === (sumberAktif === "copernicus") && (
                <OfsField
                  sumber={sumberAktif}
                  baserun={ofs.ofs.baserun}
                  valid={ov.valid}
                  opacity={Math.min(ov.opacity, REDAM_GELOMBANG)}
                  onTilesDown={ubinDown}
                />
              )}
              {/* Mask daratan di atas field: warna gelombang hanya di laut. */}
              {tampilGelombang && <LandMask theme={theme} onStatus={ofs.setMaskOk} />}
              {tampilKamera && <CctvLayer onPick={pickCam} dead={kameraMati} sorot={sorotCam} />}
              <MapController view={view} mode={mode} getPadding={getPadding} fokus={fokus} />
              <ZoomPeta />
            </PetaKerja>
            <button ref={button} type="button" className="cu-fullscreen" aria-expanded={full} onClick={() => setFull(!full)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={full ? "M6 6l12 12M18 6L6 18" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
              </svg>
              <span>{full ? "Tutup" : "Layar Penuh"}</span>
            </button>
            {cakupan && <div className="cu-cakupan">{cakupan}</div>}
            {mode === "hujan" && <LegendaHujan />}
            {mode === "ombak" && <LegendaGelombang />}
            {mode === "cctv" && <LegendaKamera adaMati={kameraMati.size > 0} />}
          </div>
          {waktu && (
            <div className="cu-waktu">
              {waktu}
              {full && tampilRadar && <RainOpacity opacity={opacity} onOpacity={onOpacity} />}
            </div>
          )}
        </div>

        <section className="cu-panel" aria-label={`Panel ${JUDUL[mode]}`}>
          {mode === "cctv" && (
            <CamDirectory
              dead={kameraMati}
              status={statusCams}
              recent={recentCams}
              onPick={pickCam}
              onSorot={setSorotCam}
              onWilayah={pilihWilayah}
            />
          )}
          {mode === "hujan" && radar.frames.length > 0 && (
            <HujanPerKecamatan echo={radar.echo} scope={scope} pilih={kec} onPilih={pilihKec} />
          )}
          {mode === "ombak" && <PilihanSumber pilihan={SUMBER_GELOMBANG} aktif={sumberAktif} onChange={pilihSumber} />}
          <section aria-labelledby="cu-lapisan-judul">
            <h2 id="cu-lapisan-judul" className="cu-sub">
              Tampilkan Juga di Peta
            </h2>
            <div className="cu-lapisan-kisi">
              {SAKELAR[mode].map((k) => (
                <ChipLapisan
                  key={k}
                  label={LAPIS[k].label}
                  ikon={LAPIS[k].ikon}
                  nyala={lapisan[k]}
                  onUbah={(v) => setLapisan((l) => ({ ...l, [k]: v }))}
                />
              ))}
            </div>
          </section>
          {tampilRadar && !full && (
            <section aria-labelledby="cu-tebal-judul">
              <h2 id="cu-tebal-judul" className="cu-sub">
                Ketebalan Warna Radar
              </h2>
              <RainOpacity opacity={opacity} onOpacity={onOpacity} />
            </section>
          )}
          {mode === "hujan" && <Berteduh echo={radar.echo} segar={rv.fresh} />}
          {mode === "hujan" && (
            <p className="cu-catatan">
              Radarnya di Singapura, jadi pulau di selatan Batam terpantau kurang akurat. Pantulan yang lebih kecil dari 10 km² tidak ditampilkan karena hampir selalu bukan hujan.
            </p>
          )}
          <p className="cu-aksi">
            <button type="button" className="bch-btn" data-variant="ghost" onClick={onShare}>
              Bagikan
            </button>
            {canInstall && (
              <button type="button" className="bch-btn" data-variant="ghost" onClick={install}>
                Pasang Aplikasi
              </button>
            )}
          </p>
        </section>
      </div>

      {mode === "hujan" && (
        <div className="cu-data">
          <StripPrakiraan fc={forecast.data} tiles={tiles} now={now} />
          <KondisiSaatIni data={conditions.data} error={conditions.error} />
        </div>
      )}
      {mode === "ombak" && (
        <div className="cu-data">
          <PerairanInfo p={ofs.perairan} error={ofs.perairanError} now={now} />
          <KategoriGelombang kini={gelombangKini} />
        </div>
      )}

      {activeCam && (
        <CctvPlayer
          key={activeCam.slug}
          cam={activeCam}
          onClose={closeCam}
          onDead={onDead}
          autoStart={camAutoStart}
          mbPerMenit={statusCams[activeCam.slug]?.mbPerMenit ?? null}
          dekat={kameraDekat(activeCam, kameraMati)}
          onPilih={pickCam}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      <IosInstallHint />
    </div>
  );
}
