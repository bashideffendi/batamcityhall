import type { Metadata } from "next";
import TautanKirim from "@/components/site/TautanKirim";
import Link from "next/link";
import { BARIS_POMPONG, PELANTAR_KOSONG, POMPONG_TANPA_ASAL } from "@/features/jalan/feri-data";
import { kapital } from "@/features/jalan/feri-terakhir";

export const metadata: Metadata = {
  title: "Pompong ke Pulau Sekitar Batam",
  description: "Perahu kayu bermesin ke pulau sekitar Batam, tarifnya ditentukan pemilik dan dapat ditawar.",
};

const utama = BARIS_POMPONG.find((b) => b.tegas);
const lain = BARIS_POMPONG.filter((b) => !b.tegas);

const BELUM = "—";
const isi = (t: string | null) => (t ? kapital(t) : BELUM);

export default function Pompong() {
  return (
    <div className="bch-page">
      <h1 className="sr-only">Pompong</h1>
      <p className="bch-lede">
        Perahu kayu bermesin ke pulau sekitar Batam, tarifnya ditentukan pemilik dan dapat ditawar.
      </p>

      <p className="bch-note mt-5">Tarif dapat berubah. Tanyakan kepada pengemudi perahu sebelum berangkat.</p>

      {utama && (
        <>
          <h2 className="bch-judul-seksi bch-judul-lepas">Sekupang ke Belakang Padang</h2>
          <dl className="bch-daftar" data-rute={utama.id}>
            <dt>Dari</dt>
            <dd>{utama.dari}</dd>
            <dt>Jadwal</dt>
            <dd>{utama.jam}</dd>
            <dt>Tarif</dt>
            <dd>
              <span className="bch-data">{utama.tarif}</span>
            </dd>
            <dt>Lama Perjalanan</dt>
            <dd className="bch-data">{utama.durasi}</dd>
            <dt>Catatan</dt>
            <dd>{utama.catatan}</dd>
          </dl>
        </>
      )}

      <h2 className="bch-judul-seksi bch-judul-lepas">Rute Lain</h2>
      <div className="bch-table-wrap">
        <table className="bch-table bch-tabel-tumpuk bch-tabel-padat jl-tabel-pompong">
          <thead>
            <tr>
              <th scope="col">Dari</th>
              <th scope="col">Tujuan</th>
              <th scope="col">Jadwal</th>
              <th scope="col">Tarif</th>
              <th scope="col">Lama Perjalanan</th>
            </tr>
          </thead>
          <tbody>
            {lain.map((b) => (
              <tr key={b.id} data-rute={b.id}>
                <td data-label="Dari">
                  {b.dari}
                  {b.kecamatan && <span className="jl-catatan-kecil jl-blok">{b.kecamatan}</span>}
                </td>
                <td data-label="Tujuan">{kapital(b.tujuan)}</td>
                <td data-label="Jadwal" data-kosong={b.jam ? undefined : ""}>{isi(b.jam)}</td>
                <td data-label="Tarif" data-kosong={b.tarif || b.catatan ? undefined : ""}>
                  {isi(b.tarif)}
                  {b.catatan && <span className="jl-catatan-kecil jl-blok">{b.catatan}</span>}
                </td>
                <td data-label="Lama Perjalanan" data-kosong={b.durasi ? undefined : ""}>{isi(b.durasi)}</td>
              </tr>
            ))}
            {POMPONG_TANPA_ASAL.map((b) => (
              <tr key={b.tujuan}>
                <td data-label="Dari">Asal belum tercatat</td>
                <td data-label="Tujuan">{b.tujuan}</td>
                <td data-label="Jadwal">Sekali sehari</td>
                <td data-label="Tarif">{b.keterangan}</td>
                <td data-label="Lama Perjalanan" data-kosong="">{BELUM}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {PELANTAR_KOSONG.length > 0 && (
        <>
          <h2 className="bch-judul-seksi bch-judul-lepas">Pelantar Lain</h2>
          <p>Tujuan, jadwal, dan tarifnya belum tercatat.</p>
          <ul className="jl-daftar-rapat">
            {PELANTAR_KOSONG.map((p) => (
              <li key={p.id}>
                {p.nama}
                {p.kecamatan ? `, ${p.kecamatan}` : ""}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-6">
        Sebelum naik, baca{" "}
        <Link href="/jalan/feri/panduan#pompong" prefetch={false}>
          Keselamatan di Pompong
        </Link>
        .
      </p>
      <p className="mt-3">
        <TautanKirim href="/koreksi" prefetch={false} className="bch-btn" data-variant="ghost">
          Kirim Koreksi
        </TautanKirim>
      </p>
    </div>
  );
}
