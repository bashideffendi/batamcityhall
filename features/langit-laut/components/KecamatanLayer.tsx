"use client";

import type { GeoJSONSource } from "maplibre-gl";
import { useEffect, useMemo, useState } from "react";
import { arsiranHujan, KOTA_UTAMA, levelRank, MERAH_HUJAN, type HujanKec } from "@/features/langit-laut/lib/kecamatan";
import { muatKecamatan, type KecFeature, type KecGeo } from "@/features/langit-laut/lib/muat-kecamatan";
import { pikselDunia } from "@/features/peta/urutan-lapisan";
import { PLACES, type ThemeMode } from "@/features/langit-laut/lib/radar";
import { labelHujan, type EchoLevel } from "@/features/langit-laut/lib/status";
import { tambahLayer, usePeta } from "@/features/peta/PetaKerja";
import PetaMarker from "@/features/peta/PetaMarker";

// Batas 52 kecamatan (PEDOMAN 5.2): garis putus-putus tipis, nama kapital. Kecamatan yang hujan ditandai dengan label
// bertulisan kelasnya, supaya makna tidak hanya lewat warna; wilayahnya menjadi merah bila setengahnya atau lebih kena.
// Geometri (±390 KB) dimuat terpisah.

// Angka zoom MapLibre (tile 512 px) = zoom Leaflet (tile 256 px) dikurangi 1.
/** arsiran & label kecamatan hujan: view "Kepri" di HP kecil jatuh ke zoom 6, jadi tetap tampil */
const RAIN_MIN_ZOOM = 6;
/** garis batas semua kecamatan: di zoom 6 ("Luas") cuma jadi coretan */
const LINES_MIN_ZOOM = 7;
/** Peta dasar cuaca tanpa label sendiri, jadi nama kecamatan sudah tampil di tampilan awal ponsel (zoom ±9,5). */
const LABELS_ALL_ZOOM = 9;
/** di zoom kecil label hujan cukup nama (kelasnya ada di panel) supaya tak saling tumpuk */
const FULL_PILL_ZOOM = 10;

const LINE: Record<ThemeMode, string> = { light: "#626C75", dark: "#A6AFB7" };

// Ukuran label di layar untuk cek tabrakan (padanan CSS .kec-pill / .kec-label).
let measureCtx: CanvasRenderingContext2D | null | undefined;
function textWidth(s: string, font: string): number {
  if (measureCtx === undefined) measureCtx = document.createElement("canvas").getContext("2d");
  if (!measureCtx) return s.length * 7;
  measureCtx.font = font;
  return measureCtx.measureText(s).width;
}
function labelSize(name: string, hujan: HujanKec | undefined, full: boolean, family: string): [number, number] {
  const width = textWidth(name.toUpperCase(), (hujan ? "800" : "700") + " 12px " + family) + name.length * 1.68;
  const detail = hujan && full ? textWidth(labelHujan(hujan), "600 12px " + family) : 0;
  return [Math.max(width, detail) + 4, hujan && full ? 33 : 18];
}
const LABEL_GAP = 4;

const FILL_ID = "ll-kec-fill";
const LINE_ID = "ll-kec-line";
const SOROT_ID = "ll-kec-sorot";

type Props = {
  /** kode kecamatan yang sedang hujan → kelasnya, dan apakah hanya sebagian */
  rainy: ReadonlyMap<string, HujanKec>;
  /** tandai kecamatan hujan (hanya saat peta menampilkan citra terbaru) */
  showRain: boolean;
  theme: ThemeMode;
  /** kode kecamatan yang dipilih pembaca: garisnya ditebalkan */
  sorot?: string | null;
};

export default function KecamatanLayer({ rainy, showRain, theme, sorot = null }: Props) {
  const map = usePeta();
  const [geo, setGeo] = useState<KecGeo | null>(null);
  const [zoom, setZoom] = useState(() => map.getZoom());

  useEffect(() => {
    const onZoom = () => setZoom(map.getZoom());
    map.on("zoomend", onZoom);
    return () => {
      map.off("zoomend", onZoom);
    };
  }, [map]);

  useEffect(() => {
    let alive = true;
    muatKecamatan()
      .then((g) => alive && setGeo(g))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // kunci stabil: Map baru tiap render induk tak boleh menyentuh layer
  // (urutan dari rainyMap = terderas & terluas dulu → dipakai sebagai prioritas label)
  const rainKey = showRain ? [...rainy.entries()].map(([k, v]) => `${k}:${v.level}:${v.sebagian ? 1 : 0}`).join("|") : "";
  const hujanKec = useMemo(
    () =>
      new Map<string, HujanKec>(
        rainKey
          ? rainKey.split("|").map((e) => {
              const [kode, level, sebagian] = e.split(":");
              return [kode, { level: level as EchoLevel, sebagian: sebagian === "1" }];
            })
          : [],
      ),
    [rainKey],
  );

  useEffect(() => {
    if (!geo) return;
    const SUMBER = "ll-kec";
    if (!map.getSource(SUMBER)) {
      map.addSource(SUMBER, {
        type: "geojson",
        data: geo as unknown as GeoJSON.FeatureCollection,
      });
    } else {
      (map.getSource(SUMBER) as GeoJSONSource).setData(geo as unknown as GeoJSON.FeatureCollection);
    }
    tambahLayer(map, {
      id: FILL_ID,
      type: "fill",
      source: SUMBER,
      minzoom: RAIN_MIN_ZOOM,
      filter: ["==", ["get", "code"], ""],
      paint: { "fill-color": MERAH_HUJAN, "fill-opacity": 0 },
    });
    tambahLayer(map, {
      id: LINE_ID,
      type: "line",
      source: SUMBER,
      minzoom: LINES_MIN_ZOOM,
      layout: { "line-join": "round" },
      paint: { "line-dasharray": [2, 3] },
    });
    tambahLayer(map, {
      id: SOROT_ID,
      type: "line",
      source: SUMBER,
      filter: ["==", ["get", "code"], ""],
      layout: { "line-join": "round" },
      paint: { "line-width": 3 },
    });
    return () => {
      if (map.getLayer(FILL_ID)) map.removeLayer(FILL_ID);
      if (map.getLayer(LINE_ID)) map.removeLayer(LINE_ID);
      if (map.getLayer(SOROT_ID)) map.removeLayer(SOROT_ID);
      if (map.getSource(SUMBER)) map.removeSource(SUMBER);
    };
  }, [map, geo]);

  useEffect(() => {
    if (!map.getLayer(LINE_ID)) return;
    map.setPaintProperty(LINE_ID, "line-color", LINE[theme]);
    map.setPaintProperty(LINE_ID, "line-width", 0.9);
  }, [map, theme, geo]);

  useEffect(() => {
    if (!map.getLayer(SOROT_ID)) return;
    map.setFilter(SOROT_ID, ["==", ["get", "code"], sorot ?? ""]);
    map.setPaintProperty(SOROT_ID, "line-color", theme === "dark" ? "#FFFFFF" : "#111111");
  }, [map, sorot, theme, geo]);

  useEffect(() => {
    if (!map.getLayer(FILL_ID)) return;
    const a = arsiranHujan(hujanKec, theme);
    map.setFilter(FILL_ID, a.saring as never);
    map.setPaintProperty(FILL_ID, "fill-color", a.warna);
    map.setPaintProperty(FILL_ID, "fill-opacity", a.kepekatan as never);
  }, [map, hujanKec, theme, geo]);

  const full = zoom >= FULL_PILL_ZOOM;
  // Tata letak label: yang terderas (lalu Kota Batam, lalu yang terluas hujannya) dapat tempat
  // lebih dulu; label yang menabrak label terpasang tidak digambar. Kecamatan hujan yang
  // labelnya tersisih tetap ditandai titik kelas, dan namanya ada di panel. Posisi
  // relatif di layar hanya bergantung zoom, jadi cukup dihitung ulang saat zoom berubah.
  const layout = useMemo(() => {
    const pills: KecFeature[] = [];
    const dots: KecFeature[] = [];
    if (!geo || zoom < RAIN_MIN_ZOOM) return { pills, dots };
    const order = [...hujanKec.keys()];
    const cands = geo.features
      .filter((f) => f.properties.label && (zoom >= LABELS_ALL_ZOOM || hujanKec.has(f.properties.code)))
      .map((f) => ({ f, hujan: hujanKec.get(f.properties.code) }))
      .sort(
        (a, b) =>
          levelRank(b.hujan?.level ?? null) - levelRank(a.hujan?.level ?? null) ||
          Number(b.f.properties.kab === KOTA_UTAMA) - Number(a.f.properties.kab === KOTA_UTAMA) ||
          (a.hujan ? order.indexOf(a.f.properties.code) - order.indexOf(b.f.properties.code) : 0) ||
          b.f.properties.areaKm2 - a.f.properties.areaKm2,
      );
    const family = getComputedStyle(map.getContainer()).fontFamily;
    // label kota (TempatLayer: titik + teks kanan, .place-label 10.5px/600) sudah terpasang
    // lebih dulu → ruangnya dipesan
    const boxes: [number, number, number, number][] = PLACES.map((pl) => {
      const p = pikselDunia(pl.lat, pl.lng, zoom);
      // Sama dengan .place-label di cuaca.css: 12,5 px, tebal 700.
      const w = textWidth(pl.name, `700 12.5px ${family}`);
      return [p.x - 4, p.y - 9, p.x + 14 + w, p.y + 9];
    });
    for (const { f, hujan } of cands) {
      const [lat, lng] = f.properties.label as [number, number];
      const p = pikselDunia(lat, lng, zoom);
      const [w, h] = labelSize(f.properties.name, hujan, full, family);
      const box: [number, number, number, number] = [
        p.x - w / 2 - LABEL_GAP,
        p.y - h / 2 - LABEL_GAP,
        p.x + w / 2 + LABEL_GAP,
        p.y + h / 2 + LABEL_GAP,
      ];
      const hits = (q: number[]) => boxes.some((b) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]);
      if (!hits(box)) {
        boxes.push(box);
        pills.push(f);
      } else if (hujan) {
        // titik kelas hanya kalau tak jatuh di atas label terpasang; ruangnya dipesan supaya label berikutnya tak menutupinya
        const dot: [number, number, number, number] = [p.x - 7, p.y - 7, p.x + 7, p.y + 7];
        if (!hits(dot)) {
          boxes.push(dot);
          dots.push(f);
        }
      }
    }
    return { pills, dots };
  }, [geo, zoom, hujanKec, full, map]);

  if (!geo || zoom < RAIN_MIN_ZOOM) return null;

  return (
    <>
      {layout.dots.map((f) => {
        const level = hujanKec.get(f.properties.code)?.level;
        return (
          <PetaMarker
            key={`dot-${f.properties.code}`}
            posisi={f.properties.label as [number, number]}
            className="kec-label-icon"
          >
            <i className="kec-dot kec-dot-solo" data-level={level} />
          </PetaMarker>
        );
      })}
      {layout.pills.map((f) => {
        const hujan = hujanKec.get(f.properties.code);
        return (
          <PetaMarker
            key={f.properties.code}
            posisi={f.properties.label as [number, number]}
            className="kec-label-icon"
          >
            {hujan ? (
              <span className="kec-pill" data-level={hujan.level}>
                <i className="kec-dot" data-level={hujan.level} />
                <b>{f.properties.name}</b>
                {full && <span>{labelHujan(hujan)}</span>}
              </span>
            ) : (
              <span className="kec-label">{f.properties.name}</span>
            )}
          </PetaMarker>
        );
      })}
    </>
  );
}

/** Penanda kota untuk orientasi di mode Hujan: titik + nama di kanan. */
export function TempatLayer() {
  return (
    <>
      {PLACES.map((p) => (
        <PetaMarker key={p.name} posisi={[p.lat, p.lng]} className="kec-label-icon">
          <i className="place-dot" />
          <span className="place-label">{p.name}</span>
        </PetaMarker>
      ))}
    </>
  );
}
