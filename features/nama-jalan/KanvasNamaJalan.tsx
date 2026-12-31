"use client";

import { Map as MapLibre, type ErrorEvent, type MapLayerMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteTheme } from "@/components/site/useSiteTheme";
import data from "@/data/tokoh/jalan.json";
import { pasangGlobalPeta, webglAda } from "@/features/peta/global";
import ItikBerbaris from "@/features/peta/ItikBerbaris";
import { baseStyle, MAP_BOUNDS, SOURCE_ID } from "@/features/peta/style";
import { readTheme } from "@/lib/theme";
import { gayaNamaJalan, type GarisJalan, kotakJalan, LAYER_KLIK } from "./peta-lapisan";

const JALAN: GarisJalan[] = data.jalan;
/** Hampir semua jalan ada di Pulau Batam. Jalan Batin Limat di Rempang terlihat setelah dipilih. */
const TAMPILAN: [[number, number], [number, number]] = [
  [103.9, 0.982],
  [104.145, 1.199],
];

type Status = "memuat" | "siap" | "gagal";

const gerakTenang = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ruang untuk kartu: di kiri pada layar lebar, di bawah pada ponsel. */
function jarakTepi(m: MapLibre) {
  const el = m.getContainer();
  const { clientWidth: l, clientHeight: t } = el;
  const kartu = el.closest(".nj-peta")?.querySelector<HTMLElement>(".nj-kartu-jalan")?.offsetHeight ?? t / 2;
  return l <= 640
    ? { top: 32, right: 32, left: 64, bottom: Math.min(kartu + 24, Math.round(t * 0.7)) }
    : { top: 56, right: 88, left: Math.min(400, Math.round(l * 0.45)), bottom: 56 };
}

type Props = { nama: { id: string; nama: string }[]; pilih: string | null; onPilih: (id: string) => void };

export default function KanvasNamaJalan({ nama, pilih, onPilih }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibre | null>(null);
  const [status, setStatus] = useState<Status>(() => (webglAda() ? "memuat" : "gagal"));
  const theme = useSiteTheme();
  const namaPerId = useMemo(() => new Map(nama.map((n) => [n.id, n.nama])), [nama]);

  useEffect(() => {
    const el = wadah.current;
    if (!el || !webglAda()) return;
    pasangGlobalPeta();
    const m = new MapLibre({
      container: el,
      style: baseStyle(readTheme(), window.location.origin),
      bounds: TAMPILAN,
      fitBoundsOptions: { padding: el.clientWidth <= 640 ? 8 : 20 },
      maxBounds: MAP_BOUNDS,
      minZoom: 7,
      maxZoom: 17,
      maxPitch: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: false,
      cooperativeGestures: true,
      fadeDuration: gerakTenang() ? 0 : 300,
      attributionControl: { compact: false },
      locale: {
        "Map.Title": "Peta jalan bernama tokoh. Semua jalan juga ada di daftar di bawah peta.",
        "AttributionControl.ToggleAttribution": "Buka atau tutup atribusi",
        "CooperativeGesturesHandler.WindowsHelpText": "Tekan Ctrl sambil menggulir untuk memperbesar peta",
        "CooperativeGesturesHandler.MacHelpText": "Tekan ⌘ sambil menggulir untuk memperbesar peta",
        "CooperativeGesturesHandler.MobileHelpText": "Geser dengan dua jari untuk menggerakkan peta",
      },
    });
    m.touchZoomRotate.disableRotation();
    m.keyboard.disableRotation();
    let selesai = false;
    m.on("error", (e: ErrorEvent & { sourceId?: string }) => {
      if (selesai || e.sourceId !== SOURCE_ID) return;
      selesai = true;
      setStatus("gagal");
    });
    m.once("load", () => {
      setMap(m);
      if (selesai) return;
      selesai = true;
      setStatus("siap");
    });
    return () => m.remove();
  }, []);

  useEffect(() => {
    map?.setStyle(
      gayaNamaJalan(baseStyle(theme, window.location.origin), { theme, jalan: JALAN, nama: namaPerId, pilih }),
    );
  }, [map, theme, namaPerId, pilih]);

  const pernahPilih = useRef(false);
  useEffect(() => {
    if (!map) return;
    const j = JALAN.find((x) => x.id === pilih);
    if (!j && !pernahPilih.current) return;
    pernahPilih.current = true;
    const opsi = { duration: gerakTenang() ? 0 : 700 };
    if (j) map.fitBounds(kotakJalan(j), { ...opsi, padding: jarakTepi(map), maxZoom: 14.5 });
    else map.fitBounds(TAMPILAN, { ...opsi, padding: map.getContainer().clientWidth <= 640 ? 8 : 20 });
  }, [map, pilih]);

  useEffect(() => {
    if (!map) return;
    const klik = (e: MapLayerMouseEvent) => {
      const id = e.features?.[0]?.properties?.id;
      if (typeof id === "string") onPilih(id);
    };
    const kursor = (gaya: string) => () => {
      map.getCanvas().style.cursor = gaya;
    };
    const masuk = kursor("pointer");
    const keluar = kursor("");
    map.on("click", LAYER_KLIK, klik);
    map.on("mouseenter", LAYER_KLIK, masuk);
    map.on("mouseleave", LAYER_KLIK, keluar);
    return () => {
      map.off("click", LAYER_KLIK, klik);
      map.off("mouseenter", LAYER_KLIK, masuk);
      map.off("mouseleave", LAYER_KLIK, keluar);
    };
  }, [map, onPilih]);

  const zoom = (arah: 1 | -1) => map?.easeTo({ zoom: map.getZoom() + arah, duration: gerakTenang() ? 0 : 300 });

  return (
    <div className="nj-kanvas" data-peta="nama-jalan" data-status={status} data-tema={theme} data-garis={JALAN.length}>
      <div ref={wadah} className="peta-kanvas" />
      {status === "gagal" && <p className="peta-gagal">Peta gagal dimuat. Semua jalan tetap ada di daftar.</p>}
      {status === "memuat" && <ItikBerbaris />}
      {status === "siap" && (
        <div className="peta-zoom">
          <button type="button" className="peta-zoom-btn" aria-label="Perbesar peta" onClick={() => zoom(1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button type="button" className="peta-zoom-btn" aria-label="Perkecil peta" onClick={() => zoom(-1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
