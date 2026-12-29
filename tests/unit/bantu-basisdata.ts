// Basis data untuk tes, dengan skema dari basisdata/. Bawaannya PostgreSQL yang berjalan di dalam proses tes (PGlite),
// tanpa server dan tanpa berkas. Isi UJI_DATABASE_URL untuk memakai server PostgreSQL dan driver pg yang sungguhan.
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { Pool } from "pg";
import { basisDataDari, type BasisData, type Kueri } from "@/lib/basisdata";
import { siapkanBasisData } from "@/lib/basisdata-skema";

type BasisDataUji = BasisData & { tutup: () => Promise<void>; skemaBaru: string[] };

export async function basisDataUji(): Promise<BasisDataUji> {
  const { db, tutup } = process.env.UJI_DATABASE_URL
    ? await dariServer(process.env.UJI_DATABASE_URL)
    : await diDalamProses();
  return { ...db, tutup, skemaBaru: await siapkanBasisData(db) };
}

async function diDalamProses() {
  const pg = await PGlite.create();
  // Sama dengan pg: teks tanpa nilai boleh memuat banyak pernyataan.
  const kueri =
    (k: PGlite | Transaction): Kueri =>
    async <T>(teks: string, nilai?: unknown[]) =>
      (nilai ? (await k.query(teks, nilai)).rows : ((await k.exec(teks)).at(-1)?.rows ?? [])) as T[];
  const db: BasisData = { q: kueri(pg), transaksi: (kerja) => pg.transaction((t) => kerja(kueri(t))) };
  return { db, tutup: () => pg.close() };
}

async function dariServer(alamat: string) {
  // Isinya dikosongkan setiap kali, jadi nama basis datanya harus jelas untuk uji.
  if (!new URL(alamat).pathname.startsWith("/uji"))
    throw new Error("Nama basis data UJI_DATABASE_URL harus diawali uji.");
  const pool = new Pool({ connectionString: alamat, max: 5 });
  const db = basisDataDari(pool);
  await db.q("drop schema public cascade; create schema public");
  return { db, tutup: () => pool.end() };
}
