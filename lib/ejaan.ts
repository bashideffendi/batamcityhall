// Ejaan yang lazim diketik, berpasangan dengan bentuk bakunya (pedoman 2.8). Data memakai campuran keduanya
// (nama usaha tetap "Mie", uraian memakai "mi"), jadi setiap pencarian di situs menerima dua-duanya.
export const PASANGAN_EJAAN: readonly (readonly [lama: string, baku: string])[] = [
  ["mie", "mi"],
  ["sop", "sup"],
  ["cafe", "kafe"],
  ["ferry", "feri"],
];

const LAIN = new Map(PASANGAN_EJAAN.flatMap(([lama, baku]) => [[lama, baku] as const, [baku, lama] as const]));

/** Pasangan ejaan satu kata berhuruf kecil: "mie" → "mi", "mi" → "mie". Kata lain: undefined. */
export const ejaanLain = (kata: string) => LAIN.get(kata);
