"use client";

import { useState } from "react";
import { teksWaktu, type JenisVersi, type RingkasVersi } from "../jurnal";

const NAMA_JENIS: Record<JenisVersi, string> = {
  otomatis: "Simpan Otomatis",
  terbit: "Terbit",
  jadwal: "Dijadwalkan",
  kembali: "Dikembalikan",
};

/** Riwayat versi. Dimuat saat dibuka, dan dimuat ulang tiap dibuka lagi. */
export default function Riwayat({
  id,
  sibuk,
  sebelumMuat,
  lihat,
  kembalikan,
}: {
  id: string | undefined;
  sibuk: boolean;
  /** Menyimpan yang belum tersimpan, supaya versi terakhir ikut tampil. */
  sebelumMuat: () => Promise<unknown>;
  lihat: (versi: string) => void;
  kembalikan: (versi: string) => Promise<boolean>;
}) {
  const [versi, setVersi] = useState<RingkasVersi[] | null>(null);
  const [galat, setGalat] = useState("");

  async function muat() {
    if (!id) return;
    setGalat("");
    await sebelumMuat();
    try {
      const j = (await (await fetch(`/api/admin/jurnal?id=${id}`)).json()) as { ok: boolean; versi?: RingkasVersi[]; pesan?: string };
      if (j.ok && j.versi) setVersi(j.versi);
      else setGalat(j.pesan ?? "Riwayat gagal dimuat.");
    } catch {
      setGalat("Riwayat gagal dimuat. Periksa jaringan.");
    }
  }

  return (
    <details className="jr-riwayat" onToggle={(e) => e.currentTarget.open && void muat()}>
      <summary>Riwayat Versi</summary>
      {!id && <p className="bch-tk-petunjuk">Riwayat tersedia setelah tulisan tersimpan.</p>}
      {galat && (
        <p className="bch-tk-galat" role="alert">
          {galat}
        </p>
      )}
      <ol>
        {versi?.map((v, n) => (
          <li key={v.id}>
            <span>
              {teksWaktu(v.pada)}
              <small>
                {NAMA_JENIS[v.jenis]} · {v.kata} kata
              </small>
            </span>
            <span className="jr-riwayat-aksi">
              <button type="button" className="bch-tk-tautan" onClick={() => lihat(v.id)}>
                Lihat
              </button>
              {n === 0 ? (
                <span className="jr-kini">Sekarang</span>
              ) : (
                <button
                  type="button"
                  className="bch-tk-tautan"
                  disabled={sibuk}
                  onClick={async () => {
                    if (window.confirm(`Kembalikan ke versi ${teksWaktu(v.pada)}? Versi yang sekarang tetap ada di riwayat.`) && (await kembalikan(v.id))) await muat();
                  }}
                >
                  Kembalikan
                </button>
              )}
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}
