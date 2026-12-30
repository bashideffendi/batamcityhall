"use client";

import { useState } from "react";
import type { BarisKomunitas } from "../store";
import { KolomTeks, Pesan, TombolUnggah, useKirim } from "./Bersama";

type Isian = Omit<BarisKomunitas, "id" | "logo"> & { id: string | null; logo: string };

const KOSONG: Isian = { id: null, nama: "", kegiatan: "", instagram: "", logo: "", terbit: true };

/** Kartu di halaman Komunitas: logo, nama, kegiatan, dan akun Instagram. */
export default function AdminKomunitas({ baris }: { baris: BarisKomunitas[] }) {
  const [f, setF] = useState<Isian>(KOSONG);
  const { galat, pesan, sibuk, kirim } = useKirim();
  const atur = (k: Partial<Isian>) => setF((x) => ({ ...x, ...k }));

  return (
    <>
      <form
        className="bch-adm-lembar"
        aria-labelledby="adm-kom-judul"
        onSubmit={(e) => {
          e.preventDefault();
          kirim({ aksi: "simpan_komunitas", data: f }, f.terbit ? "Tampil di halaman Komunitas." : "Draf tersimpan.", () => setF(KOSONG));
        }}
      >
        <h2 id="adm-kom-judul" className="bch-judul-seksi">
          {f.id ? "Ubah Komunitas" : "Komunitas Baru"}
        </h2>
        <KolomTeks
          nama="instagram"
          label="Instagram"
          nilai={f.instagram}
          wajib
          petunjuk="Tempel tautan profilnya atau tulis @akun"
          galat={galat.instagram}
          ubah={(v) => atur({ instagram: v })}
        />
        <div className="bch-adm-dua">
          <KolomTeks nama="nama" label="Nama" nilai={f.nama} wajib maks={80} galat={galat.nama} ubah={(v) => atur({ nama: v })} />
          <KolomTeks nama="kegiatan" label="Kegiatan" nilai={f.kegiatan} wajib maks={40} petunjuk="Misalnya Lari atau Klub Buku" galat={galat.kegiatan} ubah={(v) => atur({ kegiatan: v })} />
        </div>
        <TombolUnggah folder="komunitas" label={f.logo ? "Ganti Logo" : "Unggah Logo"} hasil={(h) => atur({ logo: h.src })}>
          {f.logo && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="bch-adm-pratinjau" src={f.logo} alt="" />
              <button type="button" className="bch-tk-tautan" onClick={() => atur({ logo: "" })}>
                Hapus Logo
              </button>
            </>
          )}
        </TombolUnggah>
        <p className="bch-tk-petunjuk">Gambar persegi. Tanpa logo, yang tampil huruf pertama namanya.</p>
        {galat.logo && <p className="bch-tk-galat">{galat.logo}</p>}
        <label className="bch-adm-cek">
          <input type="checkbox" checked={f.terbit} onChange={(e) => atur({ terbit: e.target.checked })} />
          Tampilkan di Situs
        </label>
        <div className="bch-adm-aksi">
          <button type="submit" className="bch-btn" disabled={sibuk}>
            Simpan
          </button>
          {f.id && (
            <button type="button" className="bch-btn" data-variant="ghost" onClick={() => setF(KOSONG)}>
              Batal
            </button>
          )}
        </div>
        <Pesan pesan={pesan} />
      </form>

      <section className="bch-seksi-rapat">
        <h2 className="bch-judul-seksi">Semua Komunitas</h2>
        {baris.length === 0 && <p>Belum ada komunitas.</p>}
        <ul className="bch-adm-baris">
          {baris.map((b) => (
            <li key={b.id}>
              <div>
                <strong>{b.nama}</strong>
                <span className="bch-data">
                  {b.kegiatan} · @{b.instagram} · {b.terbit ? "Tampil" : "Draf"}
                </span>
              </div>
              <div className="bch-adm-aksi">
                <button
                  type="button"
                  className="bch-btn"
                  data-variant="ghost"
                  onClick={() => {
                    setF({ ...b, logo: b.logo ?? "" });
                    window.scrollTo({ top: 0 });
                  }}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  className="bch-btn"
                  data-variant="ghost"
                  disabled={sibuk}
                  onClick={() => {
                    if (window.confirm(`Hapus "${b.nama}"? Tidak bisa dibatalkan.`)) kirim({ aksi: "hapus_komunitas", id: b.id }, "Komunitas dihapus.", () => f.id === b.id && setF(KOSONG));
                  }}
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
