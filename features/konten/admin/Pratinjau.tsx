"use client";

import { useEffect, useRef, useState } from "react";

const LAYAR = {
  ponsel: { nama: "Ponsel", w: 390, h: 844 },
  laptop: { nama: "Laptop", w: 1280, h: 800 },
} as const;
type Layar = keyof typeof LAYAR;

/** Halaman tulisan yang sebenarnya di dalam bingkai selebar ponsel atau laptop, diperkecil bila layarnya tidak cukup. */
export default function Pratinjau({ alamat, tutup }: { alamat: string; tutup: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const [layar, setLayar] = useState<Layar>("ponsel");
  const [ruang, setRuang] = useState({ w: 0, h: 0 });

  useEffect(() => {
    dialog.current?.showModal();
    const amati = new ResizeObserver(([e]) => setRuang({ w: e.contentRect.width, h: e.contentRect.height }));
    if (wadah.current) amati.observe(wadah.current);
    return () => amati.disconnect();
  }, []);

  const { w, h } = LAYAR[layar];
  const skala = Math.min(1, ruang.w / w || 1);
  // Bingkai laptop mengisi tinggi yang ada. Bingkai ponsel tidak lebih tinggi dari ponsel.
  const tinggi = layar === "ponsel" ? Math.min(h, ruang.h / skala) : ruang.h / skala;

  return (
    <dialog ref={dialog} className="jr-pratinjau" aria-label="Pratinjau Tulisan" onClose={tutup}>
      <div className="jr-pratinjau-bilah">
        <div role="group" aria-label="Ukuran Layar">
          {(Object.keys(LAYAR) as Layar[]).map((l) => (
            <button key={l} type="button" aria-pressed={layar === l} onClick={() => setLayar(l)}>
              {LAYAR[l].nama}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => dialog.current?.close()}>
          Tutup
        </button>
      </div>
      <div ref={wadah} className="jr-pratinjau-wadah">
        {ruang.w > 0 && (
          <div className="jr-pratinjau-bingkai" style={{ width: w * skala, height: tinggi * skala }}>
            <iframe key={layar} title={`Pratinjau ${LAYAR[layar].nama}`} src={alamat} style={{ width: w, height: tinggi, transform: `scale(${skala})` }} />
          </div>
        )}
      </div>
    </dialog>
  );
}
