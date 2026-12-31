// Menyiapkan tabel dari basisdata/. Terpisah dari lib/basisdata.ts supaya halaman dan route tidak ikut membawa pembaca berkasnya.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { BasisData, Kueri } from "./basisdata";
import agenda from "../data/agenda/daftar.json";
import komunitas from "../data/komunitas/daftar.json";

/** Angka bebas, asal tetap: dua proses yang mulai bersamaan bergantian menyiapkan skema. */
const KUNCI_SKEMA = 20261229;

/** Isi awal tabel dari berkas repo, sekali saja saat tabelnya dibuat. Sesudah itu hanya dashboard yang mengubahnya. */
const ISI_AWAL: Record<string, (q: Kueri) => Promise<unknown>> = {
  "002_komunitas.sql": (q) =>
    q(
      `insert into komunitas (id, nama, kegiatan, instagram, logo, terbit)
       select id, nama, kegiatan, instagram, logo, terbit
       from jsonb_to_recordset($1::jsonb) as b(id uuid, nama text, kegiatan text, instagram text, logo text, terbit boolean)`,
      [JSON.stringify(komunitas)],
    ),
  "003_agenda_lengkap.sql": (q) =>
    q(
      `insert into agenda (id, nama, jenis, mulai, selesai, tulisan_tanggal, bulan, jam, lokasi, artis, penyelenggara, harga, tautan, keterangan, tahunan, batal, terbit)
       select id, nama, jenis, mulai, selesai, tulisan_tanggal, bulan, jam, lokasi, artis, penyelenggara, harga, tautan, keterangan, tahunan, batal, terbit
       from jsonb_to_recordset($1::jsonb) as b(id uuid, nama text, jenis text, mulai date, selesai date, tulisan_tanggal text, bulan integer, jam text,
         lokasi text, artis text, penyelenggara text, harga text, tautan text, keterangan text, tahunan boolean, batal boolean, terbit boolean)`,
      [JSON.stringify(agenda)],
    ),
};

/** Menjalankan berkas skema yang belum pernah dijalankan. Aman dipanggil berulang. Mengembalikan nama berkas yang baru. */
export async function siapkanBasisData(
  db: BasisData,
  folder = join(/* turbopackIgnore: true */ process.cwd(), "basisdata"),
): Promise<string[]> {
  const berkas = (await readdir(/* turbopackIgnore: true */ folder)).filter((n) => n.endsWith(".sql")).sort();
  return db.transaksi(async (q) => {
    await q("set local statement_timeout = 0");
    await q("select pg_advisory_xact_lock($1)", [KUNCI_SKEMA]);
    await q(
      "create table if not exists basisdata_skema (nama text primary key, dijalankan timestamptz not null default now())",
    );
    const sudah = new Set((await q<{ nama: string }>("select nama from basisdata_skema")).map((b) => b.nama));
    const baru = berkas.filter((n) => !sudah.has(n));
    for (const nama of baru) {
      await q(await readFile(join(/* turbopackIgnore: true */ folder, nama), "utf8"));
      await ISI_AWAL[nama]?.(q);
      await q("insert into basisdata_skema (nama) values ($1)", [nama]);
    }
    return baru;
  });
}
