"use client";

import { useEffect } from "react";

/** Membuka bagian lipat yang dituju tanda pagar, misalnya #penduduk, atau satu peristiwa di dalamnya, misalnya #gw-015. */
export default function BukaLipatan() {
  useEffect(() => {
    const buka = () => {
      const tujuan = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      const lipat = tujuan?.closest("details");
      if (!tujuan || !lipat || lipat.open) return;
      lipat.open = true;
      tujuan.scrollIntoView();
    };
    // Sesudah berpindah dari halaman lain, tanda pagarnya baru terpasang sesudah efek ini jalan.
    const tunggu = requestAnimationFrame(buka);
    addEventListener("hashchange", buka);
    return () => {
      cancelAnimationFrame(tunggu);
      removeEventListener("hashchange", buka);
    };
  }, []);
  return null;
}
