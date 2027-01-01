// Jadwal tayang tulisan dan infografik yang disimpan di repo. Isinya boleh disiapkan jauh hari, dan tidak tampil di
// halaman mana pun sebelum waktunya. Dibaca juga next.config.ts, jadi tanpa alias "@/".

type Berjadwal = {
  /** YYYY-MM-DD */
  tanggal: string;
  /** Waktu tayang lengkap dengan zona. Kosong berarti pukul 00.00 WIB pada tanggalnya. */
  waktu?: string;
};

export const repoTayang = <T extends Berjadwal>(daftar: T[], kini: Date): T[] =>
  daftar.filter((x) => Date.parse(x.waktu ?? `${x.tanggal}T00:00:00+07:00`) <= kini.getTime());
