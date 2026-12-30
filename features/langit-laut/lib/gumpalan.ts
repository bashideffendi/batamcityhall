// Gumpalan pantulan radar: piksel yang bersentuhan (delapan arah) dihitung satu gumpalan. Dipakai BERSAMA oleh hitungan
// hujan per kecamatan (lib/echo.ts) dan citra yang digambar (lib/halus-radar.ts), jadi peta dan kalimatnya tidak berbeda.
//
// Kenapa disaring (pemilik 31 Des 2026: "kenapa cuma noda dikit gini dianggap hujan"). Diuji dengan ±80 penakar hujan
// Singapura di bawah radar yang sama, 504 jam pada 10 sampai 30 Des 2026:
//   - pantulan 1 sampai 3 km² tepat di atas penakar: 2 dari 278 yang penakarnya basah, sama dengan tanpa pantulan;
//   - batas 10 km² menurunkan sebutan hujan yang semua penakarnya kering dari 44% menjadi 27%, sedangkan hujan 1 mm ke
//     atas yang tertangkap hanya turun dari 94% ke 92%.
// Bintik sekecil itu umumnya pantulan bukit, gedung, atau kapal. Akibat yang diterima: hujan yang baru mulai terlambat
// muncul sampai gumpalannya membesar.

/** Gumpalan yang lebih kecil dari ini tidak dihitung hujan dan tidak digambar. Satu piksel citra MSS ±1 km². */
export const GUMPALAN_MIN_KM2 = 10;

/** Tandai (1) piksel berpantulan yang gumpalannya sedikitnya `min` piksel. `ada` berisi 1 di piksel berpantulan. */
export function gumpalanHujan(ada: Uint8Array, w: number, h: number, min = GUMPALAN_MIN_KM2): Uint8Array {
  const hasil = new Uint8Array(w * h);
  const sudah = new Uint8Array(w * h);
  const antre = new Int32Array(w * h);
  for (let awal = 0; awal < w * h; awal++) {
    if (!ada[awal] || sudah[awal]) continue;
    // Telusuri satu gumpalan; seluruh anggotanya berakhir di antre[0..isi).
    let isi = 0;
    antre[isi++] = awal;
    sudah[awal] = 1;
    for (let k = 0; k < isi; k++) {
      const x = antre[k] % w;
      const y = (antre[k] - x) / w;
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
        for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
          const i = yy * w + xx;
          if (!ada[i] || sudah[i]) continue;
          sudah[i] = 1;
          antre[isi++] = i;
        }
    }
    if (isi >= min) for (let k = 0; k < isi; k++) hasil[antre[k]] = 1;
  }
  return hasil;
}
