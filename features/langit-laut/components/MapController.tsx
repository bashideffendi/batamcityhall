"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Cam } from "@/features/langit-laut/lib/cctv";
import { reduceMotion } from "@/features/langit-laut/lib/client";
import { kotakKecamatan, muatKecamatan } from "@/features/langit-laut/lib/muat-kecamatan";
import { keLngLatBounds, kePaddingMapLibre, type Padding } from "@/features/peta/urutan-lapisan";
import {
  CCTV_MAX_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  OMBAK_MIN_ZOOM,
  VIEWS,
  type Mode,
  type ViewKey,
} from "@/features/langit-laut/lib/radar";
import { usePeta } from "@/features/peta/PetaKerja";

export type { Padding };
/** Tujuan terbang peta: satu kecamatan atau sekumpulan kamera. */
export type Fokus = { code: string } | { cams: Cam[] };

// Batas zoom per mode + fit peta ke bounding box view, dengan padding dinamis sesuai
// tinggi panel/topbar asli. Fit ulang saat rotasi layar — bukan tiap resize kecil.
export default function MapController({
  view,
  mode,
  getPadding,
  fokus,
}: {
  view: ViewKey;
  mode: Mode;
  getPadding: () => Padding;
  /** Objek baru = terbang lagi. null sesudah terisi = kembali ke wilayah yang dipilih. */
  fokus: Fokus | null;
}) {
  const map = usePeta();
  const mounted = useRef(false);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  });

  const fit = useCallback(
    (v: ViewKey, animate: boolean, duration = 800) => {
      map.resize();
      const b = keLngLatBounds(VIEWS[v].bounds);
      const padding = kePaddingMapLibre(getPadding());
      if (!animate || reduceMotion()) map.fitBounds(b, { padding, animate: false });
      else map.fitBounds(b, { padding, duration });
    },
    [map, getPadding],
  );

  // SATU effect untuk [mode, view]: batas zoom diperbarui, lalu fit.
  //  - OMBAK: zoom-out lebih jauh (tak ada radar yang pecah) biar laut jauh kelihatan;
  //  - CCTV: zoom-in lebih dalam biar pin berdempet bisa dipisah & diklik;
  //  - ganti mode TANPA ganti view tetap reframe (tinggi panel beda per mode).
  useEffect(() => {
    map.setMinZoom(mode === "ombak" ? OMBAK_MIN_ZOOM : MIN_ZOOM);
    map.setMaxZoom(mode === "cctv" ? CCTV_MAX_ZOOM : MAX_ZOOM);
    if (!mounted.current) {
      mounted.current = true;
      map.resize();
      fit(view, false);
      return;
    }
    fit(view, true);
  }, [mode, view, map, fit]);

  const pernahFokus = useRef(false);
  useEffect(() => {
    if (!fokus) {
      if (pernahFokus.current) fit(viewRef.current, true);
      pernahFokus.current = false;
      return;
    }
    pernahFokus.current = true;
    const terbang = (kotak: [[number, number], [number, number]]) =>
      map.fitBounds(kotak, {
        padding: kePaddingMapLibre(getPadding()),
        maxZoom: 15,
        ...(reduceMotion() ? { animate: false } : { duration: 700 }),
      });
    if ("cams" in fokus) {
      const x = fokus.cams.map((c) => c.lng as number);
      const y = fokus.cams.map((c) => c.lat as number);
      if (x.length) terbang([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]]);
      return;
    }
    let hidup = true;
    muatKecamatan()
      .then((g) => {
        const f = g.features.find((k) => k.properties.code === fokus.code);
        if (hidup && f) terbang(kotakKecamatan(f));
      })
      .catch(() => {});
    return () => {
      hidup = false;
    };
  }, [fokus, map, getPadding, fit]);

  // resize: fit ulang HANYA kalau lebar berubah banyak (rotasi/split-screen) — toolbar browser
  // muncul/hilang atau keluar fullscreen video CCTV jangan sampai membuang pan/zoom pengguna.
  useEffect(() => {
    let lastW = window.innerWidth;
    let t: number | null = null;
    const onResize = () => {
      if (t !== null) window.clearTimeout(t);
      t = window.setTimeout(() => {
        const w = window.innerWidth;
        if (Math.abs(w - lastW) > 80) {
          lastW = w;
          fit(viewRef.current, false);
        }
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (t !== null) window.clearTimeout(t);
    };
  }, [fit]);

  return null;
}
