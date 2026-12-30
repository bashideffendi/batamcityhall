"use client";

import Link from "next/link";
import { useMemo } from "react";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";
import { useNow } from "@/features/langit-laut/hooks/useBrowser";
import {
  catatanJadwalLama,
  dariTerminal,
  hitungFeri,
  jamTitik,
  kapital,
  kelompokRute,
  keSingapura,
  singkatanZona,
  teksInterval,
  teksStatus,
  type HasilFeri,
  type KelompokRute,
} from "./feri-terakhir";
import GarisFeri from "./GarisFeri";
import { useEntriFeri } from "./useFeri";

const TICK_MS = 30 * 1000;
const CATATAN =
  "Jadwal dapat berubah. Tanyakan kepada operator sebelum berangkat. Jam memakai waktu setempat pelabuhan asal. Garis dihitung dari jadwal, bukan posisi kapal.";
const TANPA_JAM = new Set(["belum_tersedia"]);

/** "23:30 kemarin" menjadi "23.30 WIB kemarin". */
const teksJamWib = (jamWib: string) =>
  `${jamTitik(jamWib.replace(" kemarin", ""))} WIB${jamWib.endsWith("kemarin") ? " kemarin" : ""}`;

/** Satu baris keterangan di bawah jam. Jadwal lama dan jadwal yang diragukan memakai kalimat yang sama (pedoman 3.6). */
function metaBaris(h: HasilFeri): string {
  if (TANPA_JAM.has(h.status)) return "";
  const zona = h.zona ? ` ${singkatanZona(h.zona)}` : "";
  const bagian: string[] = [];
  // Pesan "tanyakan kepada operator" sudah ada di bawah tabel, cukup sekali.
  if (h.dataLama || h.perluCek) bagian.push(catatanJadwalLama(h.tanggalData).replace(/\s*Tanyakan kepada operator\.?/, ""));
  if (h.perkiraan && h.operasi) {
    bagian.push(
      h.operasi.interval
        ? `Kapal berangkat ${teksInterval(h.operasi.interval)} sampai jam tutup operasi.`
        : "Ini jam tutup operasi.",
    );
  }
  // Jam dari satu contoh hari tidak boleh terbaca sebagai jadwal tetap.
  if (h.contoh && h.hariTeks && !h.perkiraan) bagian.push(`${kapital(h.hariTeks)}.`);
  if (h.berikutnya) bagian.push(`Berikutnya pukul ${jamTitik(h.berikutnya)}${zona}.`);
  if (h.catatanTrip) bagian.push(`${kapital(h.catatanTrip)}.`);
  return bagian.join(" ");
}

function Baris({ h, k }: { h: HasilFeri; k: KelompokRute }) {
  const adaJam = h.jam !== null;
  // Satu label per baris: gangguan mengalahkan status jam.
  const label = h.terganggu ? "Terganggu" : adaJam ? teksStatus(h) : null;
  const meta = metaBaris(h);
  return (
    <tr className="jl-feri-baris" data-status={h.status} data-rute={h.ruteId}>
      <td data-label="Rute">
        {k.asal}—{k.tujuan}
      </td>
      <td data-label="Operator">{h.operator ?? ""}</td>
      <td data-label="Terakhir Hari Ini" className="jl-feri-sel">
        {adaJam ? (
          <span className="jl-feri-jam">
            {h.perkiraan ? "sekitar " : ""}
            {jamTitik(h.jam as string)} {h.zona && singkatanZona(h.zona)}
            {h.jamWib && <span className="jl-feri-wib">{teksJamWib(h.jamWib)}</span>}
          </span>
        ) : (
          h.status === "zona_belum_jelas" ? (
          <Link href={`/jalan/feri#${h.ruteId}`} prefetch={false} className="jl-feri-teks">
            {teksStatus(h)}
          </Link>
        ) : (
          <span className="jl-feri-teks">{teksStatus(h)}</span>
        )
        )}
        {label && (
          <span className="bch-status" data-tone={h.terganggu ? "danger" : h.status === "masih_ada" ? "ok" : undefined}>
            {label}
          </span>
        )}
        {meta && <span className="jl-feri-meta">{meta}</span>}
      </td>
    </tr>
  );
}

/** Tabel: Rute · Operator · Terakhir hari ini (PEDOMAN 3.6). */
function TabelFeri({ kelompok }: { kelompok: KelompokRute[] }) {
  return (
    <div className="bch-table-wrap">
      <table className="bch-table bch-tabel-tumpuk jl-feri-tabel">
        <thead>
          <tr>
            <th scope="col">Rute</th>
            <th scope="col">Operator</th>
            <th scope="col">Terakhir Hari Ini</th>
          </tr>
        </thead>
        <tbody>
          {kelompok.flatMap((k) =>
            // Yang masih bisa dikejar tampil lebih dulu.
            [...k.baris].sort((a, b) => Number(a.status === "sudah_lewat") - Number(b.status === "sudah_lewat")).map((h, i) => <Baris key={`${k.ruteId}-${k.asal}-${k.tujuan}-${h.operator}-${i}`} h={h} k={k} />),
          )}
        </tbody>
      </table>
    </div>
  );
}

function BelumTersedia({ baris }: { baris: HasilFeri[] }) {
  if (!baris.length) return null;
  return (
    <details className="jl-feri-kosong">
      <summary>Rute Tanpa Jadwal ({baris.length})</summary>
      <ul>
        {baris.map((h) => (
          <li key={`${h.ruteId}-${h.asal}`} data-rute={h.ruteId}>
            {h.asal} → {h.tujuan}: jadwal belum tersedia
          </li>
        ))}
      </ul>
    </details>
  );
}

type Props = {
  /** penuh: semua rute. ringkas: rute ke Singapura dan Telaga Punggur. */
  varian?: "penuh" | "ringkas";
  /** Id terminal di data/feri/terminal.json, untuk detail tempat makan. */
  terminal?: string | null;
  namaTerminal?: string;
};

export default function FeriTerakhir({ varian = "penuh", terminal, namaTerminal }: Props) {
  const nowMs = useNow(TICK_MS);
  const { data, gagal } = useEntriFeri();
  const hasil = useMemo(() => (data ? hitungFeri(data, new Date(nowMs)) : null), [data, nowMs]);
  const judul = terminal
    ? `Feri Hari Ini dari ${namaTerminal ?? "Terminal Terdekat"}`
    : "Feri Hari Ini";

  if (gagal) {
    return (
      <section className="jl-feri" aria-label={judul}>
        <h2 className="bch-judul-seksi">{judul}</h2>
        <p className="bch-note">Jadwal feri tidak dapat dimuat. Tanyakan kepada operator sebelum berangkat.</p>
      </section>
    );
  }
  if (!hasil) {
    return (
      <section className="jl-feri" aria-label={judul}>
        <h2 className="bch-judul-seksi">{judul}</h2>
        <p>Memuat data</p>
      </section>
    );
  }

  if (terminal || varian === "ringkas") {
    const kunci = new Set(
      (terminal
        ? dariTerminal(hasil, terminal)
        : hasil.filter((h) => keSingapura(h) || (h.arah === "dari_batam" && h.asal === "Telaga Punggur"))
      ).map((h) => `${h.ruteId}|${h.asal}|${h.tujuan}`),
    );
    const milik = (data ?? []).filter((e) => kunci.has(`${e.ruteId}|${e.asal}|${e.tujuan}`));
    return (
      <section className="jl-feri" aria-label={judul} data-varian={terminal ? "terminal" : varian}>
        <div className="bch-judul-baris">
          <h2 className="bch-judul-seksi">{judul}</h2>
          <TautanSelengkapnya href="/jalan/feri" tentang="Jadwal Feri" />
        </div>
        <GarisFeri entri={milik} now={new Date(nowMs)} arah="dari_batam" />
        <p className="bch-catatan-halaman">{CATATAN}</p>
      </section>
    );
  }

  const adaJadwal = hasil.filter((h) => h.status !== "belum_tersedia");
  const kosong = hasil.filter((h) => h.status === "belum_tersedia");
  const dariBatam = kelompokRute(adaJadwal.filter((h) => h.arah === "dari_batam"));
  const keBatam = kelompokRute(adaJadwal.filter((h) => h.arah === "ke_batam"));

  return (
    <section className="jl-feri" aria-label={judul} data-varian={varian}>
      <h2 className="bch-judul-seksi">{judul}</h2>
      <GarisFeri entri={data ?? []} now={new Date(nowMs)} />
      <p className="bch-catatan-halaman">{CATATAN}</p>
      <details className="jl-feri-kosong" data-tabel-feri>
        <summary>Lihat sebagai Tabel</summary>
        <h3>Dari Batam</h3>
        <TabelFeri kelompok={dariBatam} />
        <h3>Ke Batam</h3>
        <TabelFeri kelompok={keBatam} />
      </details>
      <BelumTersedia baris={kosong} />
    </section>
  );
}
