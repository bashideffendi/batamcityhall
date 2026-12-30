"use client";

import Link from "next/link";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import { useEffect, useMemo } from "react";
import { barisFeriSingapura, hitungFeri, ringkasHariIni } from "@/features/jalan/feri-terakhir";
import { useEntriFeri } from "@/features/jalan/useFeri";
import { useMedia, useNow } from "@/features/langit-laut/hooks/useBrowser";
import { BATAS_SATU_KOLOM } from "./peta-dasar";
import PetaHariIni, { type Hujan } from "./PetaHariIni";
import { useRadarKini } from "./useRadarKini";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import { IconWarn } from "@/features/langit-laut/components/icons";
import type {
  GempaResponse,
  PerairanEntry,
  PerairanResponse,
  PeringatanResponse,
} from "@/features/langit-laut/lib/api-types";
import { gempaRelevan, ringkasGempa, sebutTsunami } from "@/features/langit-laut/lib/gempa";
import { currentSlot, warnAt } from "@/features/langit-laut/lib/perairan";
import { statusUntukBatam } from "@/features/langit-laut/lib/peringatan-cuaca";
import { jamDari, kategoriUdara, type UdaraResponse } from "@/features/langit-laut/lib/udara";
import { arahLengkap, fmtM, joinNames, ktToKmh } from "@/features/langit-laut/lib/status";
import { setDiperbarui } from "@/lib/diperbarui";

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
  const satuKolom = useMedia(BATAS_SATU_KOLOM);
  const now = useNow(TICK_MS);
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

  const { jam, terputus, echo, hujan, gagal: radarGagal, peta } = useRadarKini(now);
  useEffect(() => setDiperbarui(jam), [jam]);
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
          {...peta}
          jamFeri={baris?.jam ?? null}
          sempit={ringkas}
        />
      )}

      <div className="br-angka">
        <dl>
          <div data-baris="hujan" data-keadaan={keadaan(radarGagal, !!echo, terputus && !!jam)}>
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
