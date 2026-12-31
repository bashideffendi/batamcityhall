"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Mode } from "@/features/langit-laut/lib/radar";
import KerangkaPeta from "./KerangkaPeta";
import "../langit-laut.css";
import "../cuaca.css";
import "../papan.css";

// Peta butuh `window`, jadi hanya digambar di peramban. HTML dari server berisi kerangkanya (KerangkaPeta), yang ikut
// tema karena html[data-theme] dipasang skrip di layout sebelum paint. `loading` tidak menerima props, jadi satu
// pemuat untuk tiap mode.
const PETA: Record<Mode, ComponentType<{ mode: Mode }>> = {
  hujan: dynamic(() => import("./RadarMap"), { ssr: false, loading: () => <KerangkaPeta mode="hujan" /> }),
  ombak: dynamic(() => import("./RadarMap"), { ssr: false, loading: () => <KerangkaPeta mode="ombak" /> }),
  cctv: dynamic(() => import("./RadarMap"), { ssr: false, loading: () => <KerangkaPeta mode="cctv" /> }),
};

export default function MapShell({ mode }: { mode: Mode }) {
  const Peta = PETA[mode];
  return <Peta mode={mode} />;
}
