const JEDA_COBA_LAGI_MS = 30_000;

/**
 * Dijalankan Next sekali saat server mulai. Tabel yang belum ada dibuat di sini, jadi tidak ada langkah tambahan saat
 * memasang versi baru. Build tidak menyentuh basis data. Bila basis data belum terjangkau, misalnya karena baru menyala
 * bersama servernya, situs tetap jalan dan penyiapannya dicoba lagi.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { ambilBasisData } = await import("@/lib/basisdata");
  const { siapkanBasisData } = await import("@/lib/basisdata-skema");
  const db = ambilBasisData();
  if (!db) return;
  const siapkan = async () => {
    try {
      const baru = await siapkanBasisData(db);
      if (baru.length) console.log(`Basis data disiapkan: ${baru.join(", ")}`);
    } catch (e) {
      console.error("Basis data belum bisa disiapkan:", e instanceof Error ? e.message : "galat tidak dikenal");
      setTimeout(siapkan, JEDA_COBA_LAGI_MS).unref();
    }
  };
  await siapkan();
}
