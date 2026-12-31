import { SITE_LOGO } from "@/lib/site";

/** Simbol Pasang Surut: huruf B yang dibelah garis ombak (dipilih pemilik 30 Des 2026, dipasang di situs 31 Des 2026). */
export const SIMBOL_LOGO = [
  "M18.5 9H61.5C73.3 9 81.5 16.8 81.5 27.6C81.5 38.2 73.3 46.5 62 46.5C46 46.5 35.5 36 18.5 36Z",
  "M18.5 43.5C33.8 43.5 44.3 54 62 54C76 54 85.5 62 85.5 73.5C85.5 84.5 77 93 65.5 93C47.5 93 35.5 82 18.5 82Z",
];

/** Logo situs: simbol, lalu tulisan BARELANG. Tinggi simbol mengikuti ukuran huruf induknya. */
export default function Logo() {
  return (
    <>
      <svg className="bch-simbol" viewBox="18.5 9 67 84" fill="currentColor" aria-hidden="true">
        {SIMBOL_LOGO.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      {SITE_LOGO}
    </>
  );
}
