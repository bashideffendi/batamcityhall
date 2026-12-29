// Kiriman warga di PostgreSQL. Perilakunya harus sama dengan buatStoreContoh(): tests/unit/basisdata.test.ts
// menjalankan tes yang sama terhadap keduanya. Halaman publik hanya membaca view tukang_publik dan rekomendasi_publik.
import { idSah, type BasisData, type Kueri } from "@/lib/basisdata";
import {
  hariIni,
  kunciTukang,
  normalKontak,
  ringkasTag,
  samarkanKontak,
  syaratTampil,
  VERSI_PERSETUJUAN,
  type StatusModerasi,
} from "./aturan";
import { GalatTidakAda } from "./galat";
import { hashKontak } from "./hash";
import type { AksiModerasi, InputFoto, InputKoreksi, InputRekomendasi } from "./skema";
import type { Antrean, SeKontak, TukangStore } from "./store";

type BarisTukang = {
  id: string;
  nama: string;
  jasa: string;
  area_kecamatan: string[];
  area_catatan: string | null;
  panggilan: boolean;
  cara_hubungi: string;
  status_moderasi: StatusModerasi;
  izin_tukang_at: Date | null;
  kontak_boleh_tampil: boolean;
  disembunyikan: boolean;
  terakhir_dicek: string | null;
};
type BarisPublik = Pick<
  BarisTukang,
  "id" | "nama" | "jasa" | "area_kecamatan" | "area_catatan" | "panggilan" | "terakhir_dicek"
> & {
  cara_hubungi: string | null;
  jumlah_rekomendasi: number;
  masih_buka: number;
  sudah_pindah: number;
};
type BarisRek = {
  id: string;
  tukang_id: string;
  cerita: string;
  tag: string[];
  kapan_dipakai: string;
  kontak_perekomendasi: string;
  kontak_hash: string;
  status_moderasi: StatusModerasi;
};
type BarisLaporan = {
  id: string;
  tukang_id: string;
  nama: string;
  jenis: "sudah_pindah" | "masalah";
  alasan: string | null;
  dibuat_at: Date;
};
type BarisKoreksi = {
  id: string;
  jenis: string;
  tempat_id: string | null;
  tukang_id: string | null;
  isi: string;
  kontak: string | null;
  dibuat_at: Date;
} & SeKontak;
type BarisFoto = {
  id: string;
  judul: string;
  lokasi: string;
  perkiraan_tahun: string;
  cerita: string | null;
  kredit: string;
  kontak: string | null;
  dibuat_at: Date;
};

type Persetujuan = {
  subjek: "perekomendasi" | "tukang" | "pengirim_koreksi" | "pengirim_foto";
  aksi: "setuju" | "cabut" | "hapus";
  tukang?: string | null;
  rekomendasi?: string;
  catatan?: string | null;
};
const catat = (q: Kueri, p: Persetujuan) =>
  q(
    "insert into log_persetujuan (subjek, aksi, tukang_id, rekomendasi_id, versi_teks, catatan) values ($1, $2, $3, $4, $5, $6)",
    [p.subjek, p.aksi, p.tukang ?? null, p.rekomendasi ?? null, VERSI_PERSETUJUAN, p.catatan ?? null],
  );

/** Menjalankan perubahan pada satu entri. `$1` adalah id-nya. Entri yang tidak ada dijawab GalatTidakAda. */
async function ubahSatu<T = { id: string }>(q: Kueri, id: string, teks: string, nilai: unknown[] = []): Promise<T> {
  const [baris] = idSah(id) ? await q<T>(teks, [id, ...nilai]) : [];
  if (!baris) throw new GalatTidakAda(id);
  return baris;
}

const TABEL_KONTAK = { koreksi: "koreksi_data", foto: "kiriman_foto" } as const;
/** Tempat data yang dicocokkan lewat sidik kontak, beserta subjeknya di log persetujuan. */
const TABEL_PENGIRIM = [
  ["rekomendasi", "perekomendasi"],
  ["kiriman_foto", "pengirim_foto"],
  ["koreksi_data", "pengirim_koreksi"],
] as const;

/** Entri harus sedang tampil, supaya tombol publik tidak bisa menyentuh yang belum lolos moderasi. */
const pastikanTampil = (q: Kueri, id: string) => ubahSatu(q, id, "select id from tukang_publik where id = $1");

async function jalankan(q: Kueri, a: AksiModerasi): Promise<void> {
  const satu = <T = { id: string }>(teks: string, ...nilai: unknown[]) => ubahSatu<T>(q, a.id, teks, nilai);
  switch (a.aksi) {
    case "setujui_rekomendasi":
      await satu("update rekomendasi set status_moderasi = 'disetujui' where id = $1 returning id");
      return;
    case "tolak_rekomendasi":
      await satu("update rekomendasi set status_moderasi = 'ditolak' where id = $1 returning id");
      return;
    case "hapus_rekomendasi":
      await satu("delete from rekomendasi where id = $1 returning id");
      await catat(q, { subjek: "perekomendasi", aksi: "hapus" });
      return;
    case "setujui_tukang":
      await satu(
        "update tukang set status_moderasi = 'disetujui', terakhir_dicek = $2 where id = $1 returning id",
        hariIni(),
      );
      return;
    case "tolak_tukang":
      await satu("update tukang set status_moderasi = 'ditolak' where id = $1 returning id");
      return;
    case "hapus_tukang":
      await satu("delete from tukang where id = $1 returning id");
      await catat(q, { subjek: "tukang", aksi: "hapus" });
      return;
    case "catat_izin":
      await satu(
        "update tukang set izin_tukang_at = now(), kontak_boleh_tampil = $2 where id = $1 returning id",
        a.kontak_boleh_tampil,
      );
      await catat(q, { subjek: "tukang", aksi: "setuju", tukang: a.id, catatan: a.catatan || null });
      return;
    case "cabut_izin":
      await satu("update tukang set izin_tukang_at = null, kontak_boleh_tampil = false where id = $1 returning id");
      await catat(q, { subjek: "tukang", aksi: "cabut", tukang: a.id });
      return;
    case "tandai_dicek":
      await satu("update tukang set terakhir_dicek = $2 where id = $1 returning id", hariIni());
      return;
    case "gabungkan":
      await satu("select id from tukang where id = $1");
      // Digabung ke dirinya sendiri berarti menghapus entri beserta semua rekomendasinya.
      if (a.ke === a.id) throw new GalatTidakAda(a.ke);
      await ubahSatu(q, a.ke, "select id from tukang where id = $1 for update");
      await q("update rekomendasi set tukang_id = $2 where tukang_id = $1", [a.id, a.ke]);
      await q("update laporan set tukang_id = $2 where tukang_id = $1", [a.id, a.ke]);
      await q("delete from tukang where id = $1", [a.id]);
      return;
    case "tinjau_laporan": {
      const { tukang_id } = await satu<{ tukang_id: string }>(
        "update laporan set ditinjau = true where id = $1 returning tukang_id",
      );
      if (!a.tampilkan_lagi) return;
      await q("update tukang set disembunyikan = false where id = $1", [tukang_id]);
      await q("update laporan set ditinjau = true where tukang_id = $1 and jenis = 'masalah'", [tukang_id]);
      return;
    }
    case "selesai_koreksi":
      await satu(
        "update koreksi_data set ditinjau = true, kontak = null, kontak_hash = null where id = $1 returning id",
      );
      return;
    case "hapus_data_pengirim": {
      const { kontak } = await satu<{ kontak: string }>(
        "select kontak from koreksi_data where id = $1 and kontak is not null for update",
      );
      for (const [tabel, subjek] of TABEL_PENGIRIM) {
        const terhapus = await q(`delete from ${tabel} where kontak_hash = $1 returning id`, [hashKontak(kontak)]);
        if (terhapus.length) await catat(q, { subjek, aksi: "hapus" });
      }
      await q("delete from newsletter where email = $1", [normalKontak(kontak)]);
      return;
    }
    case "selesai_foto":
      await satu("update kiriman_foto set ditinjau = true, kontak = null where id = $1 returning id");
      return;
  }
}

export function storeTukangBasisData(db: BasisData): TukangStore {
  return {
    jenis: "basisdata",

    async daftarPublik() {
      const [baris, cerita] = await Promise.all([
        db.q<BarisPublik>(
          `select id, nama, jasa, area_kecamatan, area_catatan, panggilan, cara_hubungi, terakhir_dicek::text as terakhir_dicek,
             jumlah_rekomendasi, masih_buka, sudah_pindah
           from tukang_publik order by tukang_publik.terakhir_dicek desc nulls last, nama`,
        ),
        db.q<Pick<BarisRek, "tukang_id" | "cerita" | "tag" | "kapan_dipakai">>(
          "select tukang_id, cerita, tag, kapan_dipakai from rekomendasi_publik order by dibuat_at",
        ),
      ]);
      return baris.map((b) => {
        const milik = cerita.filter((c) => c.tukang_id === b.id);
        return {
          id: b.id,
          nama: b.nama,
          jasa: b.jasa,
          areaKecamatan: b.area_kecamatan,
          areaCatatan: b.area_catatan,
          panggilan: b.panggilan,
          kontak: b.cara_hubungi,
          jumlahRekomendasi: b.jumlah_rekomendasi,
          cerita: milik.map((c) => ({ teks: c.cerita, tag: c.tag, kapanDipakai: c.kapan_dipakai })),
          tag: ringkasTag(milik.map((c) => c.tag)),
          terakhirDicek: b.terakhir_dicek,
          masihBuka: b.masih_buka,
          sudahPindah: b.sudah_pindah,
        };
      });
    },

    // Data pribadi tidak boleh tersimpan tanpa catatan persetujuannya, jadi keduanya satu transaksi.
    kirimRekomendasi: (i: InputRekomendasi) =>
      db.transaksi(async (q) => {
        const kunci = kunciTukang({
          jasa: i.jasa,
          nama: i.nama_tukang,
          caraHubungi: i.cara_hubungi,
          areaKecamatan: i.area_kecamatan,
        });
        // Kiriman kedua untuk tukang yang sama memakai entri yang ada. "do update" tanpa perubahan, supaya id-nya kembali.
        const [tukang] = await q<{ id: string }>(
          `insert into tukang (kunci, nama, jasa, area_kecamatan, area_catatan, panggilan, cara_hubungi)
           values ($1, $2, $3, $4, $5, $6, $7)
           on conflict (kunci) do update set kunci = excluded.kunci returning id`,
          [kunci, i.nama_tukang, i.jasa, i.area_kecamatan, i.area_catatan, i.panggilan, i.cara_hubungi],
        );
        const [rek] = await q<{ id: string }>(
          `insert into rekomendasi (tukang_id, cerita, tag, kapan_dipakai, kontak_perekomendasi, kontak_hash)
           values ($1, $2, $3, $4, $5, $6) returning id`,
          [tukang.id, i.cerita, i.tag, i.kapan_dipakai, i.kontak_perekomendasi, hashKontak(i.kontak_perekomendasi)],
        );
        await catat(q, { subjek: "perekomendasi", aksi: "setuju", tukang: tukang.id, rekomendasi: rek.id });
      }),

    async kirimSinyal(tukangId, jenis) {
      await pastikanTampil(db.q, tukangId);
      await db.q("insert into laporan (tukang_id, jenis) values ($1, $2)", [tukangId, jenis]);
    },

    laporkanMasalah: (tukangId, alasan) =>
      db.transaksi(async (q) => {
        await pastikanTampil(q, tukangId);
        await q("insert into laporan (tukang_id, jenis, alasan) values ($1, 'masalah', $2)", [tukangId, alasan]);
        await q("update tukang set disembunyikan = true where id = $1", [tukangId]);
      }),

    kirimKoreksi: (i: InputKoreksi) =>
      db.transaksi(async (q) => {
        // Entri yang ditunjuk bisa saja sudah dihapus. Koreksinya tetap dicatat.
        const [tukang] = i.tukang_id
          ? await q<{ id: string }>("select id from tukang where id = $1", [i.tukang_id])
          : [];
        await q(
          "insert into koreksi_data (jenis, tempat_id, tukang_id, isi, kontak, kontak_hash) values ($1, $2, $3, $4, $5, $6)",
          [i.jenis, i.tempat_id, tukang?.id ?? null, i.isi, i.kontak, i.kontak && hashKontak(i.kontak)],
        );
        if (i.kontak) await catat(q, { subjek: "pengirim_koreksi", aksi: "setuju", tukang: tukang?.id });
      }),

    kirimFoto: (i: InputFoto) =>
      db.transaksi(async (q) => {
        await q(
          `insert into kiriman_foto (judul, lokasi, perkiraan_tahun, cerita, kredit, kontak, kontak_hash, punya_hak, izin_tampil)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            i.judul,
            i.lokasi,
            i.perkiraan_tahun,
            i.cerita,
            i.kredit,
            i.kontak,
            hashKontak(i.kontak),
            i.punya_hak,
            i.izin_tampil,
          ],
        );
        await catat(q, { subjek: "pengirim_foto", aksi: "setuju" });
      }),

    async langganan(email) {
      await db.q("insert into newsletter (email) values ($1) on conflict (email) do nothing", [email]);
    },
    async pelanggan() {
      const baris = await db.q<{ email: string; dibuat: Date }>(
        "select email, dibuat from newsletter order by dibuat desc",
      );
      return baris.map((b) => ({ email: b.email, dibuatAt: b.dibuat.toISOString() }));
    },
    async hapusPelanggan(email) {
      await db.q("delete from newsletter where email = $1", [email]);
    },

    async antrean(): Promise<Antrean> {
      const [tukang, rek, laporan, koreksi, foto] = await Promise.all([
        db.q<BarisTukang>(
          `select id, nama, jasa, area_kecamatan, area_catatan, panggilan, cara_hubungi, status_moderasi, izin_tukang_at,
             kontak_boleh_tampil, disembunyikan, terakhir_dicek::text as terakhir_dicek
           from tukang where status_moderasi <> 'ditolak' order by dibuat_at desc`,
        ),
        db.q<BarisRek>(
          "select id, tukang_id, cerita, tag, kapan_dipakai, kontak_perekomendasi, kontak_hash, status_moderasi from rekomendasi order by dibuat_at",
        ),
        db.q<BarisLaporan>(
          `select l.id, l.tukang_id, t.nama, l.jenis, l.alasan, l.dibuat_at from laporan l join tukang t on t.id = l.tukang_id
           where not l.ditinjau and l.jenis <> 'masih_buka' order by l.dibuat_at`,
        ),
        db.q<BarisKoreksi>(
          `select k.id, k.jenis, k.tempat_id, k.tukang_id, k.isi, k.kontak, k.dibuat_at,
             (select count(*)::int from rekomendasi r where r.kontak_hash = k.kontak_hash) as rekomendasi,
             (select count(*)::int from koreksi_data l where l.kontak_hash = k.kontak_hash and l.id <> k.id) as koreksi,
             (select count(*)::int from kiriman_foto f where f.kontak_hash = k.kontak_hash) as foto,
             exists (select 1 from newsletter n where n.email = lower(k.kontak)) as newsletter
           from koreksi_data k where not k.ditinjau order by k.dibuat_at`,
        ),
        db.q<BarisFoto>(
          "select id, judul, lokasi, perkiraan_tahun, cerita, kredit, kontak, dibuat_at from kiriman_foto where not ditinjau order by dibuat_at",
        ),
      ]);

      return {
        tukang: tukang.map((t) => {
          const milik = rek.filter((r) => r.tukang_id === t.id);
          const izinTukangAt = t.izin_tukang_at?.toISOString() ?? null;
          return {
            id: t.id,
            nama: t.nama,
            jasa: t.jasa,
            areaKecamatan: t.area_kecamatan,
            areaCatatan: t.area_catatan,
            panggilan: t.panggilan,
            caraHubungi: t.cara_hubungi,
            statusModerasi: t.status_moderasi,
            izinTukangAt,
            kontakBolehTampil: t.kontak_boleh_tampil,
            disembunyikan: t.disembunyikan,
            terakhirDicek: t.terakhir_dicek,
            syarat: syaratTampil(
              { statusModerasi: t.status_moderasi, izinTukangAt, disembunyikan: t.disembunyikan },
              milik.map((r) => ({ kontakHash: r.kontak_hash, statusModerasi: r.status_moderasi })),
            ),
            rekomendasi: milik.map((r) => ({
              id: r.id,
              cerita: r.cerita,
              tag: r.tag,
              kapanDipakai: r.kapan_dipakai,
              kontakSamaran: samarkanKontak(r.kontak_perekomendasi),
              statusModerasi: r.status_moderasi,
            })),
          };
        }),
        laporan: laporan.map((l) => ({
          id: l.id,
          tukangId: l.tukang_id,
          tukangNama: l.nama,
          jenis: l.jenis,
          alasan: l.alasan,
          dibuatAt: l.dibuat_at.toISOString(),
        })),
        koreksi: koreksi.map((k) => ({
          id: k.id,
          jenis: k.jenis,
          tempatId: k.tempat_id,
          tukangId: k.tukang_id,
          isi: k.isi,
          kontakSamaran: samarkanKontak(k.kontak),
          seKontak: { rekomendasi: k.rekomendasi, koreksi: k.koreksi, foto: k.foto, newsletter: k.newsletter },
          dibuatAt: k.dibuat_at.toISOString(),
        })),
        foto: foto.map((f) => ({
          id: f.id,
          judul: f.judul,
          lokasi: f.lokasi,
          perkiraanTahun: f.perkiraan_tahun,
          cerita: f.cerita,
          kredit: f.kredit,
          kontakSamaran: samarkanKontak(f.kontak),
          dibuatAt: f.dibuat_at.toISOString(),
        })),
      };
    },

    moderasi: (a) => db.transaksi((q) => jalankan(q, a)),

    async bacaKontak(jenis, id) {
      const teks = `select kontak from ${TABEL_KONTAK[jenis]} where id = $1 and kontak is not null`;
      return (await ubahSatu<{ kontak: string }>(db.q, id, teks)).kontak;
    },
  };
}
