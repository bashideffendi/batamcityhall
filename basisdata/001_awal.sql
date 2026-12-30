-- Skema PostgreSQL Barelang.co: konten dashboard, kiriman warga, dan akun admin. Butuh PostgreSQL 14 atau lebih baru.
--
-- Berkas di folder ini dijalankan berurutan menurut namanya, sekali saja, oleh lib/basisdata-skema.ts. Berkas yang
-- sudah pernah dijalankan tidak boleh diubah: buat berkas baru, misalnya 002_....sql.
--
-- Hanya server situs yang memegang sambungannya, dan peramban tidak pernah berbicara langsung dengan basis data. Yang
-- menjaga akses adalah aksesAdmin() untuk dashboard, dan view *_publik untuk data warga: view menyebut kolomnya satu
-- per satu, jadi kontak perekomendasi tidak mungkin ikut ke halaman publik.

-- ===== Akun admin =====

create table admin_akun (
  email text primary key check (email = lower(email)),
  -- Hasil scrypt beserta garamnya (features/tukang/akun-admin.ts). Kata sandinya sendiri tidak pernah disimpan.
  sandi text not null,
  dibuat timestamptz not null default now()
);

create table admin_sesi (
  -- SHA-256 dari isi kuki, supaya salinan basis data tidak bisa dipakai untuk masuk.
  tanda text primary key,
  email text not null references admin_akun (email) on delete cascade on update cascade,
  kedaluwarsa timestamptz not null
);

-- ===== Jurnal =====

-- Isi tulisan memakai json, bukan jsonb: susunan kuncinya tetap sama persis dengan yang dikirim editor.
create table jurnal (
  id uuid primary key,
  revisi integer not null check (revisi > 0),
  status text not null check (status in ('draf', 'tinjau', 'terjadwal', 'terbit', 'ditarik')),
  terbit_pada timestamptz,
  diperbarui date,
  pernah_terbit boolean not null,
  kerja json not null,
  tayang json,
  dibuat timestamptz not null,
  diubah timestamptz not null,
  check (status not in ('terjadwal', 'terbit') or (tayang is not null and terbit_pada is not null))
);
-- Draf boleh beralamat sama. Yang harus unik adalah alamat yang dibaca atau akan dibaca publik.
create unique index jurnal_alamat_tayang on jurnal ((tayang ->> 'slug')) where tayang is not null;

create table jurnal_versi (
  id uuid primary key,
  urut bigint generated always as identity,
  jurnal_id uuid not null references jurnal (id) on delete cascade,
  jenis text not null check (jenis in ('otomatis', 'terbit', 'jadwal', 'kembali')),
  mulai timestamptz not null,
  pada timestamptz not null,
  isi json not null
);
create index jurnal_versi_urut on jurnal_versi (jurnal_id, urut desc);

-- ===== Konten lain dari dashboard =====

-- Gambar unggahan, disajikan lewat /api/konten/gambar.
create table berkas (
  nama text primary key,
  tipe text not null,
  isi bytea not null,
  dibuat timestamptz not null default now()
);
-- WebP sudah padat, jadi tidak perlu dicoba dipadatkan lagi.
alter table berkas alter column isi set storage external;

create table foto_tempat (
  id uuid primary key,
  tempat_id text not null,
  src text not null,
  w integer not null check (w > 0),
  h integer not null check (h > 0),
  alt text,
  kredit text,
  urut bigint generated always as identity
);

create table agenda (
  id uuid primary key,
  nama text not null,
  jenis text not null,
  mulai date not null,
  selesai date,
  jam text,
  lokasi text not null,
  penyelenggara text,
  harga text,
  tautan text,
  keterangan text,
  terbit boolean not null,
  diubah timestamptz not null default now()
);

create table loker (
  id uuid primary key,
  posisi text not null,
  perusahaan text not null,
  jenis text not null,
  lokasi text not null,
  gaji text,
  syarat text,
  cara_melamar text not null,
  tautan text,
  tanggal date not null,
  batas date,
  terbit boolean not null,
  diubah timestamptz not null default now()
);

create table infografik (
  id uuid primary key,
  slug text not null unique,
  judul text not null,
  ringkasan text not null,
  topik text not null,
  tanggal date not null,
  gambar text not null,
  lebar integer not null check (lebar > 0),
  tinggi integer not null check (tinggi > 0),
  -- Isi infografik dalam teks, untuk pembaca layar.
  deskripsi text not null,
  -- Nama lembaga atau dokumen asal datanya.
  sumber text not null,
  terbit boolean not null,
  diubah timestamptz not null default now()
);

-- Ubahan data makanan dan food court digabung ke data/makan/ saat build (scripts/ubahan-makan.ts).
create table makan_ubahan (
  tempat_id text primary key,
  baru boolean not null,
  data json not null,
  diubah timestamptz not null default now()
);

create table foodcourt_ubahan (
  foodcourt_id text primary key,
  baru boolean not null,
  data json not null,
  diubah timestamptz not null default now()
);

-- ===== Kiriman warga =====

create table newsletter (
  email text primary key check (char_length(email) <= 254),
  dibuat timestamptz not null default now()
);

create table tukang (
  id uuid primary key default gen_random_uuid(),
  -- Pencocok kiriman kedua dan seterusnya: lihat kunciTukang() di features/tukang/aturan.ts.
  kunci text not null unique,
  nama text not null,
  jasa text not null,
  area_kecamatan text[] not null check (cardinality(area_kecamatan) >= 1),
  area_catatan text,
  panggilan boolean not null,
  cara_hubungi text not null,
  status_moderasi text not null default 'menunggu' check (status_moderasi in ('menunggu', 'disetujui', 'ditolak')),
  -- Persetujuan tukangnya. Rinciannya di log_persetujuan.
  izin_tukang_at timestamptz,
  kontak_boleh_tampil boolean not null default false,
  disembunyikan boolean not null default false,
  terakhir_dicek date,
  dibuat_at timestamptz not null default now()
);

create table rekomendasi (
  id uuid primary key default gen_random_uuid(),
  tukang_id uuid not null references tukang (id) on delete cascade,
  cerita text not null,
  tag text[] not null,
  kapan_dipakai text not null check (kapan_dipakai ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  -- Data pribadi. Tidak pernah keluar lewat view, dan layar admin hanya menerima versi tersamar.
  kontak_perekomendasi text not null,
  -- Dasar hitungan "perekomendasi berbeda".
  kontak_hash text not null,
  status_moderasi text not null default 'menunggu' check (status_moderasi in ('menunggu', 'disetujui', 'ditolak')),
  dibuat_at timestamptz not null default now()
);
create index rekomendasi_tukang on rekomendasi (tukang_id);
create index rekomendasi_kontak on rekomendasi (kontak_hash);

-- Sengaja tanpa kontak: baris ini tetap ada setelah data orangnya dihapus.
create table log_persetujuan (
  id bigint generated always as identity primary key,
  subjek text not null check (subjek in ('perekomendasi', 'tukang', 'pengirim_koreksi', 'pengirim_foto')),
  aksi text not null check (aksi in ('setuju', 'cabut', 'hapus')),
  tukang_id uuid references tukang (id) on delete set null,
  rekomendasi_id uuid references rekomendasi (id) on delete set null,
  versi_teks text not null,
  catatan text,
  dicatat_at timestamptz not null default now()
);

create table laporan (
  id uuid primary key default gen_random_uuid(),
  tukang_id uuid not null references tukang (id) on delete cascade,
  jenis text not null check (jenis in ('masih_buka', 'sudah_pindah', 'masalah')),
  alasan text,
  ditinjau boolean not null default false,
  dibuat_at timestamptz not null default now()
);
create index laporan_tukang on laporan (tukang_id);

create table koreksi_data (
  id uuid primary key default gen_random_uuid(),
  jenis text not null,
  -- id di data/places.json, bukan kunci asing: direktori masih berkas JSON.
  tempat_id text,
  tukang_id uuid references tukang (id) on delete set null,
  isi text not null,
  -- Keduanya dikosongkan setelah koreksinya selesai ditangani.
  kontak text,
  kontak_hash text,
  ditinjau boolean not null default false,
  dibuat_at timestamptz not null default now()
);

-- Metadata dan izin saja. Berkas fotonya belum diterima lewat situs.
create table kiriman_foto (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  lokasi text not null,
  perkiraan_tahun text not null,
  cerita text,
  kredit text not null,
  -- Kontak dikosongkan setelah selesai ditangani. Sidiknya tetap, untuk mencocokkan permintaan hapus dari pengirimnya.
  kontak text,
  kontak_hash text not null,
  punya_hak boolean not null check (punya_hak),
  izin_tampil boolean not null check (izin_tampil),
  ditinjau boolean not null default false,
  dibuat_at timestamptz not null default now()
);

-- Syarat tampil di sini harus sama dengan syaratTampil() di features/tukang/aturan.ts. Tesnya membandingkan keduanya.
create view tukang_publik as
select
  t.id,
  t.nama,
  t.jasa,
  t.area_kecamatan,
  t.area_catatan,
  t.panggilan,
  -- Kontak tukang hanya keluar kalau tukangnya mengizinkan.
  case when t.kontak_boleh_tampil then t.cara_hubungi end as cara_hubungi,
  t.terakhir_dicek,
  r.jumlah as jumlah_rekomendasi,
  l.masih_buka,
  l.sudah_pindah
from tukang t
cross join lateral (
  select count(distinct x.kontak_hash)::int as jumlah
  from rekomendasi x
  where x.tukang_id = t.id and x.status_moderasi = 'disetujui'
) r
cross join lateral (
  select
    count(*) filter (where y.jenis = 'masih_buka')::int as masih_buka,
    count(*) filter (where y.jenis = 'sudah_pindah')::int as sudah_pindah
  from laporan y
  where y.tukang_id = t.id
) l
where t.status_moderasi = 'disetujui'
  and t.izin_tukang_at is not null
  and not t.disembunyikan
  and r.jumlah >= 2;

create view rekomendasi_publik as
select r.tukang_id, r.cerita, r.tag, r.kapan_dipakai, r.dibuat_at
from rekomendasi r
join tukang_publik t on t.id = r.tukang_id
where r.status_moderasi = 'disetujui';
