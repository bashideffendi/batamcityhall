"use client";

import { useEffect } from "react";

/** Tautan di pratinjau tidak dibuka, supaya bingkainya tidak berpindah ke halaman lain. */
export default function TahanTautan() {
  useEffect(() => {
    const tahan = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("a")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("click", tahan, true);
    return () => document.removeEventListener("click", tahan, true);
  }, []);
  return null;
}
