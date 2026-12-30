-- Halaman Komunitas. Isi awalnya dari data/komunitas/daftar.json, lihat lib/basisdata-skema.ts.
create table komunitas (
  id uuid primary key,
  nama text not null,
  kegiatan text not null,
  instagram text not null,
  logo text,
  terbit boolean not null,
  diubah timestamptz not null default now()
);
