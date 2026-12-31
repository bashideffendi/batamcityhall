// Penyimpanan konten di PostgreSQL. Perilakunya harus sama dengan storeContoh(): tests/unit/basisdata.test.ts
// menjalankan tes yang sama terhadap keduanya. Skemanya di basisdata/.
import { randomUUID } from "node:crypto";
import { idSah, kodeGalat, type BasisData, type Kueri } from "@/lib/basisdata";
import { kapanWib, type BarisJurnal, type VersiJurnal } from "./jurnal";
import {
  AWALAN_BERKAS,
  GalatRevisi,
  GalatSlugGanda,
  urutAgenda,
  urutNama,
  type BarisAgenda,
  type BarisFoto,
  type BarisInfografik,
  type BarisKomunitas,
  type BarisLoker,
  type KontenStore,
} from "./store";
import type { BarisUbahan, BarisUbahanFoodCourt } from "./ubahan";

/** Kolom bertipe date dibaca sebagai teks: driver mengubahnya menjadi waktu setempat server, dan tanggalnya bisa bergeser. */
const TANGGAL = new Set(["mulai", "selesai", "tanggal", "batas", "diperbarui"]);
const KOLOM = {
  agenda: [
    "nama",
    "jenis",
    "mulai",
    "selesai",
    "tulisan_tanggal",
    "bulan",
    "jam",
    "lokasi",
    "artis",
    "penyelenggara",
    "harga",
    "tautan",
    "keterangan",
    "tahunan",
    "batal",
    "terbit",
  ],
  komunitas: ["nama", "kegiatan", "instagram", "logo", "terbit"],
  loker: [
    "posisi",
    "perusahaan",
    "jenis",
    "lokasi",
    "gaji",
    "syarat",
    "cara_melamar",
    "tautan",
    "tanggal",
    "batas",
    "terbit",
  ],
  infografik: ["slug", "judul", "ringkasan", "topik", "tanggal", "gambar", "lebar", "tinggi", "deskripsi", "sumber", "terbit"],
} as const;
type Tabel = keyof typeof KOLOM;

const kolomBaca = (tabel: Tabel) =>
  ["id", ...KOLOM[tabel].map((k) => (TANGGAL.has(k) ? `${k}::text as ${k}` : k))].join(", ");

const KOLOM_JURNAL =
  "id, revisi, status, terbit_pada, diperbarui::text as diperbarui, pernah_terbit, kerja, tayang, dibuat, diubah";
type BacaJurnal = Omit<BarisJurnal, "terbit_pada" | "dibuat" | "diubah"> & {
  terbit_pada: Date | null;
  dibuat: Date;
  diubah: Date;
};
const keJurnal = (b: BacaJurnal): BarisJurnal => ({
  ...b,
  terbit_pada: b.terbit_pada && kapanWib(b.terbit_pada),
  dibuat: kapanWib(b.dibuat),
  diubah: kapanWib(b.diubah),
});

const KOLOM_VERSI = "id, jurnal_id, jenis, mulai, pada, isi";
type BacaVersi = Omit<VersiJurnal, "mulai" | "pada"> & { mulai: Date; pada: Date };
const keVersi = (v: BacaVersi): VersiJurnal => ({ ...v, mulai: kapanWib(v.mulai), pada: kapanWib(v.pada) });

/** 23505: isian yang harus unik sudah dipakai. Di tabel jurnal dan infografik itu selalu alamatnya. */
async function periksaSlug<T>(kerja: Promise<T>): Promise<T> {
  try {
    return await kerja;
  } catch (e) {
    throw kodeGalat(e) === "23505" ? new GalatSlugGanda() : e;
  }
}

async function simpanBaris(q: Kueri, b: BarisJurnal, dasar: number | null) {
  const nilai = [
    b.id,
    b.revisi,
    b.status,
    b.terbit_pada,
    b.diperbarui,
    b.pernah_terbit,
    JSON.stringify(b.kerja),
    b.tayang && JSON.stringify(b.tayang),
    b.dibuat,
    b.diubah,
  ];
  const tersimpan =
    dasar === null
      ? await q(
          `insert into jurnal (id, revisi, status, terbit_pada, diperbarui, pernah_terbit, kerja, tayang, dibuat, diubah)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           on conflict (id) do nothing returning id`,
          nilai,
        )
      : // Syarat revisi diperiksa oleh pernyataan yang sama dengan penyimpanannya, jadi dua simpanan bersamaan tidak bisa sama-sama lolos.
        await q(
          `update jurnal set revisi = $2, status = $3, terbit_pada = $4, diperbarui = $5, pernah_terbit = $6, kerja = $7,
             tayang = $8, dibuat = $9, diubah = $10
           where id = $1 and revisi = $11 returning id`,
          [...nilai, dasar],
        );
  if (!tersimpan.length) {
    const [kini] = await q<{ revisi: number }>("select revisi from jurnal where id = $1", [b.id]);
    throw new GalatRevisi(kini?.revisi ?? 0);
  }
}

export function storeBasisData(db: BasisData): KontenStore {
  const simpan = async (tabel: Tabel, { id, ...d }: { id?: string | null } & Record<string, unknown>) => {
    const kolom = KOLOM[tabel];
    await db.q(
      `insert into ${tabel} (id, ${kolom.join(", ")}) values ($1, ${kolom.map((_, i) => `$${i + 2}`).join(", ")})
       on conflict (id) do update set ${kolom.map((k) => `${k} = excluded.${k}`).join(", ")}, diubah = now()`,
      [id ?? randomUUID(), ...kolom.map((k) => d[k] ?? null)],
    );
  };
  const daftar = <T>(tabel: Tabel, semua: boolean, urut: string) =>
    db.q<T>(`select ${kolomBaca(tabel)} from ${tabel} ${semua ? "" : "where terbit"} order by ${urut}`);
  const hapus = async (tabel: Tabel | "jurnal" | "foto_tempat", id: string) => {
    if (idSah(id)) await db.q(`delete from ${tabel} where id = $1`, [id]);
  };

  return {
    jurnal: async () =>
      (await db.q<BacaJurnal>(`select ${KOLOM_JURNAL} from jurnal order by dibuat, id`)).map(keJurnal),
    async satuJurnal(id) {
      const [b] = idSah(id) ? await db.q<BacaJurnal>(`select ${KOLOM_JURNAL} from jurnal where id = $1`, [id]) : [];
      return b ? keJurnal(b) : null;
    },
    simpanJurnal: (b, dasar, versi) =>
      periksaSlug(
        db.transaksi(async (q) => {
          await simpanBaris(q, b, dasar);
          if (!versi) return;
          await q(
            `insert into jurnal_versi (id, jurnal_id, jenis, mulai, pada, isi) values ($1, $2, $3, $4, $5, $6)
             on conflict (id) do update set jenis = excluded.jenis, mulai = excluded.mulai, pada = excluded.pada, isi = excluded.isi`,
            [versi.id, versi.jurnal_id, versi.jenis, versi.mulai, versi.pada, JSON.stringify(versi.isi)],
          );
        }),
      ),
    versiJurnal: async (id, batas) =>
      (
        await db.q<BacaVersi>(
          `select ${KOLOM_VERSI} from jurnal_versi where jurnal_id = $1 order by urut desc limit $2`,
          [id, batas ?? null],
        )
      ).map(keVersi),
    async satuVersi(jurnalId, versiId) {
      const [v] = await db.q<BacaVersi>(`select ${KOLOM_VERSI} from jurnal_versi where jurnal_id = $1 and id = $2`, [
        jurnalId,
        versiId,
      ]);
      return v ? keVersi(v) : null;
    },
    hapusJurnal: (id) => hapus("jurnal", id),

    foto: () => db.q<BarisFoto>("select id, tempat_id, src, w, h, alt, kredit from foto_tempat order by urut"),
    tambahFoto: async (d) =>
      void (await db.q(
        "insert into foto_tempat (id, tempat_id, src, w, h, alt, kredit) values ($1, $2, $3, $4, $5, $6, $7)",
        [randomUUID(), d.tempat_id, d.src, d.w, d.h, d.alt, d.kredit],
      )),
    hapusFoto: (id) => hapus("foto_tempat", id),

    agenda: async (semua) => (await daftar<BarisAgenda>("agenda", semua, "mulai nulls last, nama")).sort(urutAgenda),
    simpanAgenda: (d) => simpan("agenda", d),
    hapusAgenda: (id) => hapus("agenda", id),
    komunitas: async (semua) => urutNama(await daftar<BarisKomunitas>("komunitas", semua, "nama")),
    simpanKomunitas: (d) => simpan("komunitas", d),
    hapusKomunitas: (id) => hapus("komunitas", id),
    loker: (semua) => daftar<BarisLoker>("loker", semua, "tanggal desc, diubah desc"),
    simpanLoker: (d) => simpan("loker", d),
    hapusLoker: (id) => hapus("loker", id),
    infografik: (semua) => daftar<BarisInfografik>("infografik", semua, "tanggal desc, diubah desc"),
    simpanInfografik: (d) => periksaSlug(simpan("infografik", d)),
    hapusInfografik: (id) => hapus("infografik", id),

    ubahanMakan: () => db.q<BarisUbahan>("select tempat_id, baru, data from makan_ubahan order by diubah"),
    simpanUbahanMakan: async ({ tempat_id, baru, ...data }) =>
      void (await db.q(
        `insert into makan_ubahan (tempat_id, baru, data) values ($1, $2, $3)
         on conflict (tempat_id) do update set baru = excluded.baru, data = excluded.data, diubah = now()`,
        [tempat_id, baru, JSON.stringify(data)],
      )),
    hapusUbahanMakan: async (tempatId) =>
      void (await db.q("delete from makan_ubahan where tempat_id = $1", [tempatId])),
    ubahanFoodCourt: () =>
      db.q<BarisUbahanFoodCourt>("select foodcourt_id, baru, data from foodcourt_ubahan order by diubah"),
    simpanUbahanFoodCourt: async ({ foodcourt_id, baru, ...data }) =>
      void (await db.q(
        `insert into foodcourt_ubahan (foodcourt_id, baru, data) values ($1, $2, $3)
         on conflict (foodcourt_id) do update set baru = excluded.baru, data = excluded.data, diubah = now()`,
        [foodcourt_id, baru, JSON.stringify(data)],
      )),
    hapusUbahanFoodCourt: async (id) => void (await db.q("delete from foodcourt_ubahan where foodcourt_id = $1", [id])),

    async unggah(nama, isi, tipe) {
      await db.q("insert into berkas (nama, tipe, isi) values ($1, $2, $3)", [nama, tipe, isi]);
      return AWALAN_BERKAS + nama;
    },
    async berkas(nama) {
      const [b] = await db.q<{ tipe: string; isi: Uint8Array }>("select tipe, isi from berkas where nama = $1", [nama]);
      return b ? { tipe: b.tipe, isi: Buffer.from(b.isi) } : null;
    },
  };
}
