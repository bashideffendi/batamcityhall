// Penyimpanan PostgreSQL. Tes yang sama dijalankan terhadap penyimpanan mode contoh, supaya yang teruji di mode contoh
// berlaku juga di situs yang tayang. Semua isinya sintetis.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { simpanIsi, terbitkan, ubahStatus, versiBerikut } from "@/features/konten/alur-jurnal";
import { aman } from "@/features/konten/baca";
import { isiKosong, sudahTayang, type BarisJurnal, type IsiJurnal, type VersiJurnal } from "@/features/konten/jurnal";
import { SkemaAgenda, SkemaInfografik, SkemaKomunitas, SkemaLoker } from "@/features/konten/skema";
import {
  AWALAN_BERKAS,
  GalatRevisi,
  GalatSlugGanda,
  memoriKosong,
  storeContoh,
  urutAgenda, urutNama,
  type KontenStore,
} from "@/features/konten/store";
import { storeBasisData } from "@/features/konten/store-basisdata";
import {
  daftarAkun,
  hapusAkun,
  hashSandi,
  keluarAkun,
  masukAkun,
  sandiCocok,
  sesiSah,
  simpanAkun,
} from "@/features/tukang/akun-admin";
import { hariIni, syaratTampil, type StatusModerasi } from "@/features/tukang/aturan";
import { GalatTidakAda } from "@/features/tukang/galat";
import { SkemaFoto, SkemaKoreksi, SkemaRekomendasi } from "@/features/tukang/skema";
import type { TukangStore } from "@/features/tukang/store";
import { storeTukangBasisData } from "@/features/tukang/store-basisdata";
import { buatStoreContoh } from "@/features/tukang/store-contoh";
import { ambilBasisData } from "@/lib/basisdata";
import { alamatBasisData } from "@/lib/basisdata-alamat";
import { AGENDA_REPO } from "@/features/agenda/data";
import { KOMUNITAS_REPO } from "@/features/komunitas/data";
import { siapkanBasisData } from "@/lib/basisdata-skema";
import { basisDataUji } from "./bantu-basisdata";

let db: Awaited<ReturnType<typeof basisDataUji>>;
beforeAll(async () => {
  db = await basisDataUji();
}, 60_000);
afterAll(() => db.tutup());

const kosongkan = () =>
  db.q(`truncate admin_akun, admin_sesi, jurnal, jurnal_versi, berkas, foto_tempat, agenda, komunitas, loker, infografik, makan_ubahan,
    foodcourt_ubahan, newsletter, tukang, rekomendasi, log_persetujuan, laporan, koreksi_data, kiriman_foto`);

const KINI = new Date("2026-12-29T03:00:00Z");
const nanti = (menit: number) => new Date(KINI.getTime() + menit * 60_000);

describe("skema", () => {
  it("dijalankan sekali saja", async () => {
    expect(db.skemaBaru).toEqual(["001_awal.sql", "002_komunitas.sql", "003_agenda_lengkap.sql"]);
    expect(await siapkanBasisData(db)).toEqual([]);
  });

  it("daftar komunitas dan agenda dari repo masuk sekali, lalu yang dihapus tetap terhapus", async () => {
    await kosongkan();
    await siapkanBasisData(db);
    expect(await storeBasisData(db).komunitas(true)).toEqual([]);
    expect(await storeBasisData(db).agenda(true)).toEqual([]);
    const baru = await basisDataUji();
    try {
      expect(await storeBasisData(baru).komunitas(false)).toEqual(urutNama(KOMUNITAS_REPO));
      expect(await storeBasisData(baru).agenda(false)).toEqual([...AGENDA_REPO].sort(urutAgenda));
    } finally {
      await baru.tutup();
    }
  }, 60_000);

  it("berkas yang gagal tidak meninggalkan tabel setengah jadi", async () => {
    const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const folder = await mkdtemp(join(tmpdir(), "skema-uji-"));
    await writeFile(join(folder, "900_uji.sql"), "create table uji_setengah (a int); select tidak_ada_fungsi();");
    await expect(siapkanBasisData(db, folder)).rejects.toThrow();
    await rm(folder, { recursive: true });
    expect(await db.q("select to_regclass('uji_setengah') as t")).toEqual([{ t: null }]);
    expect(await db.q("select nama from basisdata_skema order by nama")).toEqual([{ nama: "001_awal.sql" }, { nama: "002_komunitas.sql" }, { nama: "003_agenda_lengkap.sql" }]);
  });

  it("hanya alamat PostgreSQL yang dianggap tersambung", () => {
    expect(alamatBasisData({ DATABASE_URL: "postgresql://u:p@localhost/x" })).toBe("postgresql://u:p@localhost/x");
    expect(alamatBasisData({ DATABASE_URL: "postgres://u:p@localhost/x" })).toBeTruthy();
    for (const DATABASE_URL of [undefined, "", "localhost:5432", "https://contoh.invalid"]) {
      expect(alamatBasisData({ DATABASE_URL })).toBeNull();
      expect(ambilBasisData({ DATABASE_URL })).toBeNull();
    }
  });

  it("view publik tidak memuat kontak perekomendasi", async () => {
    const kolom = await db.q<{ t: string; k: string }>(
      "select table_name as t, column_name as k from information_schema.columns where table_name in ('tukang_publik', 'rekomendasi_publik')",
    );
    expect(kolom.length).toBeGreaterThan(10);
    expect(kolom.filter(({ k }) => /kontak|hash|kunci/.test(k))).toEqual([]);
  });
});

const isi = (slug: string, teks = "Isi uji."): IsiJurnal => ({
  ...isiKosong("Redaksi Uji"),
  judul: `Judul "uji" ${slug}`,
  slug,
  rubrik: "Kuliner",
  topik: "Makanan",
  wilayah: "Bengkong",
  ringkasan: "Ringkasan uji.",
  gambar: {
    src: `${AWALAN_BERKAS}jurnal/uji-besar.webp`,
    w: 1600,
    h: 1000,
    alt: "Bidang polos",
    ket: "",
    kredit: "Redaksi",
  },
  dok: {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Subjudul" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: teks, marks: [{ type: "bold" }] },
          { type: "hardBreak" },
          { type: "text", text: "“Kutip” é 🌊" },
        ],
      },
    ],
  },
  rujukan: ["Dokumen Uji, 2026"],
});

describe.each(["contoh", "basisdata"] as const)("konten: %s", (jenis) => {
  let s: KontenStore;
  beforeEach(async () => {
    if (jenis === "basisdata") await kosongkan();
    s = jenis === "contoh" ? storeContoh(memoriKosong()) : storeBasisData(db);
  });

  const baru = async (slug: string) => {
    const b = simpanIsi(null, isi(slug), KINI);
    const v = versiBerikut(undefined, b, "otomatis", KINI) as VersiJurnal;
    await s.simpanJurnal(b, null, v);
    return { b, v };
  };

  it("tulisan kembali persis seperti yang disimpan, termasuk susunan kuncinya", async () => {
    const { b } = await baru("satu");
    expect(await s.satuJurnal(b.id)).toEqual(b);
    expect(JSON.stringify((await s.satuJurnal(b.id))?.kerja)).toBe(JSON.stringify(b.kerja));
    const t = terbitkan(b, { waktu: null, tandaiDiperbarui: false, infografikTerbit: [] }, nanti(1));
    await s.simpanJurnal(t, b.revisi, versiBerikut(undefined, t, "terbit", nanti(1)));
    const d = terbitkan(t, { waktu: null, tandaiDiperbarui: true, infografikTerbit: [] }, nanti(2));
    await s.simpanJurnal(d, t.revisi, null);
    expect(d.diperbarui).toBe("2026-12-29");
    expect(await s.jurnal()).toEqual([d]);
    for (const id of [randomUUID(), "bukan-uuid"]) {
      expect(await s.satuJurnal(id)).toBeNull();
      await s.hapusJurnal(id);
    }
    expect(await s.jurnal()).toHaveLength(1);
  });

  it("jam terbit WIB tidak bergeser", async () => {
    const { b } = await baru("jadwal");
    const j = terbitkan(b, { waktu: "2026-12-30T00:15:00+07:00", tandaiDiperbarui: false, infografikTerbit: [] }, KINI);
    await s.simpanJurnal(j, b.revisi, null);
    const dibaca = (await s.satuJurnal(b.id)) as BarisJurnal;
    expect(dibaca.status).toBe("terjadwal");
    expect(dibaca.terbit_pada).toBe("2026-12-30T00:15:00+07:00");
    expect(sudahTayang(dibaca, new Date("2026-12-29T17:14:59Z"))).toBe(false);
    expect(sudahTayang(dibaca, new Date("2026-12-29T17:15:00Z"))).toBe(true);
  });

  it("simpanan dari revisi lama ditolak dan tidak mengubah apa pun", async () => {
    const { b, v } = await baru("dua-tab");
    const a1 = simpanIsi(b, isi("dua-tab", "Dari tab pertama."), nanti(1));
    await s.simpanJurnal(a1, b.revisi, null);
    const a2 = simpanIsi(b, isi("dua-tab", "Dari tab kedua."), nanti(1));
    const versiTab2 = { ...v, id: randomUUID(), isi: a2.kerja };
    const galat = await s.simpanJurnal(a2, b.revisi, versiTab2).catch((e: unknown) => e);
    expect(galat).toBeInstanceOf(GalatRevisi);
    expect((galat as GalatRevisi).revisi).toBe(2);
    expect(await s.satuJurnal(b.id)).toEqual(a1);
    expect((await s.versiJurnal(b.id)).map((x) => x.id)).toEqual([v.id]);
  });

  it("tulisan yang sudah dihapus tidak hidup lagi karena simpanan yang terlambat", async () => {
    const { b } = await baru("hapus");
    await s.hapusJurnal(b.id);
    await expect(s.simpanJurnal(simpanIsi(b, isi("hapus"), KINI), b.revisi, null)).rejects.toBeInstanceOf(GalatRevisi);
    expect(await s.jurnal()).toEqual([]);
    expect(await s.versiJurnal(b.id)).toEqual([]);
  });

  it("alamat harus unik di antara tulisan yang diterbitkan, bukan di antara draf", async () => {
    const { b: a } = await baru("kembar");
    const { b, v } = await baru("kembar");
    const o = { waktu: null, tandaiDiperbarui: false, infografikTerbit: [] };
    const terbitA = terbitkan(a, o, KINI);
    await s.simpanJurnal(terbitA, a.revisi, null);
    const terbitB = terbitkan(b, o, KINI);
    await expect(s.simpanJurnal(terbitB, b.revisi, { ...v, id: randomUUID() })).rejects.toBeInstanceOf(GalatSlugGanda);
    expect((await s.satuJurnal(b.id))?.status).toBe("draf");
    expect(await s.versiJurnal(b.id)).toHaveLength(1);
    // Alamat tulisan yang ditarik tetap miliknya, supaya bisa diterbitkan lagi.
    await s.simpanJurnal(ubahStatus(terbitA, "ditarik", KINI), terbitA.revisi, null);
    await expect(s.simpanJurnal(terbitB, b.revisi, null)).rejects.toBeInstanceOf(GalatSlugGanda);
  });

  it("versi: terbaru lebih dulu, dibatasi, dan versi yang digabung tidak berpindah urutan", async () => {
    const { b, v } = await baru("versi");
    const v2: VersiJurnal = { ...v, id: randomUUID(), jenis: "terbit" };
    const v3: VersiJurnal = { ...v, id: randomUUID() };
    let r = b;
    for (const x of [v2, v3, { ...v, isi: isi("versi", "Digabung.") }]) {
      const lanjut = simpanIsi(r, r.kerja, KINI);
      await s.simpanJurnal(lanjut, r.revisi, x);
      r = lanjut;
    }
    expect((await s.versiJurnal(b.id)).map((x) => x.id)).toEqual([v3.id, v2.id, v.id]);
    expect((await s.versiJurnal(b.id, 1)).map((x) => x.id)).toEqual([v3.id]);
    expect(await s.satuVersi(b.id, v.id)).toEqual({ ...v, isi: isi("versi", "Digabung.") });
    expect(await s.satuVersi(randomUUID(), v.id)).toBeNull();
    // Isi yang sama sesudah bolak-balik dari penyimpanan tidak dianggap versi baru.
    expect(versiBerikut((await s.satuVersi(b.id, v3.id)) ?? undefined, r, "otomatis", KINI)).toBeNull();
  });

  it("agenda: tanggal tetap, yang belum terbit tidak ikut, bisa diubah dan dihapus", async () => {
    const data = SkemaAgenda.parse({
      nama: "Acara Uji",
      jenis: "seni",
      mulai: "2027-01-02",
      lokasi: "Lapangan Uji",
      terbit: true,
    });
    await s.simpanAgenda(data);
    await s.simpanAgenda({ ...data, nama: "Acara Draf", mulai: "2027-01-01", selesai: "2027-01-03", terbit: false });
    expect((await s.agenda(true)).map((a) => a.nama)).toEqual(["Acara Draf", "Acara Uji"]);
    const [a] = await s.agenda(false);
    expect(a).toEqual({ ...data, id: a.id });
    await s.simpanAgenda({ ...a, jam: "19.00", mulai: "2027-01-05" });
    expect(await s.agenda(false)).toEqual([{ ...a, jam: "19.00", mulai: "2027-01-05" }]);
    const tanpaTanggal = SkemaAgenda.parse({ nama: "Mandi Safar Uji", jenis: "melayu", tulisan_tanggal: "Rabu akhir Safar", bulan: 8, tahunan: true, lokasi: "Uji", terbit: true });
    await s.simpanAgenda(tanpaTanggal);
    const [, b] = await s.agenda(false);
    expect(b).toEqual({ ...tanpaTanggal, id: b.id });
    await s.hapusAgenda(b.id);
    await s.hapusAgenda(a.id);
    expect(await s.agenda(false)).toEqual([]);
  });

  it("lowongan: terbaru lebih dulu", async () => {
    const data = SkemaLoker.parse({
      posisi: "Operator Uji",
      perusahaan: "PT Uji",
      jenis: "kontrak",
      lokasi: "Muka Kuning",
      cara_melamar: "Kirim surat.",
      tanggal: "2026-12-01",
      batas: "2026-12-31",
      terbit: true,
    });
    await s.simpanLoker(data);
    await s.simpanLoker({ ...data, posisi: "Lebih Baru", tanggal: "2026-12-20", batas: null });
    const semua = await s.loker(false);
    expect(semua.map((l) => [l.posisi, l.tanggal, l.batas])).toEqual([
      ["Lebih Baru", "2026-12-20", null],
      ["Operator Uji", "2026-12-01", "2026-12-31"],
    ]);
    await s.hapusLoker(semua[0].id);
    expect(await s.loker(true)).toHaveLength(1);
  });

  it("komunitas: urut nama, draf tidak ikut, bisa diubah dan dihapus", async () => {
    const data = SkemaKomunitas.parse({ nama: "Uji B", kegiatan: "Lari", instagram: "https://www.instagram.com/Uji.B/?hl=en", logo: "", terbit: true });
    expect(data).toMatchObject({ instagram: "uji.b", logo: null });
    await s.simpanKomunitas(data);
    await s.simpanKomunitas({ ...data, nama: "Uji A", instagram: "uji_a", terbit: false });
    expect((await s.komunitas(true)).map((k) => k.nama)).toEqual(["Uji A", "Uji B"]);
    const [k] = await s.komunitas(false);
    await s.simpanKomunitas({ ...k, kegiatan: "Sepeda" });
    expect(await s.komunitas(false)).toEqual([{ ...k, kegiatan: "Sepeda" }]);
    await s.hapusKomunitas(k.id);
    expect(await s.komunitas(false)).toEqual([]);
  });

  it("infografik: alamat unik, menyimpan ulang yang sama tetap boleh", async () => {
    const data = SkemaInfografik.parse({
      slug: "grafik-uji",
      judul: "Grafik Uji",
      ringkasan: "Ringkasan.",
      topik: "Kota",
      tanggal: "2026-12-29",
      gambar: `${AWALAN_BERKAS}infografik/uji.webp`,
      lebar: 1200,
      tinggi: 1800,
      deskripsi: "Tiga batang.",
      sumber: "Dokumen Uji, 2026",
      terbit: true,
    });
    await s.simpanInfografik(data);
    const [i] = await s.infografik(false);
    expect(i).toEqual({ ...data, id: i.id });
    await expect(s.simpanInfografik(data)).rejects.toBeInstanceOf(GalatSlugGanda);
    await s.simpanInfografik({ ...i, terbit: false });
    expect(await s.infografik(false)).toEqual([]);
    await s.hapusInfografik(i.id);
    expect(await s.infografik(true)).toEqual([]);
  });

  it("foto, ubahan makanan, dan food court", async () => {
    const f = { tempat_id: "tempat-uji", src: "/a.webp", w: 10, h: 20, alt: null, kredit: "Uji" };
    await s.tambahFoto(f);
    await s.tambahFoto({ ...f, src: "/b.webp" });
    const foto = await s.foto();
    expect(foto).toEqual([
      { ...f, id: foto[0].id },
      { ...f, src: "/b.webp", id: foto[1].id },
    ]);
    await s.hapusFoto(foto[0].id);
    expect((await s.foto()).map((x) => x.src)).toEqual(["/b.webp"]);

    const makan = { tempat_id: "tempat-uji", baru: false, name: "Warung 'Uji'" } as unknown as Parameters<
      KontenStore["simpanUbahanMakan"]
    >[0];
    await s.simpanUbahanMakan(makan);
    await s.simpanUbahanMakan({ ...makan, name: "Nama Kedua" });
    expect(await s.ubahanMakan()).toEqual([{ tempat_id: "tempat-uji", baru: false, data: { name: "Nama Kedua" } }]);
    await s.hapusUbahanMakan("tempat-uji");
    expect(await s.ubahanMakan()).toEqual([]);

    const fc = {
      foodcourt_id: "fc-uji",
      baru: true,
      nama: "FC Uji",
      sumber_url: ["https://contoh.invalid/a"],
    } as unknown as Parameters<KontenStore["simpanUbahanFoodCourt"]>[0];
    await s.simpanUbahanFoodCourt(fc);
    expect(await s.ubahanFoodCourt()).toEqual([
      { foodcourt_id: "fc-uji", baru: true, data: { nama: "FC Uji", sumber_url: ["https://contoh.invalid/a"] } },
    ]);
    await s.hapusUbahanFoodCourt("fc-uji");
    expect(await s.ubahanFoodCourt()).toEqual([]);
  });

  it("berkas gambar kembali byte demi byte", async () => {
    const byte = Buffer.from(Array.from({ length: 256 }, (_, i) => i));
    expect(await s.unggah("jurnal/uji.webp", byte, "image/webp")).toBe(`${AWALAN_BERKAS}jurnal/uji.webp`);
    const b = await s.berkas("jurnal/uji.webp");
    expect(b?.tipe).toBe("image/webp");
    expect(Buffer.compare(b?.isi as Buffer, byte)).toBe(0);
    expect(await s.berkas("jurnal/tidak-ada.webp")).toBeNull();
  });
});

const koreksi = (ubah: Record<string, unknown> = {}) =>
  SkemaKoreksi.parse({ jenis: "tutup_pindah", isi: "Kantornya sudah pindah.", setuju: true, ...ubah });
const foto = (ubah: Record<string, unknown> = {}) =>
  SkemaFoto.parse({
    judul: "Pelabuhan lama",
    lokasi: "Sekupang",
    perkiraan_tahun: "1990-an",
    kredit: "Warga Uji",
    kontak: "foto@contoh.invalid",
    punya_hak: true,
    izin_tampil: true,
    setuju: true,
    ...ubah,
  });
const rekomendasi = (ubah: Record<string, unknown> = {}) =>
  SkemaRekomendasi.parse({
    nama_tukang: "Penjahit Uji",
    jasa: "jahit-permak",
    area_kecamatan: ["Sekupang", "Batu Aji"],
    cara_hubungi: "Kios Uji Blok A",
    kapan_dipakai: "2026-10",
    cerita: "Cerita rekaan untuk menguji penyimpanan.",
    tag: ["rapi"],
    kontak_perekomendasi: "warga-a@contoh.invalid",
    bukan_pemilik: true,
    setuju: true,
    ...ubah,
  });
const KOSONG = randomUUID();

describe.each(["contoh", "basisdata"] as const)("kiriman warga: %s", (jenis) => {
  let s: TukangStore;
  beforeEach(async () => {
    if (jenis === "basisdata") await kosongkan();
    s =
      jenis === "contoh"
        ? buatStoreContoh({
            tukang: [],
            rekomendasi: [],
            laporan: [],
            koreksi: [],
            foto: [],
            consent: [],
            newsletter: [],
          })
        : storeTukangBasisData(db);
  });

  /** Satu entri yang sudah memenuhi semua syarat tampil. */
  const tampilkan = async () => {
    await s.kirimRekomendasi(rekomendasi());
    await s.kirimRekomendasi(rekomendasi({ kontak_perekomendasi: "0812 0000 0000", tag: ["rapi", "cepat"] }));
    const [t] = (await s.antrean()).tukang;
    for (const r of t.rekomendasi) await s.moderasi({ aksi: "setujui_rekomendasi", id: r.id });
    await s.moderasi({ aksi: "catat_izin", id: t.id, kontak_boleh_tampil: false, catatan: "" });
    await s.moderasi({ aksi: "setujui_tukang", id: t.id });
    return t.id;
  };

  it("dua warga berbeda, izin, dan persetujuan moderator: baru tampil, tanpa kontak siapa pun", async () => {
    await s.kirimRekomendasi(rekomendasi());
    expect(await s.daftarPublik()).toEqual([]);
    const id = await tampilkan();
    const [t] = await s.daftarPublik();
    expect(t).toMatchObject({
      id,
      jasa: "jahit-permak",
      areaKecamatan: ["Sekupang", "Batu Aji"],
      areaCatatan: null,
      panggilan: false,
      kontak: null,
      jumlahRekomendasi: 2,
      terakhirDicek: hariIni(),
      masihBuka: 0,
      sudahPindah: 0,
    });
    expect(t.tag[0]).toEqual({ teks: "rapi", jumlah: 3 });
    expect(t.cerita).toHaveLength(3);
    expect(JSON.stringify(t)).not.toMatch(/warga-a|0812|62812|Kios Uji/);
    await s.moderasi({ aksi: "catat_izin", id, kontak_boleh_tampil: true, catatan: "Lewat telepon" });
    expect((await s.daftarPublik())[0].kontak).toBe("Kios Uji Blok A");
    await s.moderasi({ aksi: "cabut_izin", id });
    expect(await s.daftarPublik()).toEqual([]);
  });

  it("kiriman bersamaan untuk tukang yang sama menjadi satu entri", async () => {
    await Promise.all(
      ["a", "b", "c"].map((n) =>
        s.kirimRekomendasi(rekomendasi({ kontak_perekomendasi: `warga-${n}@contoh.invalid` })),
      ),
    );
    const { tukang } = await s.antrean();
    expect(tukang).toHaveLength(1);
    expect(tukang[0].rekomendasi).toHaveLength(3);
  });

  it("laporan menyembunyikan sampai ditinjau, sinyal dihitung", async () => {
    const id = await tampilkan();
    await s.kirimSinyal(id, "masih_buka");
    await s.kirimSinyal(id, "sudah_pindah");
    expect((await s.daftarPublik())[0]).toMatchObject({ masihBuka: 1, sudahPindah: 1 });
    await s.laporkanMasalah(id, "Alasan uji");
    expect(await s.daftarPublik()).toEqual([]);
    await expect(s.kirimSinyal(id, "masih_buka")).rejects.toBeInstanceOf(GalatTidakAda);
    const { laporan } = await s.antrean();
    expect(laporan.map((l) => [l.jenis, l.alasan])).toEqual([
      ["sudah_pindah", null],
      ["masalah", "Alasan uji"],
    ]);
    await s.moderasi({ aksi: "tinjau_laporan", id: laporan[1].id, tampilkan_lagi: true });
    expect(await s.daftarPublik()).toHaveLength(1);
    expect((await s.antrean()).laporan).toHaveLength(1);
  });

  it("antrean menyamarkan kontak, dan permintaan hapus membuang rekomendasi beserta kontaknya", async () => {
    await s.kirimRekomendasi(rekomendasi());
    await s.kirimKoreksi(
      SkemaKoreksi.parse({
        jenis: "hapus_data",
        isi: "Tolong hapus rekomendasi saya.",
        kontak: "WARGA-A@contoh.invalid",
        setuju: true,
      }),
    );
    const a = await s.antrean();
    expect(JSON.stringify(a)).not.toMatch(/warga-a@/i);
    expect(a.koreksi[0]).toMatchObject({
      jenis: "hapus_data",
      seKontak: { rekomendasi: 1, koreksi: 0, foto: 0, newsletter: false },
      tempatId: null,
      tukangId: null,
    });
    await s.moderasi({ aksi: "hapus_data_pengirim", id: a.koreksi[0].id });
    const b = await s.antrean();
    expect(b.koreksi).toEqual([]);
    expect(b.tukang[0].rekomendasi).toEqual([]);
  });

  it("permintaan hapus membuang semua data dari kontak itu, dan tidak menyentuh milik orang lain", async () => {
    const A = "warga-a@contoh.invalid";
    const B = "warga-b@contoh.invalid";
    for (const kontak of [A, B]) {
      await s.kirimRekomendasi(rekomendasi({ kontak_perekomendasi: kontak }));
      await s.kirimFoto(foto({ kontak, judul: `Selesai ${kontak[6]}` }));
      await s.kirimFoto(foto({ kontak, judul: `Baru ${kontak[6]}` }));
      await s.kirimKoreksi(koreksi({ kontak, isi: `Jam bukanya keliru, kata ${kontak[6]}.` }));
      await s.langganan(kontak);
    }
    await s.kirimKoreksi(koreksi({ isi: "Koreksi tanpa kontak sama sekali." }));
    await s.kirimKoreksi(koreksi({ jenis: "hapus_data", kontak: " Warga-A@Contoh.invalid ", isi: "Hapus data saya." }));
    // Foto yang sudah selesai tidak lagi menyimpan kontak, tetapi tetap harus ikut terhapus.
    for (const f of (await s.antrean()).foto.filter((x) => x.judul.startsWith("Selesai")))
      await s.moderasi({ aksi: "selesai_foto", id: f.id });

    const minta = (await s.antrean()).koreksi.find((k) => k.jenis === "hapus_data")!;
    expect(minta.seKontak).toEqual({ rekomendasi: 1, koreksi: 1, foto: 2, newsletter: true });
    await s.moderasi({ aksi: "hapus_data_pengirim", id: minta.id });

    const sisa = await s.antrean();
    expect(sisa.tukang[0].rekomendasi).toHaveLength(1);
    expect(sisa.foto.map((f) => f.judul)).toEqual(["Baru b"]);
    expect(sisa.koreksi.map((k) => k.isi)).toEqual([
      "Jam bukanya keliru, kata b.",
      "Koreksi tanpa kontak sama sekali.",
    ]);
    expect(sisa.koreksi.map((k) => k.seKontak)).toEqual([
      { rekomendasi: 1, koreksi: 0, foto: 2, newsletter: true },
      { rekomendasi: 0, koreksi: 0, foto: 0, newsletter: false },
    ]);
    expect((await s.pelanggan()).map((p) => p.email)).toEqual([B]);
    await expect(s.moderasi({ aksi: "hapus_data_pengirim", id: minta.id })).rejects.toBeInstanceOf(GalatTidakAda);
  });

  it("kontak lengkap terbuka untuk koreksi dan foto, lalu hilang setelah selesai", async () => {
    await s.kirimKoreksi(koreksi({ kontak: "0812-0000-1111" }));
    await s.kirimFoto(foto({ kontak: "foto@contoh.invalid" }));
    const a = await s.antrean();
    const [k, f] = [a.koreksi[0].id, a.foto[0].id];
    expect(await s.bacaKontak("koreksi", k)).toBe("0812-0000-1111");
    expect(await s.bacaKontak("foto", f)).toBe("foto@contoh.invalid");
    await expect(s.bacaKontak("foto", k)).rejects.toBeInstanceOf(GalatTidakAda);
    await s.moderasi({ aksi: "selesai_koreksi", id: k });
    await s.moderasi({ aksi: "selesai_foto", id: f });
    await expect(s.bacaKontak("koreksi", k)).rejects.toBeInstanceOf(GalatTidakAda);
    await expect(s.bacaKontak("foto", f)).rejects.toBeInstanceOf(GalatTidakAda);
    // Tanpa kontak tidak ada yang bisa dicocokkan, jadi tidak boleh tampak berhasil.
    await expect(s.moderasi({ aksi: "hapus_data_pengirim", id: k })).rejects.toBeInstanceOf(GalatTidakAda);
  });

  it("menggabungkan dua entri, tetapi tidak dengan dirinya sendiri", async () => {
    await s.kirimRekomendasi(rekomendasi());
    await s.kirimRekomendasi(
      rekomendasi({ nama_tukang: "Penjahit Lain", kontak_perekomendasi: "warga-b@contoh.invalid" }),
    );
    const [a, b] = (await s.antrean()).tukang;
    await expect(s.moderasi({ aksi: "gabungkan", id: a.id, ke: a.id })).rejects.toBeInstanceOf(GalatTidakAda);
    await expect(s.moderasi({ aksi: "gabungkan", id: a.id, ke: KOSONG })).rejects.toBeInstanceOf(GalatTidakAda);
    expect((await s.antrean()).tukang).toHaveLength(2);
    await s.moderasi({ aksi: "gabungkan", id: a.id, ke: b.id });
    const { tukang } = await s.antrean();
    expect(tukang.map((t) => t.id)).toEqual([b.id]);
    expect(tukang[0].rekomendasi).toHaveLength(2);
  });

  it("tindakan pada entri yang tidak ada dijawab GalatTidakAda, apa pun bentuk id-nya", async () => {
    for (const id of [KOSONG, "bukan-uuid", "' or 1=1 --"]) {
      for (const aksi of [
        "setujui_rekomendasi",
        "tolak_rekomendasi",
        "hapus_rekomendasi",
        "setujui_tukang",
        "tolak_tukang",
        "hapus_tukang",
        "cabut_izin",
        "tandai_dicek",
        "selesai_koreksi",
        "hapus_data_pengirim",
        "selesai_foto",
      ] as const) {
        await expect(s.moderasi({ aksi, id }), `${aksi} ${id}`).rejects.toBeInstanceOf(GalatTidakAda);
      }
      await expect(s.laporkanMasalah(id, "Alasan uji")).rejects.toBeInstanceOf(GalatTidakAda);
      await expect(s.bacaKontak("koreksi", id)).rejects.toBeInstanceOf(GalatTidakAda);
      await expect(s.bacaKontak("foto", id)).rejects.toBeInstanceOf(GalatTidakAda);
    }
  });

  it("menghapus dan menolak entri, foto lama, dan pelanggan newsletter", async () => {
    const id = await tampilkan();
    await s.moderasi({ aksi: "tolak_tukang", id });
    expect((await s.antrean()).tukang).toEqual([]);
    await s.moderasi({ aksi: "hapus_tukang", id });
    await expect(s.moderasi({ aksi: "tandai_dicek", id })).rejects.toBeInstanceOf(GalatTidakAda);

    await s.kirimFoto(foto());
    const [f] = (await s.antrean()).foto;
    expect(f).toMatchObject({ judul: "Pelabuhan lama", cerita: null, kontakSamaran: "f***@contoh.invalid" });
    await s.moderasi({ aksi: "selesai_foto", id: f.id });
    expect((await s.antrean()).foto).toEqual([]);

    await s.langganan("a@contoh.invalid");
    await s.langganan("a@contoh.invalid");
    expect((await s.pelanggan()).map((p) => p.email)).toEqual(["a@contoh.invalid"]);
    await s.hapusPelanggan("a@contoh.invalid");
    expect(await s.pelanggan()).toEqual([]);
  });
});

describe("kiriman warga, khusus PostgreSQL", () => {
  beforeEach(kosongkan);

  it("rekomendasi batal bila catatan persetujuannya gagal", async () => {
    await db.q("alter table log_persetujuan add constraint uji_gagal check (false) not valid");
    await expect(storeTukangBasisData(db).kirimRekomendasi(rekomendasi())).rejects.toThrow();
    await db.q("alter table log_persetujuan drop constraint uji_gagal");
    expect(await db.q("select 1 from rekomendasi union all select 1 from tukang")).toEqual([]);
  });

  it("log persetujuan tetap ada tanpa kontak sesudah datanya dihapus", async () => {
    const s = storeTukangBasisData(db);
    await s.kirimRekomendasi(rekomendasi());
    const [t] = (await s.antrean()).tukang;
    await s.moderasi({ aksi: "hapus_tukang", id: t.id });
    const log = await db.q("select subjek, aksi, tukang_id, rekomendasi_id, catatan from log_persetujuan order by id");
    expect(log).toEqual([
      { subjek: "perekomendasi", aksi: "setuju", tukang_id: null, rekomendasi_id: null, catatan: null },
      { subjek: "tukang", aksi: "hapus", tukang_id: null, rekomendasi_id: null, catatan: null },
    ]);
  });

  it("sesudah selesai dan sesudah dihapus, tidak ada kontak yang tertinggal di tabel mana pun", async () => {
    const s = storeTukangBasisData(db);
    const kontak = "warga-a@contoh.invalid";
    await s.kirimFoto(foto({ kontak }));
    await s.kirimKoreksi(koreksi({ kontak }));
    const a = await s.antrean();
    await s.moderasi({ aksi: "selesai_foto", id: a.foto[0].id });
    await s.moderasi({ aksi: "selesai_koreksi", id: a.koreksi[0].id });
    expect(await db.q("select kontak, kontak_hash from koreksi_data")).toEqual([{ kontak: null, kontak_hash: null }]);
    expect(await db.q("select kontak, kontak_hash is not null as sidik from kiriman_foto")).toEqual([
      { kontak: null, sidik: true },
    ]);

    await s.kirimKoreksi(koreksi({ jenis: "hapus_data", kontak }));
    await s.moderasi({ aksi: "hapus_data_pengirim", id: (await s.antrean()).koreksi[0].id });
    expect(await db.q("select id from kiriman_foto")).toEqual([]);
    expect(await db.q("select kontak from koreksi_data")).toEqual([{ kontak: null }]);
    expect(await db.q("select subjek from log_persetujuan where aksi = 'hapus' order by id")).toEqual([
      { subjek: "pengirim_foto" },
      { subjek: "pengirim_koreksi" },
    ]);
  });

  it("permintaan hapus batal seluruhnya bila satu langkahnya gagal", async () => {
    const s = storeTukangBasisData(db);
    const kontak = "warga-a@contoh.invalid";
    await s.kirimRekomendasi(rekomendasi({ kontak_perekomendasi: kontak }));
    await s.kirimKoreksi(koreksi({ jenis: "hapus_data", kontak }));
    const { id } = (await s.antrean()).koreksi[0];
    await db.q("alter table log_persetujuan add constraint uji_gagal check (false) not valid");
    await expect(s.moderasi({ aksi: "hapus_data_pengirim", id })).rejects.toThrow();
    await db.q("alter table log_persetujuan drop constraint uji_gagal");
    expect((await s.antrean()).koreksi[0].seKontak.rekomendasi).toBe(1);
  });

  it("view publik dan syaratTampil sepakat untuk semua kombinasi", async () => {
    const harapan: string[] = [];
    let n = 0;
    for (const statusModerasi of ["menunggu", "disetujui", "ditolak"] as StatusModerasi[])
      for (const izin of [null, "2026-12-01T00:00:00Z"])
        for (const disembunyikan of [false, true])
          for (const hash of [[], ["a"], ["a", "a"], ["a", "b"], ["a", "b-menunggu"]]) {
            const nama = `uji ${(n += 1)}`;
            const [{ id }] = await db.q<{ id: string }>(
              `insert into tukang (kunci, nama, jasa, area_kecamatan, panggilan, cara_hubungi, status_moderasi, izin_tukang_at, disembunyikan)
               values ($1, $1, 'laundry', '{Sekupang}', false, 'Kios', $2, $3, $4) returning id`,
              [nama, statusModerasi, izin, disembunyikan],
            );
            const rek = hash.map((h) => ({
              kontakHash: h,
              statusModerasi: (h.endsWith("menunggu") ? "menunggu" : "disetujui") as StatusModerasi,
            }));
            for (const r of rek)
              await db.q(
                `insert into rekomendasi (tukang_id, cerita, tag, kapan_dipakai, kontak_perekomendasi, kontak_hash, status_moderasi)
                 values ($1, 'c', '{}', '2026-10', 'k', $2, $3)`,
                [id, r.kontakHash, r.statusModerasi],
              );
            if (syaratTampil({ statusModerasi, izinTukangAt: izin, disembunyikan }, rek).boleh) harapan.push(nama);
          }
    expect(harapan).toHaveLength(1);
    expect((await db.q<{ nama: string }>("select nama from tukang_publik")).map((t) => t.nama)).toEqual(harapan);
  });
});

describe("akun admin", () => {
  beforeEach(kosongkan);
  const EMAIL = "redaksi@contoh.invalid";
  const SANDI = "sandi uji yang panjang";

  it("kata sandi disimpan sebagai hash bergaram", async () => {
    const [a, b] = await Promise.all([hashSandi(SANDI), hashSandi(SANDI)]);
    expect(a).not.toBe(b);
    expect(a).not.toContain(SANDI);
    expect(await sandiCocok(SANDI, a)).toBe(true);
    expect(await sandiCocok(`${SANDI} `, a)).toBe(false);
    expect(await sandiCocok(SANDI, "")).toBe(false);
  });

  it("masuk, sesi, dan keluar", async () => {
    expect(await simpanAkun(db, " Redaksi@Contoh.invalid ", SANDI)).toBe("baru");
    expect(await daftarAkun(db)).toEqual([EMAIL]);
    expect(await masukAkun(db, EMAIL, "salah semua ini")).toBeNull();
    expect(await masukAkun(db, "lain@contoh.invalid", SANDI)).toBeNull();
    const token = await masukAkun(db, "REDAKSI@contoh.invalid", SANDI);
    expect(await sesiSah(db, token as string)).toBe(true);
    for (const t of [undefined, "", "tebakan", `${token}x`]) expect(await sesiSah(db, t)).toBe(false);
    // Yang tersimpan bukan token yang ada di kuki.
    expect(JSON.stringify(await db.q("select tanda from admin_sesi"))).not.toContain(token);
    await keluarAkun(db, token as string);
    expect(await sesiSah(db, token as string)).toBe(false);
  });

  it("sesi berakhir sesudah 8 jam, dan mengganti kata sandi mengakhiri semua sesi", async () => {
    await simpanAkun(db, EMAIL, SANDI);
    const token = (await masukAkun(db, EMAIL, SANDI)) as string;
    const [{ jam }] = await db.q<{ jam: number }>(
      "select round(extract(epoch from kedaluwarsa - now()) / 3600)::int as jam from admin_sesi",
    );
    expect(jam).toBe(8);
    await db.q("update admin_sesi set kedaluwarsa = now() - interval '1 second'");
    expect(await sesiSah(db, token)).toBe(false);
    const kedua = (await masukAkun(db, EMAIL, SANDI)) as string;
    expect(await db.q("select count(*)::int as n from admin_sesi")).toEqual([{ n: 1 }]);
    expect(await simpanAkun(db, EMAIL, "kata sandi baru sekali")).toBe("diubah");
    expect(await sesiSah(db, kedua)).toBe(false);
    expect(await masukAkun(db, EMAIL, SANDI)).toBeNull();
    const ketiga = (await masukAkun(db, EMAIL, "kata sandi baru sekali")) as string;
    expect(await hapusAkun(db, EMAIL)).toBe(true);
    expect(await sesiSah(db, ketiga)).toBe(false);
    expect(await hapusAkun(db, EMAIL)).toBe(false);
  });

  it("menolak kata sandi pendek dan email yang salah tulis", async () => {
    await expect(simpanAkun(db, EMAIL, "pendek")).rejects.toThrow(/12 karakter/);
    await expect(simpanAkun(db, "bukan email", SANDI)).rejects.toThrow(/email/);
    expect(await daftarAkun(db)).toEqual([]);
  });
});

describe("basis data putus", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_MODE_CONTOH", "1");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    delete (globalThis as Record<string, unknown>).__bchBacaan;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    delete (globalThis as Record<string, unknown>).__bchBacaan;
  });
  const putus = () => Promise.reject(new Error("putus"));

  it("memakai bacaan terakhir yang berhasil", async () => {
    expect(await aman("uji", async () => [1, 2])).toEqual([1, 2]);
    expect(await aman("uji", putus)).toEqual([1, 2]);
  });
  it("tanpa bacaan terakhir melempar galat, supaya halaman yang sudah jadi tidak diganti halaman kosong", async () => {
    await expect(aman("uji", putus)).rejects.toThrow("putus");
  });
  it("saat build dianggap kosong, supaya situs tetap bisa dibangun", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(await aman("uji", putus)).toEqual([]);
  });
});
