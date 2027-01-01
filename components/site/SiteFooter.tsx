import Link from "next/link";
import FormNewsletter from "@/components/site/FormNewsletter";
import Logo from "@/components/site/Logo";
import { AKUN, KIRIMAN_AKTIF, SITE_NAME } from "@/lib/site";
import TahunIni from "./TahunIni";
import { IkonInstagram } from "./TautanInstagram";

// Nomor nasional dari data/darurat. Ditulis di sini supaya tetap tampil walau data lain gagal dimuat.
const DARURAT = [
  { nomor: "112", nama: "Darurat" },
  { nomor: "110", nama: "Polisi" },
  { nomor: "113", nama: "Damkar" },
  { nomor: "115", nama: "SAR" },
  { nomor: "119", nama: "Ambulans" },
];

/** Kaki situs: akun resmi, tentang situs, nomor darurat, kebijakan, dan newsletter. Menu tidak diulang di sini (koreksi pemilik 7 Nov 2026). */
export default function SiteFooter() {
  const donasi = process.env.NEXT_PUBLIC_DONASI_URL;
  const tentang = [
    { label: "Tentang", href: "/tentang" },
    { label: "Kolofon", href: "/kolofon" },
    { label: "Kirim Tulisan", href: "/kirim-tulisan" },
    ...(KIRIMAN_AKTIF
      ? [
          { label: "Cara Berkontribusi", href: "/kontribusi" },
          { label: "Kirim Koreksi", href: "/koreksi" },
        ]
      : []),
  ];
  return (
    <footer className="bch-footer">
      <div className="bch-footer-inner">
        <div className="bch-footer-atas" data-newsletter={KIRIMAN_AKTIF || undefined}>
          <div className="bch-footer-kepala">
            <p className="bch-footer-merek">
              <Logo />
            </p>
            <nav aria-label="Akun Resmi" className="bch-footer-akun">
              <a href={AKUN.instagram} target="_blank" rel="noopener noreferrer">
                <IkonInstagram /> Instagram
              </a>
              <a href={AKUN.threads} target="_blank" rel="noopener noreferrer">
                <span aria-hidden="true">@</span> Threads
              </a>
            </nav>
          </div>
          <nav aria-labelledby="kaki-tentang" className="bch-footer-tautan">
            <p id="kaki-tentang" className="bch-footer-judul">
              Tentang Situs
            </p>
            {tentang.map((h) => (
              <Link key={h.href} href={h.href} prefetch={false}>
                {h.label}
              </Link>
            ))}
            {donasi && <a href={donasi}>Donasi</a>}
          </nav>
          <nav aria-labelledby="kaki-darurat" className="bch-footer-tautan bch-footer-darurat">
            <p id="kaki-darurat" className="bch-footer-judul">
              Nomor Darurat
            </p>
            {DARURAT.map((d) => (
              <a key={d.nomor} href={`tel:${d.nomor}`} aria-label={`${d.nomor} ${d.nama}, telepon`}>
                <b>{d.nomor}</b> {d.nama}
              </a>
            ))}
          </nav>
          <nav aria-labelledby="kaki-kebijakan" className="bch-footer-tautan">
            <p id="kaki-kebijakan" className="bch-footer-judul">
              Kebijakan
            </p>
            <Link href="/privasi" prefetch={false}>
              Privasi
            </Link>
            <Link href="/syarat" prefetch={false}>
              Syarat Penggunaan
            </Link>
            <Link href="/standar-redaksi" prefetch={false}>
              Standar Redaksi
            </Link>
            <Link href="/log-koreksi" prefetch={false}>
              Log Koreksi
            </Link>
            <Link href="/aksesibilitas" prefetch={false}>
              Aksesibilitas
            </Link>
          </nav>
          {KIRIMAN_AKTIF && <FormNewsletter />}
        </div>
        <div className="bch-footer-bawah">
          <p>
            © <TahunIni /> {SITE_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
}
