import type { ConditionsResponse } from "@/features/langit-laut/lib/api-types";
import { arahLengkap, titleCase } from "@/features/langit-laut/lib/status";
import UbinAngka, { type Ubin } from "./UbinAngka";

// Prakiraan 2 jam, kualitas udara, indeks UV, dan angin berasal dari stasiun di Singapura, bukan pengukuran di
// Batam. Judul bagian menyebutnya supaya tidak salah baca.
export default function KondisiSaatIni({ data, error }: { data: ConditionsResponse | null; error: boolean }) {
  const { nowcast, aq, uv, wind } = data ?? {};
  const isi: Ubin[] = [];
  if (nowcast) isi.push({ ikon: nowcast.rain ? "hujan-ringan" : "berawan", label: "2 Jam ke Depan", nilai: titleCase(nowcast.text) });
  if (aq) isi.push({ ikon: "udara", label: "Kualitas Udara", nilai: `PSI ${aq.psi}`, ket: titleCase(aq.label) });
  if (uv) isi.push({ ikon: "uv", label: "Indeks UV", nilai: String(uv.value), ket: titleCase(uv.label) });
  if (wind) isi.push({ ikon: "angin", label: "Angin", nilai: `${wind.speed} km/jam`, ket: `Dari ${arahLengkap(wind.label)}` });
  return (
    <section aria-labelledby="cu-kondisi">
      <h2 id="cu-kondisi" className="bch-judul-seksi">Pengukuran Terdekat, di Singapura</h2>
      {isi.length ? <UbinAngka isi={isi} /> : <p>{error ? "Data kondisi belum dapat dimuat." : "Memuat data"}</p>}
    </section>
  );
}
