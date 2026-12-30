"use client";

import { usePeta } from "@/features/peta/PetaKerja";

/** Tombol perbesar dan perkecil, supaya peta bisa dipakai dengan satu jari. */
export default function ZoomPeta() {
  const map = usePeta();
  return (
    <div className="cu-zoom" role="group" aria-label="Ukuran peta">
      <button type="button" aria-label="Perbesar peta" onClick={() => map.zoomIn()}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      <button type="button" aria-label="Perkecil peta" onClick={() => map.zoomOut()}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M5 12h14" />
        </svg>
      </button>
    </div>
  );
}
