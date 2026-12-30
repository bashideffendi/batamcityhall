"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BacaJuga } from "@/features/jurnal/data";
import { bersihkanDok, jumlahKata } from "@/features/jurnal/dok";
import { TOPIK } from "@/features/jurnal/rubrik";
import { RUBRIK } from "@/lib/rubrik";
import { KECAMATAN } from "@/lib/data/konstanta";
import { versiUkuran } from "@/lib/gambar-unggahan";
import { pecahRujukan, periksaTerbit, type IsiJurnal, type KeadaanJurnal } from "../jurnal";
import { buatSlug } from "../skema";
import { KolomArea, KolomPilih, KolomTeks, TombolUnggah } from "./Bersama";
import IsiEditor from "./IsiEditor";
import KolomGambar from "./KolomGambar";
import PanelTerbit, { StatusSimpan } from "./PanelTerbit";
import Pratinjau from "./Pratinjau";
import Riwayat from "./Riwayat";
import type { PilihanInfografik } from "./SimpulInfografik";
import { useTulisan } from "./useTulisan";
import "./jurnal.css";

export type KelompokBacaan = { nama: string; isi: BacaJuga[] };

type Bagian = {
  isi: IsiJurnal;
  ubah: (k: Partial<IsiJurnal>) => void;
  galat: Record<string, string>;
};

const MAKS_BACAAN = 3;

/** Tiga pilihan Baca Juga. Yang dikosongkan diisi otomatis di halaman tulisan. */
function PilihBacaan({ isi, ubah, galat, bacaan }: Bagian & { bacaan: KelompokBacaan[] }) {
  const [pilih, setPilih] = useState(() => Array.from({ length: MAKS_BACAAN }, (_, n) => isi.terkait[n]?.href ?? ""));
  const semua = new Map([...isi.terkait, ...bacaan.flatMap((k) => k.isi)].map((b) => [b.href, b]));
  const dikenal = new Set(bacaan.flatMap((k) => k.isi.map((b) => b.href)));

  return (
    <fieldset className="jr-bacaan">
      <legend>Baca Juga</legend>
      <p className="bch-tk-petunjuk">Pilihan yang dibiarkan Otomatis diisi tulisan lain, serubrik lebih dulu.</p>
      {pilih.map((href, n) => (
        <select
          key={n}
          className="bch-select"
          aria-label={`Baca Juga ${n + 1}`}
          value={href}
          onChange={(e) => {
            const baru = pilih.with(n, e.target.value);
            setPilih(baru);
            ubah({ terkait: baru.flatMap((h) => semua.get(h) ?? []) });
          }}
        >
          <option value="">Otomatis</option>
          {/* Pilihan lama yang halamannya sudah tidak ada tetap terlihat, supaya bisa diganti. */}
          {href && !dikenal.has(href) && <option value={href}>{semua.get(href)?.judul ?? href}</option>}
          {bacaan.map((k) => (
            <optgroup key={k.nama} label={k.nama}>
              {k.isi.map((b) => (
                <option key={b.href} value={b.href} disabled={b.href !== href && pilih.includes(b.href)}>
                  {b.judul}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      ))}
      {galat.terkait && <p className="bch-tk-galat">{galat.terkait}</p>}
    </fieldset>
  );
}

/** Kolom yang tampil di halaman tulisan, urutannya sama dengan halaman itu. */
function LembarTulisan({ isi, ubah, galat, bacaan, infografik }: Bagian & { bacaan: KelompokBacaan[]; infografik: PilihanInfografik[] }) {
  const [rujukan, setRujukan] = useState(() => isi.rujukan.join("\n"));
  const kata = jumlahKata(isi.dok);
  return (
    <div className="jr-lembar">
      <KolomArea nama="judul" label="Judul" nilai={isi.judul} baris={2} maks={160} galat={galat.judul} ubah={(v) => ubah({ judul: v.replace(/\n/g, " ") })} />
      <KolomArea
        nama="ringkasan"
        label="Ringkasan"
        nilai={isi.ringkasan}
        baris={3}
        maks={300}
        petunjuk="Satu atau dua kalimat di bawah judul"
        galat={galat.ringkasan}
        ubah={(v) => ubah({ ringkasan: v })}
      />
      <section className="jr-utama" aria-labelledby="jr-gambar-utama">
        <h2 id="jr-gambar-utama">Gambar Utama</h2>
        {isi.gambar && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={versiUkuran(isi.gambar.src, "sedang")} alt={isi.gambar.alt} width={isi.gambar.w} height={isi.gambar.h} />
        )}
        <TombolUnggah
          folder="jurnal"
          label={isi.gambar ? "Ganti Gambar" : "Unggah Gambar"}
          hasil={(h) => ubah({ gambar: { ...h, alt: "", ket: "", kredit: "" } })}
        >
          {isi.gambar && (
            <button type="button" className="bch-tk-tautan" onClick={() => ubah({ gambar: null })}>
              Hapus Gambar
            </button>
          )}
        </TombolUnggah>
        {!isi.gambar && <p className="bch-tk-petunjuk">JPG, PNG, WebP, atau AVIF, paling besar 12 MB. Ukurannya diperkecil otomatis.</p>}
        {isi.gambar && <KolomGambar g={isi.gambar} ubah={(k) => isi.gambar && ubah({ gambar: { ...isi.gambar, ...k } })} />}
        {galat.gambar && <p className="bch-tk-galat">{galat.gambar}</p>}
      </section>
      <section className="jr-isi" aria-labelledby="jr-isi">
        <div className="jr-isi-kepala">
          <h2 id="jr-isi">Isi</h2>
          <span>{kata.toLocaleString("id-ID")} kata</span>
        </div>
        <IsiEditor awal={isi.dok} infografik={infografik} ubah={(d) => ubah({ dok: bersihkanDok(d) })} />
        {(galat.isi ?? galat.dok) && <p className="bch-tk-galat">{galat.isi ?? galat.dok}</p>}
      </section>
      <KolomArea
        nama="rujukan"
        label="Rujukan"
        nilai={rujukan}
        baris={5}
        petunjuk="Satu dokumen atau narasumber per baris, tanpa alamat situs. Tampil sesudah isi."
        galat={galat.rujukan}
        ubah={(v) => {
          setRujukan(v);
          ubah({ rujukan: pecahRujukan(v) });
        }}
      />
      <PilihBacaan isi={isi} ubah={ubah} galat={galat} bacaan={bacaan} />
    </div>
  );
}

const pilihan = <T extends string>(daftar: readonly T[]) => daftar.map((n) => ({ nilai: n, nama: n }));

function KeteranganTulisan({ isi, ubah, galat, slugRepo, terkunci }: Bagian & { slugRepo: string[]; terkunci: boolean }) {
  // Yang diketik ditampung apa adanya. Yang tersimpan selalu bentuk alamat yang sah.
  const [alamat, setAlamat] = useState(isi.slug);
  const petunjuk = terkunci
    ? "Tidak bisa diubah, karena tautannya sudah pernah dibagikan"
    : slugRepo.includes(isi.slug)
      ? "Sudah dipakai tulisan lama. Tulisan ini akan menggantikannya."
      : `barelang.co/jurnal/${isi.slug || "…"}`;
  return (
    <section className="jr-panel" aria-labelledby="jr-keterangan">
      <h2 id="jr-keterangan">Keterangan</h2>
      <KolomTeks nama="penulis" label="Penulis" nilai={isi.penulis} maks={80} galat={galat.penulis} ubah={(v) => ubah({ penulis: v })} />
      <KolomPilih
        nama="rubrik"
        label="Rubrik"
        nilai={isi.rubrik}
        petunjuk={RUBRIK.find((r) => r.nama === isi.rubrik)?.ket ?? "Jenis tulisannya"}
        kosong="Pilih Rubrik"
        pilihan={pilihan(RUBRIK.map((r) => r.nama))}
        galat={galat.rubrik}
        ubah={(v) => ubah({ rubrik: v })}
      />
      <KolomPilih nama="topik" label="Topik" nilai={isi.topik} kosong="Pilih Topik" pilihan={pilihan(TOPIK)} galat={galat.topik} ubah={(v) => ubah({ topik: v })} />
      <KolomPilih
        nama="wilayah"
        label="Wilayah"
        nilai={isi.wilayah}
        petunjuk="Tulisannya ikut tampil di halaman kecamatan ini"
        kosong="Seluruh Batam"
        pilihan={pilihan(KECAMATAN)}
        galat={galat.wilayah}
        ubah={(v) => ubah({ wilayah: v })}
      />
      <KolomTeks
        nama="slug"
        label="Alamat"
        nilai={alamat === buatSlug(alamat) ? isi.slug : alamat}
        maks={80}
        mati={terkunci}
        petunjuk={petunjuk}
        galat={galat.slug}
        ubah={(v) => {
          setAlamat(v);
          ubah({ slug: buatSlug(v) });
        }}
      />
    </section>
  );
}

export default function EditorJurnal({
  isiAwal,
  keadaanAwal,
  waktuAwal,
  infografik,
  bacaan,
  slugRepo,
}: {
  isiAwal: IsiJurnal;
  keadaanAwal: KeadaanJurnal | null;
  /** Waktu WIB server saat halaman dibuka. */
  waktuAwal: string;
  /** Infografik yang sudah terbit. */
  infografik: PilihanInfografik[];
  bacaan: KelompokBacaan[];
  /** Alamat tulisan yang tersimpan di berkas repo. */
  slugRepo: string[];
}) {
  const router = useRouter();
  const t = useTulisan(isiAwal, keadaanAwal);
  const { isi, keadaan, simpan, galat, sibuk } = t;
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  // Isi editor dan kolom bertampungan sendiri hanya dibaca saat dipasang, jadi dipasang ulang saat versi lama dikembalikan.
  const [pasangan, setPasangan] = useState(0);
  const terkunci = keadaan?.pernah_terbit ?? false;

  const ubah = (k: Partial<IsiJurnal>) =>
    // Alamat mengikuti judul sampai diubah sendiri atau tulisannya pernah terbit.
    t.ubah(k.judul !== undefined && !terkunci && isi.slug === buatSlug(isi.judul) ? { ...k, slug: buatSlug(k.judul) } : k);

  async function bukaPratinjau(versi?: string) {
    const { beres, keadaan: k } = await t.simpanSekarang();
    if (versi || beres) setPratinjau(k ? `/admin/jurnal/${k.id}/pratinjau${versi ? `?versi=${versi}` : ""}` : null);
  }

  async function keluar() {
    const { beres } = await t.simpanSekarang();
    if (beres || window.confirm("Perubahan terakhir belum tersimpan. Tetap keluar?")) router.push("/admin/jurnal");
  }

  const tombolPratinjau = (
    <button type="button" className="bch-btn" data-variant="ghost" disabled={!keadaan && simpan === "rapi"} onClick={() => void bukaPratinjau()}>
      Pratinjau
    </button>
  );

  return (
    <>
      <div className="jr-kepala">
        <Link
          href="/admin/jurnal"
          prefetch={false}
          onClick={(e) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            void keluar();
          }}
        >
          Semua Tulisan
        </Link>
        {tombolPratinjau}
      </div>
      <h1 className="jr-judul-halaman">{keadaanAwal ? "Ubah Tulisan" : "Tulisan Baru"}</h1>
      <div className="jr-kisi" key={pasangan}>
        <LembarTulisan isi={isi} ubah={ubah} galat={galat} bacaan={bacaan} infografik={infografik} />
        <div className="jr-samping">
          <PanelTerbit
            keadaan={keadaan}
            simpan={simpan}
            periksa={periksaTerbit(
              isi,
              infografik.map((i) => i.slug),
            )}
            galat={galat}
            pesan={t.pesan}
            sibuk={sibuk}
            waktuAwal={waktuAwal}
            lakukan={t.lakukan}
            pakaiYangIni={t.pakaiYangIni}
          />
          <KeteranganTulisan isi={isi} ubah={ubah} galat={galat} slugRepo={slugRepo} terkunci={terkunci} />
          <Riwayat
            id={keadaan?.id}
            sibuk={sibuk}
            sebelumMuat={t.simpanSekarang}
            lihat={(versi) => void bukaPratinjau(versi)}
            kembalikan={async (versi) => {
              const j = await t.lakukan({ aksi: "kembalikan", versi }, "Versi lama dikembalikan.");
              if (j?.ok) setPasangan((n) => n + 1);
              return j?.ok ?? false;
            }}
          />
        </div>
      </div>
      <div className="jr-bawah">
        <StatusSimpan simpan={simpan} keadaan={keadaan} />
        {tombolPratinjau}
        <a className="bch-btn" href="#jr-status">
          Terbitkan
        </a>
      </div>
      {pratinjau && <Pratinjau alamat={pratinjau} tutup={() => setPratinjau(null)} />}
    </>
  );
}
