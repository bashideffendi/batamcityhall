import { MAPPED_CAMS } from "@/features/langit-laut/lib/cctv";
import type { Mode } from "@/features/langit-laut/lib/radar";
import { cctvAnswer } from "@/features/langit-laut/lib/status";
import CamDirectory from "./panel/CamDirectory";
import { KecamatanMemuat } from "./panel/DetailSections";
import { KategoriGelombang } from "./panel/Legends";
import { KartuJawaban } from "./panel/Status";

const JUDUL_HALAMAN: Record<Mode, string> = {
  hujan: "Radar Hujan Batam",
  ombak: "Tinggi Gelombang Laut Batam",
  cctv: "CCTV Lalu Lintas Batam",
};
const ASAL: Partial<Record<Mode, string>> = { hujan: "Sumber: Meteorological Service Singapore", cctv: "Sumber: Matanya Batam" };

/** Kepala halaman: judul untuk pembaca layar dan mesin pencari, lalu kartu jawaban dan asal datanya. */
export const JudulPeta = ({ mode }: { mode: Mode }) => <h1 className="sr-only">{JUDUL_HALAMAN[mode]}</h1>;
export const AsalPeta = ({ mode }: { mode: Mode }) => (ASAL[mode] ? <p className="cu-asal">{ASAL[mode]}</p> : null);
export const KET_KAMERA = "Ketuk titik di peta atau pilih dari daftar";

const kosong = () => {};
const TANPA_KAMERA_MATI: ReadonlyMap<string, null> = new Map();

/**
 * Isi halaman sebelum petanya dimuat. Petanya hanya bisa digambar di peramban, jadi tanpa ini HTML dari server kosong
 * dan mesin pencari tidak melihat apa pun. Susunan dan teksnya sama dengan RadarMap supaya tidak ada yang bergeser.
 */
export default function KerangkaPeta({ mode }: { mode: Mode }) {
  return (
    <div className="app-root cu-halaman" data-mode={mode} data-kerangka aria-busy="true">
      <div className="cu-kerja">
        <div className="cu-jawab">
          <JudulPeta mode={mode} />
          {mode === "cctv" ? (
            <KartuJawaban ikon="cctv" latar="kamera" kalimat={cctvAnswer(MAPPED_CAMS.length, 0).headline} baris={KET_KAMERA} />
          ) : (
            <KartuJawaban
              ikon={mode === "hujan" ? "radar" : "gelombang"}
              latar={mode === "hujan" ? "netral" : "laut"}
              kalimat="Memuat data"
              baris=""
            />
          )}
          <AsalPeta mode={mode} />
        </div>
        <div className="cu-peta">
          <div className="cu-bidang">
            <div className="map-loading">Memuat peta</div>
          </div>
        </div>
        {/* Belum bisa dipakai sampai petanya siap, jadi jangan menerima ketukan. */}
        <div className="cu-panel" inert>
          {mode === "cctv" && (
            <CamDirectory dead={TANPA_KAMERA_MATI} status={{}} recent={[]} onPick={kosong} onSorot={kosong} onWilayah={kosong} />
          )}
          {mode === "hujan" && <KecamatanMemuat />}
        </div>
      </div>
      {mode === "ombak" && (
        <div className="cu-data">
          <KategoriGelombang kini={null} />
        </div>
      )}
    </div>
  );
}
