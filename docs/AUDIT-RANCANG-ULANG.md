# Audit Rancang Ulang Beranda, Desember 2026

Ukuran sebelum dan sesudah untuk fase F0 sampai F5 rancang ulang "Editorial Clean" (brief pemilik, 28 Des 2026). Aturannya ada di `PEDOMAN.md`, blok Rancang ulang.

Cara ukur: Chromium lewat Playwright, ponsel 375 × 812 dan laptop 1366 × 850, tanpa cache. "Sebelum" adalah barelang.co pada 28 Des 2026; "sesudah" adalah build lokal cabang `redesign/editorial-clean` pada 29 Des 2026, jadi waktu muatnya tidak bisa dibandingkan langsung.

| Ukuran | Sebelum | Sesudah | Sasaran |
|---|---|---|---|
| Hari Ini di Batam mulai di (ponsel) | 1.313 px | 488 px | ≤ 500 px |
| Hari Ini di Batam mulai di (laptop) | 856 px | 554 px | ≤ 600 px |
| Tinggi beranda (ponsel) | 5.821 px | 4.710 px | |
| Tinggi beranda (laptop) | 3.926 px | 3.531 px | |
| Unduhan awal (ponsel) | 1.604 KB | 912 KB | ≤ 1 MB |
| Unduhan awal (laptop) | 2.507 KB | 2.023 KB | |
| Ukuran huruf berbeda (ponsel, di luar poster) | 19 | 8 | ≤ 9 |
| Huruf terkecil di halaman | 10 px | 13 px | ≥ 12 px |

Lighthouse ponsel, beranda:

| Skor | Sebelum | Sesudah |
|---|---|---|
| Performance | 99 | 100 |
| Accessibility | 97 | 100 |
| Best Practices | 92 | 96 |
| SEO | 66 | 100 |
| Largest Contentful Paint | 1,8 detik | 1,7 detik |
| Cumulative Layout Shift | 0 | 0 |

Skor SEO 100 hanya di build lokal, yang tidak memakai `SITE_PRATINJAU`. Di situs yang tayang skornya tetap rendah selama `noindex` masih menyala. Halaman tulisan (Nongsa dan Mandat 18 Desember 1829): Performance 96, Accessibility 100, gambar utamanya baru tampil pada 2,8 detik; masuk F7 dan F9.

## F6 sampai F10 (29 Des 2026)

Cara ukur sama. "Sebelum" adalah hasil F0 sampai F5 di tabel atas.

| Ukuran | Sebelum | Sesudah | Sasaran |
|---|---|---|---|
| Unduhan awal beranda (ponsel) | 912 KB | 889 KB | ≤ 1 MB |
| Unduhan awal beranda (laptop) | 2.023 KB | 1.335 KB | < 2 MB |
| Gambar utama tulisan tampil (ponsel, Lighthouse) | 2,8 detik | 2,1–2,3 detik | ≤ 2,5 detik |
| Performance halaman tulisan | 96 | 98–99 | ≥ 95 |

Lighthouse ponsel: beranda 100/100/96/100, tulisan 98/100/100/100, daftar infografik 100/100/100/100. Best Practices beranda 96 karena data gelombang BMKG tidak bisa dimuat dari komputer uji.

Audit otomatis 69 jenis halaman × ponsel dan laptop × terang dan gelap (276 tampilan): tidak ada geser ke samping, teks rata kanan-kiri, gambar tanpa alt, atau halaman tanpa tepat satu H1. Pelanggaran axe yang tersisa hanya jarak penanda yang berdekatan di peta Kampung Tua; semua kampungnya juga ada di daftar di bawah peta. Teks di bawah 12 px yang tersisa hanya di gambar kartu pos dan nomor koridor di lencana Peta Bus (9 sampai 11 px); nomor yang sama ditulis di daftar koridor di bawah peta.

Tautan dalam situs: 7.088 alamat dan 5.933 tautan ke bagian halaman dibuka, tidak ada yang rusak. Dari 12.237 halaman tempat di direktori, tautan di dalamnya diperiksa pada satu dari tiap 40 halaman.

## Temuan F0 dan Keadaannya

- **Hari Ini terkubur** di bawah peta setinggi layar dan tulisan utama. Selesai: peta separuh layar, Hari Ini tepat di bawah menu.
- **Menu 13 butir dan Lainnya.** Selesai: enam kelompok.
- **Kartu Seri Sejarah menuju alamat yang sama.** Selesai: tiap kartu menuju babnya.
- **Judul tulisan utama tampil dua kali** (di peta dan di bawahnya). Selesai: sekali.
- **Poster infografik mengecil sampai tulisannya 4 px.** Selesai: di beranda hanya angka utamanya yang tampil, judulnya teks biasa.
- **Data gagal tampil "Memuat" terus.** Selesai: ditulis Belum ada, dan gelombang dicoba lagi tiap 20 detik.
- **Situs yang tayang meminta mesin pencari tidak mengindeksnya** (`noindex, nofollow` dan `Disallow: /`, karena `SITE_PRATINJAU=1`). Menunggu keputusan pemilik.
- **Unduhan awal laptop 2 MB.** Selesai di F9: 1.335 KB.

Uji penuh juga menemukan celah lama: judul tulisan dari dashboard dengan kata yang lebih lebar dari layar membuat beranda bisa digeser ke samping di ponsel. Sudah ditutup dan dijaga tes.
