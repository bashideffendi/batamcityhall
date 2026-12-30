"use client";

import { useOffline } from "@/features/langit-laut/hooks/useBrowser";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import type { FramesResponse } from "@/features/langit-laut/lib/api-types";
import { radarCitra } from "@/features/langit-laut/lib/radar";
import { radarView, RADAR_OLD_MIN } from "@/features/langit-laut/lib/status";
import { hujanBatam, type RadarPeta } from "./PetaHariIni";

const NOL = new Set<string>();
const SEGAR_MS = 2 * 60 * 1000;

/** Citra radar terbaru dan ringkasan hujannya. Citra yang terlalu lama tidak dipakai sebagai keadaan sekarang. */
export function useRadarKini(now: number) {
  const offline = useOffline();
  const frames = useResource<FramesResponse>("/api/frames", SEGAR_MS, true, false);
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
  const echo = terputus ? null : (frames.data?.echo ?? null);
  const hujan = hujanBatam(echo);
  let peta: RadarPeta = "memuat";
  if (!offline && rv.latest && !terputus) peta = "tersedia";
  else if (terputus && jam) peta = "lama";
  else if (frames.error || frames.data || offline) peta = "gagal";
  return {
    jam,
    terputus,
    echo,
    hujan,
    gagal: frames.error,
    umur: rv.latestAge,
    peta: {
      hujan,
      radar: peta,
      adaRingkasan: !!echo && (!!echo.kec || !echo.near),
      citra: peta === "tersedia" && rv.latest ? radarCitra(rv.latest.ts) : null,
      jam,
    },
  };
}
