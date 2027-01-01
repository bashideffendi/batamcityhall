// Kata yang diketik warga, dan kata yang dipakai situs untuk hal yang sama (pemilik 1 Jan 2027: "harus sama ya
// tulisannya"). Dipakai semua kotak cari tempat: /cari, Direktori, halaman kategori, dan peta beranda.
// Tanpa React dan tanpa data, supaya bisa dites langsung.
import { ejaanLain } from "./ejaan";

/**
 * Kiri: yang diketik, dipisah koma. Kanan: kata di nama atau jenis tempat, dipisah koma, yang paling tepat lebih dulu.
 * Tiap kata di kanan dijaga tests/unit/kata-dicari.test.ts supaya selalu menemukan tempat di data.
 */
const KATA_SAMA: [diketik: string, dipakai: string][] = [
  ["potong rambut, cukur rambut, gunting rambut, tukang cukur, cukur, tukang pangkas, barber, barbershop, creambath", "pangkas rambut"],
  ["babershop, barber shop", "barbershop, pangkas rambut"],
  ["cuci baju, cuci pakaian, cuci kiloan, laundry, laundri, londri, setrika, dry clean", "binatu"],
  ["cuci mobil, cuci motor, cucian mobil, cucian motor, car wash, doorsmeer, steam motor", "cuci kendaraan, bengkel"],
  ["ganti oli, servis motor, servis mobil, service motor, service mobil, montir", "bengkel"],
  ["tambal ban, ganti ban, ban bocor", "toko ban, bengkel"],
  ["foto copy, fotocopy, photocopy, potokopi, print, ngeprint, cetak, jilid", "fotokopi"],
  ["gym, fitness, fitnes, ngegym, tempat gym", "pusat kebugaran"],
  ["badminton, bulutangkis", "bulu tangkis"],
  ["berenang, kolam berenang", "renang"],
  ["sepakbola, minisoccer, mini soccer", "sepak bola"],
  ["billiard, bilyard, bilyar, billiar", "biliar"],
  ["sakit gigi, cabut gigi, tambal gigi, pasang behel, behel, scaling gigi", "klinik gigi"],
  ["kacamata, kaca mata, softlens, periksa mata", "optik"],
  ["apotik, beli obat, toko obat, farmasi", "apotek"],
  ["khitan, khitanan, sunatan", "sunat"],
  ["melahirkan, lahiran, bersalin", "bidan, rumah sakit ibu"],
  ["pijit, tukang urut, tukang pijat, massage, refleksi", "pijat"],
  ["permak, vermak, jahit, jahit baju, tukang jahit", "penjahit"],
  ["duplikat kunci, kunci duplikat, bikin kunci, ahli kunci, kunci hilang", "tukang kunci"],
  ["kirim paket, kirim barang, kurir", "ekspedisi, kantor pos"],
  ["cuci ac, service ac, ac rusak, isi freon", "servis ac"],
  ["servis hp, service hp, hp rusak, ganti lcd", "toko ponsel, servis elektronik"],
  ["servis laptop, service laptop, servis komputer, servis tv, tv rusak, servis kulkas, kulkas rusak, servis mesin cuci, mesin cuci rusak", "servis elektronik"],
  ["beli hp, hp, handphone, konter, konter hp, smartphone", "ponsel"],
  ["bensin, isi bensin, pertamax, pom, solar", "spbu"],
  ["cas mobil listrik, charger mobil listrik, charging station", "spklu"],
  ["rental mobil, travel", "sewa mobil"],
  ["tarik tunai, ambil uang", "atm"],
  ["tukar duit, tukar dolar, tukar ringgit, tukar valas, money changer", "penukaran valuta"],
  ["bikin paspor, buat paspor, perpanjang paspor", "imigrasi"],
  ["bikin ktp, buat ktp, akta lahir, akta kelahiran, kartu keluarga", "dukcapil"],
  ["pajak motor, pajak mobil, bayar pajak motor, balik nama", "samsat"],
  ["nongkrong, tempat nongkrong, tempat ngopi, ngopi", "coffee shop, kafe, kopitiam"],
  ["kosan, kost, kostan, ngekos, kontrakan", "kos"],
  ["les, les privat, tempat les, bimbel", "bimbingan belajar"],
  ["daycare, titip anak, tempat penitipan anak", "penitipan anak"],
  ["paud, tk, playgroup", "tk dan paud"],
  ["kampus, kuliah, universitas", "universitas, politeknik, perguruan tinggi"],
  ["vet, klinik hewan, vaksin kucing, grooming, grooming kucing", "dokter hewan, perawatan hewan"],
  ["petshop, pet shop, makanan kucing, pakan kucing", "hewan peliharaan"],
  ["gas, elpiji, lpg, tabung gas, gas melon", "gas elpiji"],
  ["toko bangunan, bahan bangunan, material bangunan, semen", "bahan bangunan, perabot dan bangunan"],
  ["furnitur, furniture, lemari, kasur, sofa", "mebel, perabot"],
  ["baju, kaos, beli baju", "pakaian"],
  ["makeup, skincare, kosmetik", "kosmetik, kecantikan"],
  ["vape, vapor, rokok elektrik", "rokok elektrik"],
  ["nonton, nonton film, xxi, cinema", "bioskop"],
  ["ktv, karaokean", "karaoke"],
  ["swalayan, supermarket", "pasar swalayan"],
  ["kuburan, makam, kober", "pemakaman, makam"],
  ["mushola, musholla, mushalla, musolla, surau, langgar", "musala"],
  ["mesjid, tempat salat, tempat sholat", "masjid"],
  ["vihara", "wihara"],
  ["klenteng", "kelenteng"],
  ["pengacara, lawyer, advokat", "bantuan hukum, advokat"],
  ["foto studio, studio foto, fotografer, foto wisuda, prewedding, pas foto", "foto dan acara"],
  ["tukang bangunan, tukang listrik, tukang ledeng, renovasi, cleaning service, bersih rumah", "tukang dan kebersihan"],
  ["tiket pesawat, agen travel, travel agent", "perjalanan dan sewa mobil"],
  ["mancing, pancing, pemancingan", "memancing"],
  ["oleholeh, buah tangan, kue lapis", "oleh-oleh, bakery"],
  ["makanan laut, kepiting, gonggong", "seafood"],
  ["nasi padang, rumah makan padang, masakan padang", "makanan padang"],
  ["steak, steik", "western dan steak"],
  ["restoran jepang, masakan jepang, sushi, ramen", "makanan jepang"],
  ["restoran korea, masakan korea, korean food", "makanan korea"],
  ["es krim, eskrim, gelato", "ice cream"],
  ["roti, toko roti, toko kue, kue ulang tahun", "bakery"],
  ["ojek, ojol, pangkalan ojek", "ojek"],
  ["pemadam, kebakaran", "pemadam kebakaran"],
];

const rapikan = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const pecah = (s: string) => rapikan(s).split(" ").filter(Boolean);

const SAMA = KATA_SAMA.flatMap(([kiri, kanan]) => {
  const dipakai = kanan.split(",").map((s) => s.trim());
  return kiri.split(",").map((s) => ({ diketik: pecah(s), dipakai }));
  // Frasa yang lebih panjang diperiksa dulu, supaya "cuci mobil" tidak dianggap "cuci".
}).sort((a, b) => b.diketik.length - a.diketik.length);

/** Semua kata di sebelah kanan, untuk tes. */
export const KATA_DIPAKAI = [...new Set(SAMA.flatMap((s) => s.dipakai))];

/** Kata yang tidak menyempitkan pencarian: "barbershop terdekat", "potong rambut di Nagoya". */
const PENGISI = new Set(
  "di ke yang dan untuk buat cari nyari mau tempat lokasi alamat dekat terdekat sekitar sini murah termurah bagus terbaik enak batam kota".split(" "),
);

/**
 * Kata yang dicari, ditambah padanannya. Kata lain di sekitarnya tetap: "potong rambut nagoya" menjadi
 * ["potong rambut nagoya", "pangkas rambut nagoya"]. Kata terakhir boleh belum selesai diketik, asal sudah tiga huruf.
 * Dengan `longgar`, frasa yang baru diketik kata pertamanya juga dikenali ("potong").
 */
export function varianKata(q: string, longgar = false): string[] {
  const kata = pecah(q);
  const hasil = [q.trim()];
  for (let i = 0; i < kata.length; i++) {
    const cocok = SAMA.filter(({ diketik }) => {
      const sisa = kata.slice(i, i + diketik.length);
      const diUjung = i + sisa.length === kata.length;
      if (sisa.length < diketik.length && !(longgar && diUjung)) return false;
      return sisa.every((k, n) => {
        if (k === diketik[n]) return true;
        const terakhir = diUjung && n === sisa.length - 1;
        // Satu kata pendek belum cukup menebak: "ban" bukan "bangunan".
        return terakhir && k.length >= (diketik.length > 1 ? 3 : 4) && diketik[n].startsWith(k);
      });
    });
    if (!cocok.length) continue;
    const pas = cocok.filter((s) => s.diketik.every((k, n) => kata[i + n] === k));
    // Frasa yang sudah lengkap menang atas tebakan, dan yang terpanjang menang atas yang pendek.
    const dipakai = pas.length ? pas.filter((s) => s.diketik.length === pas[0].diketik.length) : cocok;
    for (const s of dipakai) {
      for (const d of s.dipakai) hasil.push([...kata.slice(0, i), d, ...kata.slice(i + s.diketik.length)].join(" "));
    }
    i += (pas[0] ?? cocok[0]).diketik.length - 1;
  }
  return [...new Set(hasil)];
}

/** Tanpa kata pengisi. Sama dengan aslinya bila semua katanya pengisi ("tempat makan" tetap punya "makan"). */
function tanpaPengisi(q: string): string {
  const sisa = pecah(q).filter((k) => !PENGISI.has(k));
  return sisa.length ? sisa.join(" ") : q.trim();
}

/** Beda paling banyak `maks` huruf: kurang, lebih, tertukar, atau salah satu huruf. */
function dekat(a: string, b: string, maks: number): number | undefined {
  if (Math.abs(a.length - b.length) > maks) return undefined;
  let lalu: number[] = [];
  let kini = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const baru = [i];
    for (let j = 1; j <= b.length; j++) {
      const ganti = a[i - 1] === b[j - 1] ? 0 : 1;
      baru[j] = Math.min(kini[j] + 1, baru[j - 1] + 1, kini[j - 1] + ganti);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) baru[j] = Math.min(baru[j], lalu[j - 2] + 1);
    }
    if (Math.min(...baru) > maks) return undefined;
    lalu = kini;
    kini = baru;
  }
  return kini[b.length] <= maks ? kini[b.length] : undefined;
}

export type Kosakata = Map<string, number>;

/** Kata yang dikenal situs beserta seringnya, dari nama dan jenis tempat, ditambah kata yang diketik warga. */
export function susunKosakata(teks: Iterable<string>): Kosakata {
  const isi: Kosakata = new Map();
  for (const t of teks) for (const k of pecah(t)) if (k.length > 3 && !/\d/.test(k)) isi.set(k, (isi.get(k) ?? 0) + 1);
  for (const { diketik } of SAMA) for (const k of diketik) if (k.length > 3) isi.set(k, (isi.get(k) ?? 0) + 50);
  return isi;
}

/** Salah ketik dibetulkan ke kata terdekat yang dikenal. undefined bila tidak ada yang perlu atau bisa dibetulkan. */
export function betulkan(q: string, kosakata: Kosakata): string | undefined {
  let berubah = false;
  const semua = [...kosakata.keys()];
  const kata = pecah(q).map((k) => {
    if (k.length < 5 || /\d/.test(k) || ejaanLain(k) || semua.some((v) => v.startsWith(k))) return k;
    const maks = k.length >= 7 ? 2 : 1;
    let terbaik: { v: string; n: number } | undefined;
    for (const v of semua) {
      // Huruf pertama jarang salah ketik, dan syarat ini mencegah tebakan yang jauh.
      if (v[0] !== k[0]) continue;
      const jarak = dekat(k, v, maks);
      if (jarak === undefined) continue;
      const n = jarak * 1e6 - (kosakata.get(v) ?? 0);
      if (!terbaik || n < terbaik.n) terbaik = { v, n };
    }
    if (!terbaik) return k;
    berubah = true;
    return terbaik.v;
  });
  return berubah ? kata.join(" ") : undefined;
}

/**
 * Mencari bertahap sampai ada hasil: kata asli dan padanannya, tanpa kata pengisi, frasa yang belum selesai, lalu salah
 * ketik. `untuk` terisi bila yang dicari akhirnya bukan yang diketik karena salah ketik.
 */
export function cariBertahap<T>(
  q: string,
  cari: (varian: string[]) => T,
  ada: (hasil: T) => boolean,
  kosakata: () => Kosakata,
): { hasil: T; untuk?: string } {
  const pertama = cari(varianKata(q));
  if (ada(pertama)) return { hasil: pertama };
  const inti = tanpaPengisi(q);
  for (const varian of [varianKata(inti), varianKata(inti, true)]) {
    const hasil = cari(varian);
    if (ada(hasil)) return { hasil };
  }
  const betul = betulkan(inti, kosakata());
  if (betul) {
    const hasil = cari(varianKata(betul));
    if (ada(hasil)) return { hasil, untuk: betul };
  }
  return { hasil: pertama };
}
