import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PembukaBagian from "@/components/site/PembukaBagian";
import { IkonInstagram } from "@/components/site/TautanInstagram";
import { daftarKomunitas } from "@/features/konten/baca";
import { KIRIMAN_AKTIF } from "@/lib/site";
import "@/features/komunitas/komunitas.css";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Komunitas di Batam",
  description: "Komunitas di Batam, dari permainan papan, buku, jazz, dan skateboard sampai film dan teater, dengan akun Instagram masing-masing.",
};

export default async function HalamanKomunitas() {
  const semua = await daftarKomunitas();
  return (
    <div className="bch-page">
      <PembukaBagian id="komunitas" />

      {semua.length > 0 ? (
        <ul className="kom-kisi bch-seksi-rapat">
          {semua.map((k) => (
            <li key={k.id} data-komunitas={k.instagram}>
              <a className="kom-kartu" href={`https://www.instagram.com/${k.instagram}/`} target="_blank" rel="noopener noreferrer">
                <span className="kom-logo">
                  {k.logo ? <Image src={k.logo} alt="" width={120} height={120} unoptimized /> : <b aria-hidden="true">{k.nama[0].toUpperCase()}</b>}
                </span>
                <strong className="kom-nama">{k.nama}</strong>
                <span className="kom-kegiatan">{k.kegiatan}</span>
                <span className="kom-akun">
                  <IkonInstagram ukuran={15} />
                  <span>@{k.instagram}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="bch-seksi-rapat">Belum ada komunitas di daftar.</p>
      )}

      <p className="bch-catatan-halaman">
        Masuk daftar ini bukan berarti kami mendukung atau bekerja sama.{" "}
        {KIRIMAN_AKTIF && (
          <>
            Komunitasmu belum ada? <Link href="/kontribusi">Kirim usulan</Link>.
          </>
        )}
      </p>
    </div>
  );
}
