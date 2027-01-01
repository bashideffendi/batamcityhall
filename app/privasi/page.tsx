import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import AkunResmi from "@/components/site/AkunResmi";
import { modeKiriman } from "@/features/tukang/mode";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Data yang disimpan Barelang.co, kegunaannya, dan cara meminta penghapusannya.",
};

const KEADAAN = {
  basisdata: "Formulir kiriman sedang aktif dan isinya tersimpan di basis data kami.",
  contoh: "Situs ini sedang memakai data contoh. Kiriman hanya disimpan sementara di memori server.",
  mati: "Formulir kiriman belum aktif. Saat ini kami belum menyimpan kiriman apa pun.",
} as const;

/** Selama formulir belum aktif, permintaan hanya bisa lewat akun resmi. */
function CaraMeminta({ mode }: { mode: keyof typeof KEADAAN }) {
  if (mode === "mati")
    return (
      <>
        pesan ke <AkunResmi />
      </>
    );
  return (
    <>
      <Link href="/koreksi?jenis=hapus_data">halaman koreksi</Link> atau pesan ke <AkunResmi />
    </>
  );
}

export default async function Privasi() {
  await connection();
  const mode = modeKiriman();
  return (
    <div className="bch-page bch-baca">
      <h1>Kebijakan Privasi</h1>
      <p className="bch-note">{KEADAAN[mode]}</p>
      <div className="bch-prose">
        <h2>Berlaku untuk Semua Pengunjung</h2>
        <ul>
          <li>Situs ini tidak memasang iklan dan pelacak iklan.</li>
          <li>Warga tidak perlu memiliki akun. Akun hanya dipakai moderator.</li>
          <li>Pilihan tampilan disimpan di peramban, tidak di server kami.</li>
          <li>
            Radar, cuaca, peringatan, dan data gempa diambil server kami dari sumber resminya. Peta gelombang, video
            CCTV, dan citra satelit dimuat langsung dari server sumbernya sehingga server itu menerima alamat IP
            perangkatmu. Citra satelit baru dimuat setelah kamu memilihnya.
          </li>
          <li>
            Tombol “Di Sekitar Saya” di peta meminta lokasi dari peramban. Lokasi itu hanya dipakai di layarmu dan tidak
            dikirim ke server kami.
          </li>
          <li>
            Server yang menjalankan situs ini dapat mencatat log teknis, seperti alamat IP, untuk menjalankan dan
            mengamankan situs.
          </li>
        </ul>

        <h2>Pengirim Rekomendasi Tukang</h2>
        <ul>
          <li>
            Yang disimpan: nama tukang, jenis jasa, area, cara menghubungi tukang, waktu terakhir memakai jasa, cerita,
            kata yang dipilih, kontakmu, dan catatan persetujuanmu beserta waktunya.
          </li>
          <li>
            Kontakmu dipakai untuk memastikan rekomendasi datang dari warga yang berbeda. Kontak itu tidak pernah
            ditampilkan ke publik, dan layar moderator hanya menampilkan versi tersamar.
          </li>
          <li>Cerita, kata yang dipilih, dan bulan pemakaian tampil tanpa nama setelah lolos moderasi.</li>
        </ul>

        <h2>Tukang yang Direkomendasikan</h2>
        <ul>
          <li>Entri baru tampil setelah kami meminta izinmu, dan persetujuannya dicatat beserta tanggalnya.</li>
          <li>Kontakmu hanya tampil bila kamu mengizinkannya.</li>
          <li>Kamu dapat mencabut izin atau meminta entri dihapus kapan saja.</li>
        </ul>

        <h2>Pengirim Koreksi, Laporan, atau Foto Lama</h2>
        <ul>
          <li>Koreksi boleh dikirim tanpa kontak, kecuali permintaan tentang data pribadimu sendiri.</li>
          <li>
            Kontakmu hanya dipakai untuk menghubungimu tentang kiriman itu. Moderator dapat membukanya, publik tidak.
            Setelah kirimannya selesai ditangani, kontaknya dihapus.
          </li>
          <li>
            Kiriman foto lama menyimpan judul, lokasi, perkiraan tahun, cerita, nama untuk kredit, kontakmu, dan izin
            yang kamu berikan. Berkas fotonya belum diterima lewat situs ini, jadi moderator menghubungimu untuk
            memintanya.
          </li>
          <li>
            Setelah kontakmu dihapus, keterangan foto dan izinnya tetap disimpan bersama sebuah kode dari kontakmu. Kode
            itu hanya dipakai untuk mencocokkan permintaan hapus darimu.
          </li>
          <li>
            Tombol “Masih buka?” dan “Laporkan” di Tukang Langganan hanya menyimpan pilihan atau alasan yang kamu tulis,
            tanpa identitasmu.
          </li>
        </ul>

        <h2>Pengirim Tulisan</h2>
        <ul>
          <li>Nama dan kalimat tentang penulis tampil bersama tulisannya.</li>
          <li>Kontaknya hanya dipakai untuk membahas tulisan itu dan tidak ditampilkan.</li>
        </ul>

        <h2>Pelanggan Newsletter</h2>
        <ul>
          <li>Yang disimpan hanya alamat email dan tanggal berlangganan.</li>
          <li>Email hanya dipakai untuk mengirim newsletter Barelang.co. Tidak dijual dan tidak dibagikan.</li>
          <li>
            Untuk berhenti, balas newsletternya atau kirim permintaan lewat <CaraMeminta mode={mode} />, dan alamatmu
            dihapus.
          </li>
        </ul>

        <h2>Menghapus atau Mengoreksi Data</h2>
        <p>
          Kirim permintaan lewat <CaraMeminta mode={mode} /> dan tulis kontak yang dulu kamu pakai supaya kami dapat memastikan data itu milikmu. Bila memakai lebih dari satu kontak, kirim satu
          permintaan untuk tiap kontak. Moderator mengerjakannya secara manual sehingga permintaan tidak langsung
          selesai.
        </p>
        <p>
          Yang dihapus adalah rekomendasi, koreksi yang belum selesai, keterangan foto, dan langganan newsletter dari
          kontak itu. Yang tersisa hanya koreksi lama yang sudah tanpa kontak, serta catatan bahwa pernah ada
          persetujuan dan penghapusan.
        </p>
        <p>
          Foto yang sudah tampil diturunkan dari situs. Salinan yang sudah dipakai orang lain dengan lisensi CC BY 4.0
          tidak dapat kami tarik.
        </p>

        <h2>Lama Penyimpanan</h2>
        <p>
          Data disimpan selama entrinya masih ada atau sampai kamu meminta penghapusan. Kami belum memiliki jadwal
          penghapusan otomatis. Tidak ada data yang dijual atau dibagikan untuk iklan.
        </p>
        <p>
          Cadangan basis data disimpan paling lama 30 hari. Data yang sudah dihapus baru hilang dari cadangan setelah
          masa itu lewat.
        </p>

        <p>Halaman ini akan diperbarui bila cara kerjanya berubah.</p>
      </div>
    </div>
  );
}
