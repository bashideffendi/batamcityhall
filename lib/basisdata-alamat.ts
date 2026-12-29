// Terpisah dari lib/basisdata.ts supaya next.config.ts dan modeKiriman() tidak ikut memuat driver PostgreSQL.

/** Alamat PostgreSQL yang terpasang, atau null. Nilai yang bukan alamat PostgreSQL dianggap belum tersambung. */
export const alamatBasisData = (env: Record<string, string | undefined> = process.env): string | null =>
  env.DATABASE_URL && /^postgres(ql)?:\/\//.test(env.DATABASE_URL) ? env.DATABASE_URL : null;
