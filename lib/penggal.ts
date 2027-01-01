// Tanda pemenggalan kata Indonesia. Tulisan rata kanan-kiri di layar HP hanya memuat sekitar 38 huruf sebaris, jadi tanpa
// pemenggalan jarak antarkatanya renggang. Peramban belum punya kamus pemenggalan bahasa Indonesia, jadi tandanya (soft
// hyphen) disisipkan di sini: tidak terlihat, dan baru menjadi tanda hubung bila katanya memang terpotong di ujung baris.
const TANDA = "\u00ad";
/** Huruf minimum sebelum dan sesudah tanda. */
const SISA = 3;
// Kata yang seluruhnya huruf kecil saja: nama orang dan tempat, singkatan, dan alamat tidak dipenggal.
const KATA = /(?<![\p{L}\p{N}.@/\-\u00ad])[a-z]{8,}(?![\p{L}\p{N}@/\u00ad]|[.-]\p{L})/gu;
/** ng, ny, sy, dan kh satu bunyi. */
const BUNYI = /ng|ny|sy|kh|[a-z]/g;
const vokal = (b: string) => /^[aiueo]$/.test(b);

function penggalKata(kata: string): string {
  const bunyi = kata.match(BUNYI) ?? [];
  // "berangkat" dan "terakhir": awalan ber-, ter-, dan per- tidak dipotong di tengahnya.
  const awal = /^[btp]er[aiueo]/.test(kata) ? 5 : SISA;
  let hasil = "";
  let letak = 0;
  for (let i = 0; i < bunyi.length; i++) {
    // Satu konsonan di antara dua vokal ikut suku berikutnya; dua atau lebih dipisah setelah yang pertama.
    const sebelumVokal = i > 0 && vokal(bunyi[i - 1]) && !vokal(bunyi[i]) && i + 1 < bunyi.length && vokal(bunyi[i + 1]);
    const antarKonsonan = i > 1 && vokal(bunyi[i - 2]) && !vokal(bunyi[i - 1]) && !vokal(bunyi[i]);
    if ((sebelumVokal || antarKonsonan) && letak >= awal && kata.length - letak >= SISA) hasil += TANDA;
    hasil += bunyi[i];
    letak += bunyi[i].length;
  }
  return hasil;
}

export const penggal = (teks: string) => teks.replace(KATA, penggalKata);
