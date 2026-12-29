// Sambungan PostgreSQL. Hanya di server. Store memakai antarmuka BasisData, bukan pg langsung, supaya kueri yang sama
// bisa diuji di PostgreSQL yang berjalan di dalam tes (tests/unit/bantu-basisdata.ts).
import { Pool, type PoolClient } from "pg";
import { alamatBasisData } from "./basisdata-alamat";

type Env = Record<string, string | undefined>;

/** Tanpa `nilai`, satu teks boleh memuat banyak pernyataan. */
export type Kueri = <T = Record<string, unknown>>(teks: string, nilai?: unknown[]) => Promise<T[]>;

export interface BasisData {
  q: Kueri;
  /** Semua kueri di dalamnya berhasil bersama atau batal bersama. */
  transaksi<T>(kerja: (q: Kueri) => Promise<T>): Promise<T>;
}

/** Kode galat PostgreSQL, misalnya 23505 untuk isian yang harus unik. */
export const kodeGalat = (e: unknown): string | undefined => (e as { code?: string } | null)?.code;

/** Id yang bukan UUID ditolak PostgreSQL sebagai galat kueri, padahal artinya sama: barisnya tidak ada. Periksa dulu di sini. */
export const idSah = (id: string): boolean => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

// PostgreSQL menolak karakter nol di dalam teks. Karakter itu tidak pernah terlihat, jadi dibuang saja.
const tanpaNol = (v: unknown) => (typeof v === "string" ? v.replaceAll("\0", "") : v);

function kueri(k: Pool | PoolClient): Kueri {
  return async <T>(teks: string, nilai?: unknown[]) => {
    const h = await k.query(teks, nilai?.map(tanpaNol));
    // Untuk banyak pernyataan sekaligus, pg mengembalikan satu hasil per pernyataan.
    return ((Array.isArray(h) ? h.at(-1) : h)?.rows ?? []) as T[];
  };
}

export function basisDataDari(pool: Pool): BasisData {
  return {
    q: kueri(pool),
    async transaksi(kerja) {
      const k = await pool.connect();
      let rusak = false;
      try {
        await k.query("begin");
        const hasil = await kerja(kueri(k));
        await k.query("commit");
        return hasil;
      } catch (e) {
        await k.query("rollback").catch(() => {
          rusak = true;
        });
        throw e;
      } finally {
        // Sambungan yang tidak bisa dibatalkan transaksinya dibuang, bukan dikembalikan.
        k.release(rusak);
      }
    },
  };
}

function buatPool(alamat: string): Pool {
  const pool = new Pool({
    connectionString: alamat,
    // Build memakai banyak proses sekaligus, masing-masing dengan kumpulannya sendiri. PostgreSQL bawaannya menerima 100.
    max: process.env.NEXT_PHASE === "phase-production-build" ? 1 : 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 15_000,
    // Proses build dan skrip boleh selesai tanpa menunggu sambungan yang menganggur.
    allowExitOnIdle: true,
  });
  // Tanpa pendengar ini, PostgreSQL yang dimulai ulang akan mematikan server situs.
  pool.on("error", (e) => console.error("Sambungan basis data terputus:", e.message));
  return pool;
}

type GlobalPool = typeof globalThis & { __bchPool?: { alamat: string; db: BasisData } };

/** Satu kumpulan sambungan untuk seluruh proses. Route dan halaman bisa dibundel terpisah, jadi disimpan di globalThis. */
export function ambilBasisData(env: Env = process.env): BasisData | null {
  const alamat = alamatBasisData(env);
  if (!alamat) return null;
  const g = globalThis as GlobalPool;
  if (g.__bchPool?.alamat !== alamat) g.__bchPool = { alamat, db: basisDataDari(buatPool(alamat)) };
  return g.__bchPool.db;
}
