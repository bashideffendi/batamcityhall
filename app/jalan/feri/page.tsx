import type { Metadata } from "next";
import TautanKirim from "@/components/site/TautanKirim";
import Link from "next/link";
import { DATA_PER, KARTU_FERI, PAPAN_SCC, TAUTAN_OPERATOR } from "@/features/jalan/feri-data";
import FeriTerakhirMuat from "@/features/jalan/FeriTerakhirMuat";
import { teksTanggal } from "@/features/jalan/feri-terakhir";
import KartuRuteFeri from "@/features/jalan/KartuRuteFeri";

export const metadata: Metadata = {
  title: "Jadwal Feri Batam ke Singapura dan Johor",
  description: "Jadwal feri dari Batam ke Singapura, Johor, dan pulau sekitar, memakai waktu setempat pelabuhan asal.",
};

const KELOMPOK = [
  { id: "internasional", nama: "Internasional" },
  { id: "domestik", nama: "Domestik" },
  { id: "lainnya", nama: "Rute Lain" },
]
  .map((k) => ({ ...k, isi: KARTU_FERI.filter((r) => r.jenis === k.id) }))
  .filter((k) => k.isi.length > 0);

export default function Feri() {
  return (
    <div className="bch-page">
      <h1 className="sr-only">Feri</h1>

      <div id="terakhir">
        <FeriTerakhirMuat />
      </div>

      <h2 id="harga" className="bch-judul-seksi bch-judul-lepas">
        Harga dan Lama Perjalanan
      </h2>
      <p>
        Harga belum tentu termasuk biaya terminal dan bahan bakar. Rinciannya ada di{" "}
        <Link href="/jalan/feri/panduan#biaya" prefetch={false}>
          Panduan Menyeberang
        </Link>
        .
      </p>
      {KELOMPOK.map((k) => (
        <section key={k.id} id={k.id} className="jl-daftar-rute" aria-labelledby={`${k.id}-judul`}>
          <h3 id={`${k.id}-judul`}>{k.nama}</h3>
          {k.isi.map((r) => (
            <KartuRuteFeri key={r.id} r={r} />
          ))}
        </section>
      ))}
      <p className="bch-catatan-halaman">
        Semua feri HarbourFront memakai Singapore Cruise Centre sejak Juli 2026, sekitar 70 m dari gedung lama. Status
        keberangkatan ada di{" "}
        <a href={PAPAN_SCC} target="_blank" rel="noopener">
          papan Singapore Cruise Centre
        </a>
        . Rute reguler Batam—Natuna belum tercatat. Perahu ke pulau sekitar ada di halaman{" "}
        <Link href="/jalan/pompong" prefetch={false}>
          Pompong
        </Link>
        .
      </p>

      <h2 id="operator" className="bch-judul-seksi bch-judul-lepas">
        Jadwal Operator
      </h2>
      <p>Klook, KKday, dan Traveloka hanya menjual ulang tiket. Jadwal terbaru ada di situs operator.</p>
      <ul className="jl-tautan-operator">
        {TAUTAN_OPERATOR.map((o) => (
          <li key={o.url}>
            <a href={o.url} target="_blank" rel="noopener" className="jl-tautan-resmi">
              {o.nama}
            </a>
            {o.catatan && <span className="bch-card-meta"> {o.catatan}</span>}
          </li>
        ))}
      </ul>

      <p className="bch-catatan-halaman">
        Data dihimpun pada {teksTanggal(DATA_PER.slice(0, 7))}.{" "}
        <TautanKirim href="/koreksi" prefetch={false}>
          Kirim Koreksi
        </TautanKirim>
      </p>
    </div>
  );
}
