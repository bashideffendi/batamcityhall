"use client";

import { useState } from "react";
import ItemBerita from "./ItemBerita";
import { jamWib, useBerita, waktuLengkap } from "./klien";
import { kelompokTopik } from "./topik";

export default function DaftarBerita() {
  const keadaan = useBerita();
  const [pilihan, setPilihan] = useState("");
  const [topik, setTopik] = useState("");

  if (keadaan.fase === "memuat") return <p className="bch-berita-pesan">Memuat data</p>;
  if (keadaan.fase === "gagal") {
    return (
      <p className="bch-note" data-tone="caution" role="status">
        Data tidak dapat dimuat. Coba muat ulang.
      </p>
    );
  }

  const { item, sumber, diperbarui } = keadaan.data;
  const semuaTopik = kelompokTopik(item);
  const kelompok = kelompokTopik(pilihan ? item.filter((b) => b.sumberId === pilihan) : item).filter(
    (t) => !topik || t.id === topik,
  );
  const jumlah = kelompok.reduce((n, t) => n + t.item.length, 0);

  return (
    <>
      <div className="bch-berita-saring">
        <label className="bch-field">
          Topik
          <select className="bch-select" value={topik} onChange={(e) => setTopik(e.target.value)}>
            <option value="">Semua Topik</option>
            {semuaTopik.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="bch-field">
          Media
          <select className="bch-select" value={pilihan} onChange={(e) => setPilihan(e.target.value)}>
            <option value="">Semua Media</option>
            {sumber
              .filter((s) => s.jumlah > 0)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
          </select>
        </label>
        <p className="bch-berita-meta" role="status" data-jumlah={jumlah}>
          {jumlah} judul · Diperbarui pukul {jamWib(diperbarui)} WIB
        </p>
      </div>

      {!jumlah && (
        <p className="bch-note">{item.length ? "Tidak ada judul dengan pilihan ini." : "Belum ada berita baru hari ini."}</p>
      )}

      {jumlah > 0 && (
        <div className="bch-berita-hari">
          {kelompok.map((t) => (
            <section key={t.id} className="bch-berita-topik" aria-labelledby={`topik-${t.id}`} data-topik={t.id}>
              <h2 id={`topik-${t.id}`}>{t.nama}</h2>
              <ul className="bch-berita-daftar">
                {t.item.map((b) => (
                  <ItemBerita key={b.tautan} berita={b} waktu={waktuLengkap} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
