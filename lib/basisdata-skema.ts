// Menyiapkan tabel dari basisdata/. Terpisah dari lib/basisdata.ts supaya halaman dan route tidak ikut membawa pembaca berkasnya.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { BasisData } from "./basisdata";

/** Angka bebas, asal tetap: dua proses yang mulai bersamaan bergantian menyiapkan skema. */
const KUNCI_SKEMA = 20261229;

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
      await q("insert into basisdata_skema (nama) values ($1)", [nama]);
    }
    return baru;
  });
}
