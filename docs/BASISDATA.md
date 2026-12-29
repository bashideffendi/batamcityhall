# Basis Data dan Akun Admin

Dashboard `/admin`, Tukang Langganan, koreksi, kiriman foto lama, newsletter, dan Info Loker menyimpan datanya di satu PostgreSQL (versi 14 atau lebih baru). Tanpa basis data, situs tetap jalan dari berkas repo: dashboard tertutup dan formulir warga tampil belum aktif.

## Memasang

1. Buat satu basis data kosong dan satu pengguna yang memilikinya. PostgreSQL cukup menerima sambungan dari server yang sama.
2. Isi `DATABASE_URL` di server situs, saat build **dan** saat jalan: `postgresql://pengguna:kata-sandi@localhost:5432/nama`. Jangan dimasukkan ke repo, karena repo ini publik.
3. Jalankan situs. Tabelnya dibuat sendiri saat server mulai (`instrumentation.ts`).
4. Buat akun admin di server itu, lalu ketik kata sandinya (paling sedikit 12 karakter):

   ```sh
   npm run admin -- tambah nama@contoh.id
   ```

   Perintah yang sama mengganti kata sandi akun yang sudah ada dan mengakhiri semua sesinya. Selain itu ada `hapus <email>` dan `daftar`. Situs tidak punya halaman pendaftaran.

Di server selain Railway, isi juga `TERAPKAN_UBAHAN=1` supaya ubahan data makanan dari dashboard ikut saat build. Langkah itu mengubah berkas di `data/makan/`, jadi build selalu dari salinan repo yang bersih.

Proxy di depan situs (Caddy atau nginx) harus meneruskan `Host` yang asli dan **menimpa** `X-Real-IP` dengan alamat pengunjung. Batas percobaan masuk dan batas kiriman warga dihitung dari header itu; bila kiriman pengunjung diteruskan apa adanya, batasnya bisa dilewati.

Begitu `DATABASE_URL` terisi, formulir Tukang Langganan, koreksi, foto lama, newsletter, dan menu Info Loker ikut terbuka.

## Yang disimpan

Skemanya di `basisdata/`, satu berkas per perubahan, dijalankan berurutan dan sekali saja. Berkas yang sudah pernah jalan tidak diubah; perubahan berikutnya memakai berkas baru (`002_….sql`).

- Tulisan Jurnal beserta riwayat versinya, agenda, lowongan, infografik, foto tempat, serta ubahan data makanan dan food court.
- Gambar unggahan, di tabel `berkas`. Alamatnya di tulisan selalu `/api/konten/gambar/…`, jadi nanti bisa dipindah ke Cloudflare R2 tanpa mengubah tulisan.
- Kiriman warga. Halaman publik hanya membaca view `tukang_publik` dan `rekomendasi_publik`, yang tidak memuat kontak pengirim. Kontak di koreksi dan keterangan foto dikosongkan begitu ditandai selesai.
- Akun admin (kata sandi sebagai hash scrypt) dan sesi masuk (8 jam, hanya sidik kukinya).

## Bila basis data mati

- Halaman publik tetap tampil dengan isi terakhir. Tulisan tidak hilang dan tidak diganti halaman kosong.
- Dashboard tertutup sementara. Tulisan yang sedang disunting tetap di layar dan disimpan lagi sendiri begitu basis datanya kembali. Jangan tutup tabnya.
- Formulir warga menjawab bahwa kiriman gagal disimpan.

Server situs tidak perlu dimulai ulang.

## Cadangan

Semuanya ada di satu basis data, termasuk gambar, jadi cukup satu berkas cadangan:

```sh
pg_dump --format=custom --file=barelang.dump "$DATABASE_URL"
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" barelang.dump
```

Jadwal cadangan harian ke R2 dipasang bersama VPS-nya. Halaman Privasi menjanjikan cadangan disimpan **paling lama 30 hari**, jadi penghapusan cadangan lama dipasang sekaligus. Memulihkan cadangan juga mengembalikan data yang sudah dihapus atas permintaan warga: hapus lagi data dari permintaan yang masuk sesudah cadangan itu dibuat. Kedua perintah ini belum pernah dicoba di repo ini: coba pulihkan sekali ke basis data kosong sebelum situsnya dipakai sungguhan.

## Mencoba di komputer sendiri

- Tes unit memakai PostgreSQL di dalam prosesnya (PGlite), tanpa memasang apa pun. Untuk mengujinya di server sungguhan: `UJI_DATABASE_URL=postgresql://…/uji_store npx vitest run tests/unit/basisdata.test.ts`. **Isi basis data itu dihapus**, jadi namanya wajib diawali `uji`.
- Tes e2e terhadap server yang memakai basis data: `E2E_URL=http://localhost:<port> E2E_ADMIN_EMAIL=… E2E_ADMIN_SANDI=… npx playwright test`.
- Mode contoh (`NEXT_PUBLIC_MODE_CONTOH=1` dan `ADMIN_MODE_CONTOH`) tetap ada dan hanya berlaku bila `DATABASE_URL` kosong.
