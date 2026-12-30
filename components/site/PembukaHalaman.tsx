import type { ReactNode } from "react";

/**
 * Judul halaman di dalam bagian. `diMenu`: namanya sudah menyala di submenu, jadi judulnya hanya untuk pembaca layar dan
 * mesin pencari. Halaman yang namanya tidak ada di menu tetap menulis judulnya.
 */
export default function PembukaHalaman({ judul, diMenu = true, children }: { judul: string; diMenu?: boolean; children?: ReactNode }) {
  return (
    <>
      <h1 className={diMenu ? "sr-only" : "m-0"}>{judul}</h1>
      {children}
    </>
  );
}
