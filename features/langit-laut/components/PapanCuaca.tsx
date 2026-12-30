"use client";

import Link from "next/link";
import IkonKomik from "@/components/site/IkonKomik";
import PetaHariIni from "@/features/hari-ini/PetaHariIni";
import { useRadarKini } from "@/features/hari-ini/useRadarKini";
import { useNow } from "@/features/langit-laut/hooks/useBrowser";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import type {
  ConditionsResponse,
  ForecastResponse,
  GempaResponse,
  PerairanResponse,
  PeringatanResponse,
} from "@/features/langit-laut/lib/api-types";
import { teksLalu, teksMagnitudo } from "@/features/langit-laut/lib/gempa";
import { kondisiKini, slotKini } from "@/features/langit-laut/lib/ikon-cuaca";
import { currentSlot } from "@/features/langit-laut/lib/perairan";
import { statusUntukBatam } from "@/features/langit-laut/lib/peringatan-cuaca";
import { arahLengkap, fmtM, forecastStrip, kalimatHujan, ktToKmh, rainLevel, statusRadar, titleCase } from "@/features/langit-laut/lib/status";
import { kategoriUdara, type UdaraResponse } from "@/features/langit-laut/lib/udara";
import { IconWarn } from "./icons";
import StripPrakiraan from "./panel/StripPrakiraan";
import UbinAngka, { type Ubin } from "./panel/UbinAngka";

const TICK_MS = 30 * 1000;
const MENIT = 60 * 1000;
const BELUM = "Belum ada";

/** Papan Cuaca: keadaan sekarang, radar, peringatan, prakiraan, lalu angka yang masing-masing menuju halamannya. */
export default function PapanCuaca() {
  const now = useNow(TICK_MS);
  const radar = useRadarKini(now);
  const prakiraan = useResource<ForecastResponse>("/api/prakiraan", 15 * MENIT, true, false);
  const perairan = useResource<PerairanResponse>("/api/perairan", 10 * MENIT, true, false);
  const kondisi = useResource<ConditionsResponse>("/api/conditions", 5 * MENIT, true, false);
  const udara = useResource<UdaraResponse>("/api/kualitas-udara", 15 * MENIT, true, false);
  const gempa = useResource<GempaResponse>("/api/gempa", 5 * MENIT, true, false);
  const peringatan = useResource<PeringatanResponse>("/api/peringatan-cuaca", 2 * MENIT, true, false);

  const slot = slotKini(prakiraan.data?.slots, now);
  const kini = kondisiKini(radar.echo ? rainLevel(radar.echo) : undefined, slot, now);
  const status = statusUntukBatam(peringatan.data, peringatan.error, now);
  const laut = currentSlot(perairan.data, now).entry;
  const aqi = udara.data?.status === "ok" ? udara.data.sekarang?.aqi : undefined;
  const uv = kondisi.data?.uv;
  const terbaru = gempa.data?.gempa?.[0];
  const memuat = (gagal: boolean) => (gagal ? BELUM : "Memuat");
  const sinyal = statusRadar(radar.umur);

  const ubin: Ubin[] = [
    {
      ikon: "gelombang",
      label: "Gelombang",
      nilai: laut?.waveM != null ? `${fmtM(laut.waveM)} m` : memuat(perairan.error || !!perairan.data),
      ket: laut?.waveCat ? titleCase(laut.waveCat) : undefined,
      href: "/cuaca/gelombang",
    },
    {
      ikon: "angin",
      label: "Angin di Laut",
      nilai: laut?.windKt != null ? `${ktToKmh(laut.windKt)} km/jam` : memuat(perairan.error || !!perairan.data),
      ket: laut?.windFrom ? `Dari ${arahLengkap(laut.windFrom)}` : undefined,
      href: "/cuaca/gelombang",
    },
    {
      ikon: "udara",
      label: "Kualitas Udara",
      nilai: aqi !== undefined ? `AQI ${aqi}` : memuat(udara.error || !!udara.data),
      ket: aqi !== undefined ? kategoriUdara(aqi).label : undefined,
      href: "/cuaca/udara",
    },
    {
      ikon: "uv",
      label: "Indeks UV",
      nilai: uv ? String(uv.value) : memuat(kondisi.error || !!kondisi.data),
      ket: uv ? `${titleCase(uv.label)}, diukur di Singapura` : undefined,
    },
    {
      ikon: "lembap",
      label: "Kelembapan",
      nilai: slot?.hu != null ? `${slot.hu}%` : memuat(prakiraan.error || !!prakiraan.data),
      ket: slot?.hu != null ? "Prakiraan Batam Kota" : undefined,
    },
    {
      ikon: "gempa",
      label: "Gempa Terakhir",
      nilai: terbaru ? teksMagnitudo(terbaru.magnitudo) : memuat(gempa.error || !!gempa.data),
      ket: terbaru ? [teksLalu(terbaru.waktu, now), terbaru.jarakKm !== null ? `${terbaru.jarakKm.toLocaleString("id-ID")} km dari Batam` : ""].filter(Boolean).join(", ") : undefined,
      href: "/cuaca/gempa",
    },
  ];

  return (
    <div className="pc-halaman">
      {status.jenis === "aktif" && (
        <Link className="pc-pita" href="/cuaca/peringatan" prefetch={false}>
          <IconWarn />
          <span>Peringatan dini: {status.teks}</span>
        </Link>
      )}
      <div className="pc-atas">
        <section className="pc-utama" data-latar={kini?.latar ?? "netral"} data-saat-ini aria-label="Keadaan Sekarang">
          <IkonKomik nama={kini?.ikon ?? "berawan"} ukuran={240} className="pc-utama-ikon" />
          <div className="pc-utama-isi">
            <p className="pc-utama-label">{kini?.label ?? (radar.gagal || radar.terputus ? "Radar belum dapat dimuat" : "Memuat data")}</p>
            {slot?.t != null && (
              <p className="pc-utama-suhu">
                {slot.t}°<span>Prakiraan Batam Kota</span>
              </p>
            )}
            {radar.hujan && <p className="pc-utama-kalimat">{kalimatHujan(radar.echo)}</p>}
            {radar.jam && (
              <p className="pc-utama-waktu">
                <span className="pc-tanda" data-nada={sinyal === "Langsung" ? "ok" : sinyal === "Tertunda" ? "caution" : "danger"}>
                  Radar pukul {radar.jam} WIB, {sinyal.toLowerCase()}
                </span>
              </p>
            )}
          </div>
        </section>
        <PetaHariIni {...radar.peta} jamFeri={null} sempit />
      </div>
      <StripPrakiraan fc={prakiraan.data} tiles={forecastStrip(prakiraan.data, prakiraan.error, now, 8)} now={now} />
      <section aria-labelledby="pc-angka">
        <h2 id="pc-angka" className="bch-judul-seksi">
          Laut, Udara, dan Gempa
        </h2>
        <UbinAngka isi={ubin} />
      </section>
    </div>
  );
}
