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

## Temuan F0 dan Keadaannya

- **Hari Ini terkubur** di bawah peta setinggi layar dan tulisan utama. Selesai: peta separuh layar, Hari Ini tepat di bawah menu.
- **Menu 13 butir dan Lainnya.** Selesai: enam kelompok.
- **Kartu Seri Sejarah menuju alamat yang sama.** Selesai: tiap kartu menuju babnya.
- **Judul tulisan utama tampil dua kali** (di peta dan di bawahnya). Selesai: sekali.
- **Poster infografik mengecil sampai tulisannya 4 px.** Selesai: di beranda hanya angka utamanya yang tampil, judulnya teks biasa.
- **Data gagal tampil "Memuat" terus.** Selesai: ditulis Belum ada, dan gelombang dicoba lagi tiap 20 detik.
- **Situs yang tayang meminta mesin pencari tidak mengindeksnya** (`noindex, nofollow` dan `Disallow: /`, karena `SITE_PRATINJAU=1`). Menunggu keputusan pemilik.
- **Unduhan awal laptop masih 2 MB**, terutama gambar peta sampul dan ubinnya. Masuk F9.
