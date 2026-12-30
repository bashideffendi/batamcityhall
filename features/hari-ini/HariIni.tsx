"use client";

import Link from "next/link";
import IkonKomik from "@/components/site/IkonKomik";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import { useEffect, useMemo } from "react";
import { barisFeriSingapura, hitungFeri, ringkasHariIni } from "@/features/jalan/feri-terakhir";
import { useEntriFeri } from "@/features/jalan/useFeri";
import { useMedia, useNow } from "@/features/langit-laut/hooks/useBrowser";
import { BATAS_SATU_KOLOM } from "./peta-dasar";
import PetaBeranda from "./PetaBeranda";
import { useRadarKini } from "./useRadarKini";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import { IconWarn } from "@/features/langit-laut/components/icons";
import type {
  GempaResponse,
  PerairanResponse,
  PeringatanResponse,
} from "@/features/langit-laut/lib/api-types";
import { gempaRelevan, ringkasGempa, sebutTsunami } from "@/features/langit-laut/lib/gempa";
import { currentSlot, warnAt } from "@/features/langit-laut/lib/perairan";
import { statusUntukBatam } from "@/features/langit-laut/lib/peringatan-cuaca";
import { jamDari, kategoriUdara, type UdaraResponse } from "@/features/langit-laut/lib/udara";
import { arahLengkap, fmtM, jumlahHujan, ktToKmh, tempatHujan } from "@/features/langit-laut/lib/status";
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

type Radar = ReturnType<typeof useRadarKini>;

/** Jawaban di atas peta beranda: hujan di mana, dengan keterangan bila radarnya belum ada atau sudah lama. */
function jawabanHujan({ jam, terputus, hujan, echo, peta }: Radar): { ikon: string; kalimat: string; ket: string } {
  const ket = jam ? `Radar pukul ${jam} WIB` : "";
  if (terputus || peta.radar === "gagal")
    return { ikon: "radar", kalimat: jam ? "Data radar belum diperbarui" : "Data radar belum tersedia", ket: jam ? `Radar terakhir pukul ${jam} WIB` : "" };
  if (peta.radar === "memuat") return { ikon: "radar", kalimat: "Memuat radar", ket };
  if (!echo || !peta.adaRingkasan) return { ikon: "radar", kalimat: "Ringkasan hujan belum tersedia", ket };
  if (!hujan) return { ikon: "radar", kalimat: "Belum ada hujan di Batam", ket };
  const kalimat =
    hujan.jumlah <= 3
      ? `Hujan ${hujan.level} di ${tempatHujan(hujan.kec)}`
      : `Hujan di ${jumlahHujan(hujan.kec)}, paling deras di ${hujan.deras}`;
  return { ikon: `hujan-${hujan.level}`, kalimat, ket };
}

type Angka = {
  baris: string;
  ikon: string;
  nama: string;
  href: string;
  nilai: string;
  ket: string;
  keadaan?: "basi" | "gagal" | "memuat";
};

const kapital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/**
 * Hari Ini di Batam, tepat di bawah menu beranda dan tanpa H1, karena H1 beranda adalah judul tulisan Jurnal utama.
 * Layar lebar (kolom kanan): kalimat hujan, peta radar yang mengisi sisa tinggi kolom, lalu empat kotak bergambar.
 * Satu kolom: empat angka saja, tanpa peta.
 */
export default function HariIni() {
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

  const radar = useRadarKini(now);
  const { jam, terputus, echo, hujan, peta } = radar;
  useEffect(() => setDiperbarui(jam), [jam]);
  const slot = currentSlot(perairan.data, now).entry;
  const { current } = warnAt(perairan.data?.warns, now);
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

  // Hanya disebut bila ada; kotak Gelombang sudah menyebut data yang gagal.
  const peringatanGelombang = current.text
    ? `${current.text} untuk perairan Batam${current.until ? ` sampai pukul ${jamWib(current.until)} WIB` : ""}.`
    : null;

  // Keadaan tiap angka: gagal (belum pernah termuat) dan basi (yang tampil adalah data terakhir) ditandai warna dan kata.
  const keadaan = (gagal: boolean, ada: boolean, basi = false) => (basi ? "basi" : ada ? undefined : gagal ? "gagal" : "memuat");
  // Kotak di layar lebar cukup satu kata; di ponsel, dan saat datanya lama, jamnya ikut ditulis.
  const pendek = (basi: boolean) => !satuKolom && !basi;
  const belum = (gagal: boolean) => (gagal ? "Belum ada" : "Memuat");
  const belumKet = (gagal: boolean) => (gagal ? "Data belum dapat dimuat" : "Memuat data");
  const jawaban = jawabanHujan(radar);
  const ombakBasi = perairan.error && !!slot;
  const udaraBasi = udara.error && !!udaraKini;
  const kelasOmbak = kapital((slot?.waveCat || "").trim());
  const kelasUdara = udaraKini ? kategoriUdara(udaraKini.aqi).label : "";
  const keadaanHujan = keadaan(radar.gagal, !!echo, terputus && !!jam);

  const angkaHujan: Angka = {
    baris: "hujan",
    ikon: jawaban.ikon,
    nama: "Hujan",
    href: "/cuaca/hujan",
    nilai: terputus ? "Belum ada" : hujan ? kapital(hujan.level) : echo ? "Tidak ada" : "Memuat",
    ket:
      terputus && jam
        ? `Radar terakhir pukul ${jam} WIB`
        : hujan
          ? hujan.jumlah <= 3
            ? kapital(tempatHujan(hujan.kec))
            : kapital(jumlahHujan(hujan.kec, 12))
          : jam
            ? `Radar pukul ${jam} WIB`
            : belumKet(radar.gagal),
    keadaan: keadaanHujan,
  };
  const angkaAngin: Angka = {
    baris: "angin",
    ikon: "angin",
    nama: "Angin",
    href: "/cuaca/gelombang",
    nilai: kecAngin !== null ? `${kecAngin} km/jam` : belum(perairan.error),
    ket: kecAngin === null ? belumKet(perairan.error) : arahAngin ? `Dari ${arahAngin}` : "Perairan Batam",
    keadaan: keadaan(perairan.error, kecAngin !== null, perairan.error && kecAngin !== null),
  };
  const angkaLain: Angka[] = [
    {
      baris: "gelombang",
      ikon: "gelombang",
      nama: "Gelombang",
      href: "/cuaca/gelombang",
      nilai: tinggi ? `${tinggi} m` : belum(perairan.error),
      ket: !slot ? belumKet(perairan.error) : pendek(ombakBasi) ? kelasOmbak : `${kelasOmbak}, sampai pukul ${jamWib(slot.validTo)} WIB`,
      keadaan: keadaan(perairan.error, !!slot, ombakBasi),
    },
    {
      baris: "udara",
      ikon: "udara",
      nama: "Kualitas Udara",
      href: "/cuaca/udara",
      nilai: udaraKini ? `AQI ${udaraKini.aqi}` : belum(udara.error),
      ket: !udaraKini ? belumKet(udara.error) : pendek(udaraBasi) ? kelasUdara : `${kelasUdara}, pukul ${jamDari(udaraKini.waktu)} WIB`,
      keadaan: keadaan(udara.error, !!udaraKini, udaraBasi),
    },
    {
      baris: "feri",
      ikon: "feri",
      nama: "Feri Terakhir",
      href: "/jalan/feri#terakhir",
      nilai: feri.gagal ? "Belum ada" : !hasilFeri ? "Memuat" : !baris ? "Belum ada" : (baris.jam ?? "Habis"),
      ket: feri.gagal
        ? "Jadwal belum dapat dimuat"
        : baris?.jam
          ? satuKolom
            ? `Ke Singapura, ${baris.terminal}`
            : "Ke Singapura"
          : baris?.besok
            ? satuKolom ? `Besok pukul ${baris.besok} WIB` : `Besok ${baris.besok}`
            : (ringkasFeri?.rincian ?? "Memuat data"),
      keadaan: keadaan(!!feri.gagal, !!hasilFeri),
    },
  ];
  const [gelombang, ...sisanya] = angkaLain;
  const angka = satuKolom ? [angkaHujan, gelombang, ...sisanya] : [gelombang, angkaAngin, ...sisanya];

  return (
    <section className="br-pertama br-ringkas" aria-labelledby="br-judul">
      <div className="br-hari">
        <h2 id="br-judul" className="mx-label">
          <span>Hari Ini di Batam</span>
          {!satuKolom ? <TautanSelengkapnya href="/cuaca" tentang="Cuaca dan Laut" /> : jam && <span className="bch-data">Pukul {jam} WIB</span>}
        </h2>
        {(paragrafLaut || paragrafFeri) && (
          <p className="br-pembuka sr-only">{[paragrafLaut, paragrafFeri].filter(Boolean).join(" ")}</p>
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
      {!satuKolom && (
        <div className="br-langit">
          <div className="br-jawab" data-baris="hujan" data-keadaan={keadaanHujan}>
            <IkonKomik nama={jawaban.ikon} ukuran={60} />
            <p>
              <Link href="/cuaca/hujan" prefetch={false}>
                {jawaban.kalimat}
              </Link>
              {jawaban.ket && <span>{jawaban.ket}</span>}
            </p>
          </div>
          <PetaBeranda hujan={peta.hujan} radar={peta.radar} citra={peta.citra} />
        </div>
      )}

      <div className="br-angka">
        <dl>
          {angka.map((a) => (
            <div key={a.baris} data-baris={a.baris} data-keadaan={a.keadaan}>
              <dt>
                {!satuKolom && <IkonKomik nama={a.ikon} ukuran={48} />}
                <Link href={a.href} prefetch={false}>
                  {a.nama}
                </Link>
              </dt>
              <dd className="nilai">{a.nilai}</dd>
              <dd className="ket">{a.ket}</dd>
            </div>
          ))}
          {relevan && rGempa && (
            <div data-baris="gempa">
              <dt>
                {!satuKolom && <IkonKomik nama="gempa" ukuran={48} />}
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
        {peringatanGelombang && <p className="br-catatan">{peringatanGelombang}</p>}
        {satuKolom && (
          <p className="m-0">
            <TautanSelengkapnya href="/cuaca" tentang="Cuaca dan Laut" />
          </p>
        )}
      </div>
    </section>
  );
}
