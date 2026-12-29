"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { kirimJson } from "@/features/tukang/Kolom";
import { NAMA_STATUS, STATUS_JURNAL, teksWaktu, type RingkasJurnal, type StatusJurnal } from "../jurnal";
import { Pesan } from "./Bersama";
import "./jurnal.css";

const keterangan = (b: RingkasJurnal) =>
  [
    NAMA_STATUS[b.status],
    b.terbit_pada && (b.status === "terbit" || b.status === "terjadwal") ? teksWaktu(b.terbit_pada) : `Diubah ${teksWaktu(b.diubah)}`,
    b.status === "terbit" && b.ada_perubahan ? "ada perubahan belum terbit" : "",
  ]
    .filter(Boolean)
    .join(" · ");

/** Daftar tulisan dari dashboard. Menulis dan menerbitkan ada di EditorJurnal. */
export default function AdminJurnal({ baris }: { baris: RingkasJurnal[] }) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusJurnal | null>(null);
  const [pesan, setPesan] = useState<{ teks: string; nada: "ok" | "gagal" } | null>(null);
  const [sibuk, mulai] = useTransition();
  const jumlah = (s: StatusJurnal) => baris.filter((b) => b.status === s).length;
  // Status yang tulisannya habis (misalnya sesudah dihapus) tidak punya tombol lagi, jadi kembali ke semua.
  const aktif = status && jumlah(status) ? status : null;
  const tampil = baris.filter((b) => !aktif || b.status === aktif);

  const hapus = (b: RingkasJurnal) => {
    const judul = b.judul || "Tanpa Judul";
    if (!window.confirm(`Hapus "${judul}" beserta riwayatnya? Tidak bisa dibatalkan.`)) return;
    mulai(async () => {
      const j = await kirimJson("/api/admin/jurnal", { aksi: "hapus", id: b.id });
      setPesan(j.ok ? { teks: "Tulisan dihapus.", nada: "ok" } : { teks: j.pesan ?? "Gagal dihapus.", nada: "gagal" });
      router.refresh();
    });
  };

  return (
    <section aria-labelledby="jr-semua">
      <div className="jr-daftar-kepala">
        <h2 id="jr-semua" className="bch-judul-seksi">
          Semua Tulisan
        </h2>
        <Link className="bch-btn" href="/admin/jurnal/baru" prefetch={false}>
          Tulisan Baru
        </Link>
      </div>
      {baris.length > 0 && (
        <div className="jr-saring" role="group" aria-label="Saring Status">
          <button type="button" aria-pressed={!aktif} onClick={() => setStatus(null)}>
            Semua {baris.length}
          </button>
          {STATUS_JURNAL.filter(jumlah).map((s) => (
            <button key={s} type="button" aria-pressed={aktif === s} onClick={() => setStatus(s)}>
              {NAMA_STATUS[s]} {jumlah(s)}
            </button>
          ))}
        </div>
      )}
      <Pesan pesan={pesan} />
      {baris.length === 0 && <p>Belum ada tulisan dari dashboard.</p>}
      <ul className="bch-adm-baris">
        {tampil.map((b) => (
          <li key={b.id} data-status={b.status}>
            <div>
              <strong>{b.judul || "Tanpa Judul"}</strong>
              <span>{keterangan(b)}</span>
            </div>
            <div className="bch-adm-aksi">
              {b.status === "terbit" && b.slug_tayang && (
                <Link className="bch-btn" data-variant="ghost" href={`/jurnal/${b.slug_tayang}`} prefetch={false}>
                  Lihat
                </Link>
              )}
              <Link className="bch-btn" data-variant="ghost" href={`/admin/jurnal/${b.id}`} prefetch={false}>
                Ubah
              </Link>
              <button type="button" className="bch-btn" data-variant="ghost" disabled={sibuk} onClick={() => hapus(b)}>
                Hapus
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
