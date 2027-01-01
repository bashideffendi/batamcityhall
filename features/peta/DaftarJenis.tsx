"use client";

import { useState } from "react";
import { IkonLingkaran, JENIS_PETA, KELOMPOK_PETA, KELOMPOK_URUT, type KelompokId } from "@/components/map/icons";

type Ubah = (ids: string[], nyala: boolean) => void;

/** Satu kelompok: barisnya mencentang seluruh isinya, panahnya membuka jenis di dalamnya. */
function Kelompok({ k, jumlah, pilihan, ubah }: { k: KelompokId; jumlah: Map<string, number>; pilihan: ReadonlySet<string>; ubah: Ubah }) {
  const [buka, setBuka] = useState(false);
  const { nama, warna } = KELOMPOK_PETA[k];
  const isi = JENIS_PETA.filter((j) => j.kelompok === k && jumlah.has(j.id));
  const nyala = isi.filter((j) => pilihan.has(j.id)).length;
  const angka = (n: number) => <span className="bch-data">{n.toLocaleString("id-ID")}</span>;
  if (!isi.length) return null;
  return (
    <li>
      <div className="br-daftar-baris">
        <label>
          <input
            type="checkbox"
            checked={nyala === isi.length}
            ref={(el) => {
              if (el) el.indeterminate = nyala > 0 && nyala < isi.length;
            }}
            onChange={() => ubah(isi.map((j) => j.id), nyala < isi.length)}
          />
          <IkonLingkaran glyph={isi[0].glyph} warna={warna} ukuran={26} />
          <span className="br-daftar-nama">{nama}</span>
          {angka(isi.reduce((n, j) => n + (jumlah.get(j.id) ?? 0), 0))}
        </label>
        {isi.length > 1 && (
          <button type="button" aria-expanded={buka} aria-label={`Rincian ${nama}`} onClick={() => setBuka(!buka)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        )}
      </div>
      {buka && (
        <ul>
          {isi.map((j) => (
            <li key={j.id} className="br-daftar-baris">
              <label>
                <input type="checkbox" checked={pilihan.has(j.id)} onChange={(e) => ubah([j.id], e.target.checked)} />
                <IkonLingkaran glyph={j.glyph} warna={warna} ukuran={22} />
                <span className="br-daftar-nama">{j.nama}</span>
                {angka(jumlah.get(j.id) ?? 0)}
              </label>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Daftar jenis tempat di samping peta; di ponsel menjadi lembar di bagian bawah peta. */
export default function DaftarJenis({
  id,
  jumlah,
  pilihan,
  ubah,
  buka,
  onTutup,
}: {
  id: string;
  jumlah: Map<string, number>;
  pilihan: ReadonlySet<string>;
  ubah: Ubah;
  buka: boolean;
  onTutup: () => void;
}) {
  const semua = [...jumlah.keys()];
  return (
    <div id={id} className="br-daftar" role="group" aria-label="Jenis tempat" data-buka={buka || undefined}>
      <div className="br-daftar-alat">
        <button type="button" onClick={() => ubah(semua, true)} disabled={semua.every((j) => pilihan.has(j))}>
          Pilih Semua
        </button>
        <button type="button" onClick={() => ubah(semua, false)} disabled={!pilihan.size}>
          Hapus Semua
        </button>
        <button type="button" className="br-daftar-tutup" onClick={onTutup}>
          Selesai
        </button>
      </div>
      <ul className="br-daftar-isi">
        {KELOMPOK_URUT.map((k) => (
          <Kelompok key={k} k={k} jumlah={jumlah} pilihan={pilihan} ubah={ubah} />
        ))}
      </ul>
    </div>
  );
}
