"use client";

import { useMemo, useState } from "react";
import { MAPPED_CAMS, UNMAPPED_CAMS, teksMbPerMenit, type Cam, type StatusKamera } from "@/features/langit-laut/lib/cctv";
import { IconPlay } from "../icons";

type Props = {
  dead: ReadonlyMap<string, number | null>;
  /** Status dari server, untuk perkiraan pemakaian data per kamera. Kosong = belum ada. */
  status: Readonly<Record<string, StatusKamera>>;
  recent: Cam[];
  onPick: (cam: Cam) => void;
  /** Kamera yang sedang ditunjuk: pinnya dibesarkan di peta. */
  onSorot: (slug: string | null) => void;
  /** Wilayah dipilih: peta bergeser ke kamera-kameranya. null = semua wilayah. */
  onWilayah: (cams: Cam[] | null) => void;
};

const SEMUA = [...MAPPED_CAMS, ...UNMAPPED_CAMS];
const WILAYAH = [...new Set(SEMUA.map((c) => c.area))];
const URUT = [...SEMUA].sort((a, b) => a.name.localeCompare(b.name, "id"));

function Baris({ cam, mati, status, onPick, onSorot }: { cam: Cam; mati: boolean; status?: StatusKamera } & Pick<Props, "onPick" | "onSorot">) {
  const ket = mati
    ? "Kamera tidak aktif"
    : [cam.area, cam.approx && "Lokasi perkiraan", status?.mbPerMenit != null && teksMbPerMenit(status.mbPerMenit)].filter(Boolean).join(" · ");
  return (
    <li>
      <button
        type="button"
        className="cam-row"
        data-failed={mati || undefined}
        onClick={() => onPick(cam)}
        onPointerEnter={() => onSorot(cam.slug)}
        onPointerLeave={() => onSorot(null)}
        onFocus={() => onSorot(cam.slug)}
        onBlur={() => onSorot(null)}
      >
        <span className="cam-putar">
          <IconPlay />
        </span>
        <span className="cam-row-txt">
          <span className="nm">{cam.name}</span>
          <span className="sub">{ket}</span>
        </span>
      </button>
    </li>
  );
}

/** Daftar kamera: cari menurut jalan, saring menurut wilayah, lalu ketuk untuk memutar. */
export default function CamDirectory({ dead, status, recent, onPick, onSorot, onWilayah }: Props) {
  const [cari, setCari] = useState("");
  const [wilayah, setWilayah] = useState<string | null>(null);
  const kata = cari.trim().toLowerCase();
  const tampil = useMemo(
    () =>
      URUT.filter((c) => (!wilayah || c.area === wilayah) && (!kata || `${c.name} ${c.area}`.toLowerCase().includes(kata))).sort(
        (a, b) => Number(dead.has(a.slug)) - Number(dead.has(b.slug)),
      ),
    [kata, wilayah, dead],
  );
  const pilihWilayah = (w: string | null) => {
    setWilayah(w);
    onWilayah(w ? MAPPED_CAMS.filter((c) => c.area === w) : null);
  };
  const baris = (c: Cam) => (
    <Baris key={c.slug} cam={c} mati={dead.has(c.slug)} status={status[c.slug]} onPick={onPick} onSorot={onSorot} />
  );

  return (
    <>
      <div className="cam-cari">
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari jalan atau wilayah"
          aria-label="Cari jalan atau wilayah"
        />
        <div className="cam-wilayah" role="group" aria-label="Saring menurut kecamatan">
          <button type="button" aria-pressed={!wilayah} onClick={() => pilihWilayah(null)}>
            Semua
          </button>
          {WILAYAH.map((w) => (
            <button key={w} type="button" aria-pressed={wilayah === w} onClick={() => pilihWilayah(wilayah === w ? null : w)}>
              {w}
            </button>
          ))}
        </div>
      </div>

      {recent.length > 0 && !kata && !wilayah && (
        <section aria-labelledby="cam-terakhir">
          <h2 id="cam-terakhir" className="cu-sub">
            Terakhir Dibuka
          </h2>
          <ul className="cam-rows">{recent.map(baris)}</ul>
        </section>
      )}
      <section aria-labelledby="cam-semua">
        <h2 id="cam-semua" className="cu-sub">
          {wilayah ? `Kamera di ${wilayah}` : kata ? "Hasil Pencarian" : "Semua Kamera"}
        </h2>
        {tampil.length > 0 ? (
          <ul className="cam-rows">{tampil.map(baris)}</ul>
        ) : (
          <p className="cu-catatan">Tidak ada kamera dengan nama itu.</p>
        )}
      </section>
      <p className="cu-catatan">Video memakai kuota data dan berhenti sendiri saat ditutup.</p>
    </>
  );
}
