"use client";

import { useMemo } from "react";
import { useParamUrl } from "@/features/budaya/useParamUrl";
import DaftarDataset, { LANGKAH } from "./DaftarDataset";
import KotakCari from "./KotakCari";
import { cariBaris, tahunDari, type BarisDataset } from "./indeks";

/** Daftar dataset satu tema dengan kotak cari dan saringan penyedia serta tahun. Pilihannya tersimpan di alamat halaman. */
export default function SaringTema({ nama, baris }: { nama: string; baris: BarisDataset[] }) {
  const { param, tulis } = useParamUrl();
  const q = param.get("q") ?? "";
  const penyedia = param.get("penyedia") ?? "";
  const tahun = param.get("tahun") ?? "";
  const tampil = Math.max(LANGKAH, Number(param.get("tampil")) || 0);

  const pilihan = useMemo(
    () => ({
      penyedia: [...new Set(baris.map((b) => b.p))].sort((a, b) => a.localeCompare(b, "id")),
      tahun: [...new Set(baris.flatMap((b) => tahunDari(b.h)))].sort((a, b) => b - a),
    }),
    [baris],
  );
  const hasil = useMemo(
    () =>
      (q.trim() ? cariBaris(baris, q) : baris).filter(
        (b) => (!penyedia || b.p === penyedia) && (!tahun || tahunDari(b.h).includes(Number(tahun))),
      ),
    [baris, q, penyedia, tahun],
  );
  const tersaring = Boolean(q.trim() || penyedia || tahun);

  return (
    <>
      <noscript>
        <style>{".ds-alat,.ds-lagi{display:none}.ds-daftar li[hidden]{display:grid}"}</style>
      </noscript>
      <div className="ds-alat">
        <KotakCari
          label={`Cari di ${nama}`}
          contoh={`Cari di ${nama}`}
          nilai={q}
          ubah={(v) => tulis({ q: v || null, tampil: null })}
        />
        {pilihan.penyedia.length > 1 && (
          <select
            className="bch-select"
            aria-label="Penyedia"
            value={penyedia}
            onChange={(e) => tulis({ penyedia: e.target.value || null, tampil: null })}
          >
            <option value="">Semua Penyedia</option>
            {pilihan.penyedia.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        )}
        {pilihan.tahun.length > 1 && (
          <select
            className="bch-select"
            aria-label="Tahun"
            value={tahun}
            onChange={(e) => tulis({ tahun: e.target.value || null, tampil: null })}
          >
            <option value="">Semua Tahun</option>
            {pilihan.tahun.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
      </div>
      <p className="ds-jumlah" aria-live="polite">
        {tersaring && `${hasil.length} dari ${baris.length} dataset`}
      </p>
      {hasil.length > 0 ? (
        <DaftarDataset
          baris={hasil}
          kedua="penyedia"
          tampil={tampil}
          ubahTampil={(n) => tulis({ tampil: String(n) })}
        />
      ) : (
        <p>
          Tidak ada dataset yang cocok.{" "}
          <button
            type="button"
            className="ds-coba"
            onClick={() => tulis({ q: null, penyedia: null, tahun: null, tampil: null })}
          >
            Hapus saringan
          </button>
        </p>
      )}
    </>
  );
}
