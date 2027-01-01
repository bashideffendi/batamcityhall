import type { Metadata } from "next";
import { LIPUTAN, RUBRIK } from "@/lib/rubrik";
import { AKUN, SITE_NAME } from "@/lib/site";
import "./kirim-tulisan.css";

export const metadata: Metadata = {
  title: "Kirim Tulisan",
  description: `${SITE_NAME} menerima tulisan warga tentang Batam. Rubrik, syarat, dan cara mengirimnya.`,
};

// Berita ditulis redaksi sendiri. Opini di depan karena paling terbuka untuk penulis luar.
const MENERIMA = [...RUBRIK.filter((r) => r.kelompok === "opini"), ...LIPUTAN];
const luar = { target: "_blank", rel: "noopener noreferrer" };

export default function KirimTulisan() {
  return (
    <div className="bch-page kt">
      <header className="kt-kepala">
        <div>
          <h1>Kirim Tulisan</h1>
          <p className="bch-lede">
            {SITE_NAME} menerima tulisan warga tentang Batam: pendapat, cerita, kenangan, dan pengetahuan tentang kota
            ini.
          </p>
        </div>
        <p className="kt-tombol">
          <a className="bch-btn" href={AKUN.pesan} {...luar}>
            Kirim lewat Instagram
          </a>
          <a className="bch-btn" data-variant="ghost" href={AKUN.threads} {...luar}>
            Kirim lewat Threads
          </a>
        </p>
      </header>

      <section aria-labelledby="kt-rubrik">
        <h2 id="kt-rubrik" className="bch-judul-seksi">
          Rubrik yang Menerima Tulisan
        </h2>
        <ul className="kt-rubrik">
          {MENERIMA.map((r) => (
            <li key={r.id}>
              <b>{r.nama}</b>
              <span>{r.ket}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="kt-aturan">
        <section aria-labelledby="kt-syarat">
          <h2 id="kt-syarat" className="bch-judul-seksi">
            Syarat Tulisan
          </h2>
          <ul>
            <li>Tentang Batam, atau tentang orang Batam di mana pun.</li>
            <li>Panjangnya 600 sampai 1.200 kata.</li>
            <li>Karya sendiri dan belum pernah terbit.</li>
            <li>Fakta dan angka disertai asalnya, supaya bisa diperiksa redaksi.</li>
            <li>Foto, bila ada, milik sendiri atau sudah diizinkan pemiliknya.</li>
          </ul>
        </section>
        <section aria-labelledby="kt-cara">
          <h2 id="kt-cara" className="bch-judul-seksi">
            Cara Mengirim
          </h2>
          <ol>
            <li>Simpan tulisannya di Google Docs, lalu buka aksesnya untuk siapa saja yang punya tautan.</li>
            <li>Kirim tautannya lewat pesan ke {AKUN.nama}.</li>
            <li>
              Sertakan nama, rubrik yang dituju, dan satu kalimat tentang penulisnya. KTP dan nomor rekening tidak perlu.
            </li>
            <li>Lampirkan foto bila ada, beserta nama pemotretnya.</li>
          </ol>
        </section>
        <section aria-labelledby="kt-sesudah">
          <h2 id="kt-sesudah" className="bch-judul-seksi">
            Setelah Dikirim
          </h2>
          <ul>
            <li>Redaksi membaca semua kiriman, tetapi tidak semuanya terbit.</li>
            <li>Judul dan ejaan bisa disunting. Perubahan isi dibicarakan dulu dengan penulisnya.</li>
            <li>Tulisan terbit atas nama penulis, dan hak ciptanya tetap milik penulis.</li>
            <li>Bila dalam 14 hari tidak ada kabar, tulisannya boleh dikirim ke tempat lain.</li>
            <li>Saat ini belum ada honor.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
