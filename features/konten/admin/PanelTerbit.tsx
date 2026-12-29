"use client";

import { useState } from "react";
import { KolomTeks, Pesan } from "./Bersama";
import { jamWib, NAMA_STATUS, PINDAH_STATUS, tanggalWib, teksJam, teksWaktu, type HasilPeriksa, type KeadaanJurnal, type StatusJurnal } from "../jurnal";
import type { KeadaanSimpan } from "./useTulisan";

const TOMBOL_STATUS: Partial<Record<`${StatusJurnal}-${StatusJurnal}`, { label: string; pesan: string; tanya?: string }>> = {
  "draf-tinjau": { label: "Tandai Siap Tinjau", pesan: "Tulisan siap ditinjau." },
  "tinjau-draf": { label: "Kembalikan ke Draf", pesan: "Tulisan kembali menjadi draf." },
  "terjadwal-tinjau": { label: "Batalkan Jadwal", pesan: "Jadwal dibatalkan." },
  "terbit-ditarik": { label: "Tarik Tulisan", pesan: "Tulisan ditarik dari situs.", tanya: "Tarik tulisan ini dari situs? Isinya tetap tersimpan di sini." },
  "ditarik-draf": { label: "Jadikan Draf", pesan: "Tulisan kembali menjadi draf." },
};

const teksSimpan = (s: KeadaanSimpan, k: KeadaanJurnal | null) =>
  s === "rapi"
    ? k
      ? `Tersimpan ${teksJam(k.diubah)}`
      : "Belum ada yang disimpan"
    : { berubah: "Belum tersimpan", menyimpan: "Menyimpan", gagal: "Gagal disimpan", bentrok: "Tidak disimpan" }[s];

export function StatusSimpan({ simpan, keadaan }: { simpan: KeadaanSimpan; keadaan: KeadaanJurnal | null }) {
  return (
    <span className="jr-simpan" data-simpan={simpan}>
      {teksSimpan(simpan, keadaan)}
    </span>
  );
}

type Lakukan = (aksi: Record<string, unknown>, berhasil: string) => Promise<{ ok: boolean; keadaan?: KeadaanJurnal } | null>;

export default function PanelTerbit({
  keadaan,
  simpan,
  periksa,
  galat,
  pesan,
  sibuk,
  waktuAwal,
  lakukan,
  pakaiYangIni,
}: {
  keadaan: KeadaanJurnal | null;
  simpan: KeadaanSimpan;
  periksa: HasilPeriksa[];
  galat: Record<string, string>;
  pesan: { teks: string; nada: "ok" | "gagal" } | null;
  sibuk: boolean;
  /** Waktu server saat halaman dibuka, untuk mengisi awal kolom jadwal. */
  waktuAwal: string;
  lakukan: Lakukan;
  pakaiYangIni: () => void;
}) {
  const status = keadaan?.status ?? "draf";
  const terbit = status === "terbit";
  const acuan = status === "terjadwal" ? (keadaan?.terbit_pada ?? waktuAwal) : waktuAwal;
  const [pilihWaktu, setPilihWaktu] = useState(status === "terjadwal");
  const [tanggal, setTanggal] = useState(tanggalWib(acuan));
  const [jam, setJam] = useState(jamWib(acuan));
  const [tandai, setTandai] = useState(false);
  const lengkap = periksa.every((p) => p.lolos);
  const adaPerubahan = keadaan?.ada_perubahan || simpan !== "rapi";

  const terbitkan = async () => {
    const j = await lakukan(
      { aksi: "terbitkan", waktu: pilihWaktu && !terbit ? { tanggal, jam } : null, tandai_diperbarui: tandai },
      terbit ? "Perubahan sudah terbit." : pilihWaktu ? "Waktu terbit tersimpan." : "Tulisan terbit.",
    );
    if (j?.ok) setTandai(false);
  };

  const labelTerbit = terbit ? "Terbitkan Perubahan" : !pilihWaktu ? "Terbitkan" : status === "terjadwal" ? "Perbarui Jadwal" : "Simpan Jadwal";

  return (
    <section className="jr-panel" aria-labelledby="jr-status">
      <h2 id="jr-status">Status</h2>
      <p className="jr-status" data-status={status}>
        <strong>{NAMA_STATUS[status]}</strong>
        {(status === "terjadwal" || terbit) && keadaan?.terbit_pada && <span>{teksWaktu(keadaan.terbit_pada)}</span>}
      </p>
      <StatusSimpan simpan={simpan} keadaan={keadaan} />
      {terbit && adaPerubahan && <p className="jr-catatan">Ada perubahan yang belum terbit. Pembaca masih melihat versi sebelumnya.</p>}
      {status === "terjadwal" && adaPerubahan && <p className="jr-catatan">Ada perubahan sesudah dijadwalkan. Perbarui jadwalnya supaya ikut terbit.</p>}

      {simpan === "bentrok" && (
        <div className="jr-bentrok">
          <button type="button" className="bch-btn" data-variant="ghost" onClick={() => window.location.reload()}>
            Muat Versi Lain
          </button>
          <button type="button" className="bch-btn" onClick={pakaiYangIni}>
            Pakai yang di Sini
          </button>
        </div>
      )}

      {!terbit && (
        <fieldset className="jr-waktu">
          <legend>Waktu Terbit</legend>
          <label className="bch-adm-cek">
            <input type="radio" name="waktu" checked={!pilihWaktu} onChange={() => setPilihWaktu(false)} />
            Sekarang
          </label>
          <label className="bch-adm-cek">
            <input type="radio" name="waktu" checked={pilihWaktu} onChange={() => setPilihWaktu(true)} />
            Pilih Tanggal dan Jam
          </label>
          {pilihWaktu && (
            <div className="jr-waktu-isian">
              <KolomTeks nama="tanggal" label="Tanggal" tipe="date" nilai={tanggal} galat={galat.tanggal} ubah={setTanggal} />
              <KolomTeks nama="jam" label="Jam WIB" tipe="time" nilai={jam} galat={galat.jam ?? galat.waktu} ubah={setJam} />
              <p className="bch-tk-petunjuk">Tampil paling lambat beberapa menit sesudah jamnya.</p>
            </div>
          )}
        </fieldset>
      )}
      {terbit && (
        <label className="bch-adm-cek">
          <input type="checkbox" checked={tandai} onChange={(e) => setTandai(e.target.checked)} />
          Tulis Tanggal Diperbarui
        </label>
      )}

      <div className="jr-aksi">
        <button type="button" className="bch-btn" disabled={sibuk || !lengkap || (terbit && !adaPerubahan)} onClick={terbitkan}>
          {labelTerbit}
        </button>
        {keadaan &&
          PINDAH_STATUS[status].map((ke) => {
            const t = TOMBOL_STATUS[`${status}-${ke}`];
            return (
              t && (
                <button
                  key={ke}
                  type="button"
                  className="bch-btn"
                  data-variant="ghost"
                  disabled={sibuk}
                  onClick={() => {
                    if (!t.tanya || window.confirm(t.tanya)) void lakukan({ aksi: "status", ke }, t.pesan);
                  }}
                >
                  {t.label}
                </button>
              )
            );
          })}
      </div>
      <Pesan pesan={pesan} />

      <h3 id="jr-periksa">Pemeriksaan sebelum Terbit</h3>
      <ul className="jr-periksa" aria-labelledby="jr-periksa">
        {periksa.map((p) => (
          <li key={p.id} data-periksa={p.id} data-lolos={p.lolos}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              {p.lolos ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <circle cx="12" cy="12" r="7" strokeWidth="2" />}
            </svg>
            <span>
              {p.nama}
              <span className="sr-only">{p.lolos ? ", lengkap" : ", belum lengkap"}</span>
              {!p.lolos && <small>{p.pesan}</small>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
