// Infografik di repo: poster jadi di public/grafis/infografik, dibuat dari tulisan yang sudah diperiksa. Infografik
// unggahan dashboard digabung lewat features/konten/baca.ts.

import type { Topik } from "@/features/jurnal/rubrik";

export type Infografik = {
  slug: string;
  judul: string;
  ringkasan: string;
  /** Salah satu TOPIK di features/jurnal/rubrik.ts. */
  topik: Topik;
  /** YYYY-MM-DD */
  tanggal: string;
  penulis: string;
  /** `deskripsi` adalah isi infografik dalam teks, untuk pembaca layar. */
  gambar: {
    src: string;
    w: number;
    h: number;
    deskripsi: string;
    /** Gambar persegi yang mewakilinya di kartu dan menu. Tanpa ini posternya diperkecil utuh, tidak dipotong. */
    sampul?: string;
  };
  /** Asal data. */
  sumber?: string;
  /** Halaman tempat datanya lengkap. */
  terkait?: { href: string; teks: string };
};

const REDAKSI = "Redaksi Barelang.co";

export const INFOGRAFIK_REPO: Infografik[] = [
  {
    slug: "teh-teh-peng-teh-o-peng",
    judul: "Teh, Teh Peng, atau Teh-O-Peng?",
    ringkasan:
      "Tiga sebutan yang mirip di kedai kopi Singapura, tiga isi gelas yang berbeda. Yang terakhir di Batam dikenal sebagai teh obeng.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/teh-o-peng.webp",
      w: 1080,
      h: 3574,
      sampul: "/grafis/infografik/teh-o-peng-sampul.webp",
      deskripsi: `Tiga gelas di kedai kopi Singapura
Teh: pakai susu, tanpa es.
Teh peng: pakai susu, pakai es.
Teh-o-peng: tanpa susu, pakai es.

Dari mana nama teh obeng
Teh, o (hitam), dan peng (es) menjadi teh obeng. Menurut Suara Batam, sebutan Hokkien itu dibawa penjaja minuman Tionghoa dari Singapura. Di lidah orang Melayu, o-peng lama-kelamaan menjadi obeng.

Cerita yang lain
Konon, dulu penjual memasukkan es yang berlubang di tengah ke gelas dengan obeng sungguhan. Suara Batam mencatatnya sambil mengakui bahwa kedengarannya aneh.

Kami belum menemukan kajian bahasa yang memastikan asal nama ini.`,
    },
    sumber: "Remember Singapore (2011) dan Suara Batam (2021)",
  },
];
