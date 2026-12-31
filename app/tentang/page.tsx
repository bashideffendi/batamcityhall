import type { Metadata } from "next";
import AkunResmi from "@/components/site/AkunResmi";
import { KIRIMAN_AKTIF } from "@/lib/site";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tentang Barelang.co",
  description: "Situs informasi kota yang dibuat secara independen oleh warga Batam.",
};

export default function Tentang() {
  return (
    <div className="bch-page bch-baca">
      <h1>Tentang Barelang.co</h1>
      <div className="bch-prose">
        <p>
          Barelang.co adalah situs informasi kota, dibuat secara independen oleh warga Batam untuk kota yang kami
          tinggali. Isinya cuaca dan laut, tempat makan, transportasi, cerita kota, dan direktori layanan.
        </p>
        <p>Kami tidak memasang iklan, tidak memakai pelacak, dan tidak menerima bayaran untuk mencantumkan tempat.</p>
        <p>
          Kami menghimpun data dari sumber terbuka dan pengamatan warga, lalu memperbaruinya secara berkala. Lokasi yang masih
          perkiraan diberi tanda di peta.
        </p>
        <p>
          Cara kami memilih, memeriksa, dan memperbaiki isi dijelaskan di{" "}
          <Link href="/standar-redaksi">Standar Redaksi</Link>. Perbaikan atas fakta penting dicatat di{" "}
          <Link href="/log-koreksi">Log Koreksi</Link>.
        </p>
        <h2 id="kontak">Kontak</h2>
        <p>
          Pertanyaan, kabar, hak jawab, dan koreksi dikirim lewat pesan ke <AkunResmi />.
          {KIRIMAN_AKTIF && (
            <>
              {" "}
              Data tempat yang keliru juga bisa dilaporkan lewat <Link href="/koreksi">Kirim Koreksi</Link>.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
