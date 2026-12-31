-- Things to Do: satu tabel untuk acara bertanggal dan acara sepanjang tahun. Isi awalnya dari data/agenda/daftar.json,
-- lihat lib/basisdata-skema.ts.
alter table agenda
  alter column mulai drop not null,
  add column tulisan_tanggal text,
  add column bulan integer check (bulan between 1 and 12),
  add column artis text,
  add column tahunan boolean not null default false,
  add column batal boolean not null default false,
  add check (mulai is not null or tahunan);
update agenda set jenis = 'seni' where jenis = 'festival';
update agenda set jenis = 'kota' where jenis = 'lainnya';
