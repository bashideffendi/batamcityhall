"use client";

import { useState } from "react";
import { JENIS_AGENDA } from "@/features/agenda/jenis";
import { BULAN } from "@/lib/rapi-teks";
import type { BarisAgenda } from "../store";
import { KolomArea, KolomPilih, KolomTeks, Pesan, useKirim } from "./Bersama";

type Isian = {
  id: string | null;
  nama: string;
  jenis: string;
  mulai: string;
  selesai: string;
  tulisan_tanggal: string;
  bulan: string;
  jam: string;
  lokasi: string;
  artis: string;
  penyelenggara: string;
  harga: string;
  tautan: string;
  keterangan: string;
  tahunan: boolean;
  batal: boolean;
  terbit: boolean;
};

const KOSONG: Isian = {
  id: null,
  nama: "",
  jenis: "konser",
  mulai: "",
  selesai: "",
  tulisan_tanggal: "",
  bulan: "",
  jam: "",
  lokasi: "",
  artis: "",
  penyelenggara: "",
  harga: "",
  tautan: "",
  keterangan: "",
  tahunan: false,
  batal: false,
  terbit: true,
};

const keIsian = (b: BarisAgenda): Isian => ({
  id: b.id,
  nama: b.nama,
  jenis: b.jenis,
  mulai: b.mulai ?? "",
  selesai: b.selesai ?? "",
  tulisan_tanggal: b.tulisan_tanggal ?? "",
  bulan: b.bulan ? String(b.bulan) : "",
  jam: b.jam ?? "",
  lokasi: b.lokasi,
  artis: b.artis ?? "",
  penyelenggara: b.penyelenggara ?? "",
  harga: b.harga ?? "",
  tautan: b.tautan ?? "",
  keterangan: b.keterangan ?? "",
  tahunan: b.tahunan,
  batal: b.batal,
  terbit: b.terbit,
});

const tanggalBaris = (b: BarisAgenda) =>
  b.mulai ? `${b.mulai}${b.selesai ? ` sampai ${b.selesai}` : ""}` : (b.tulisan_tanggal ?? "Tanpa tanggal");

export default function AdminAgenda({ baris, hariIni }: { baris: BarisAgenda[]; hariIni: string }) {
  const [f, setF] = useState<Isian>(KOSONG);
  const { galat, pesan, sibuk, kirim } = useKirim();
  const atur = (k: Partial<Isian>) => setF((x) => ({ ...x, ...k }));
  const akan = baris.filter((b) => b.mulai && !b.batal && (b.selesai ?? b.mulai) >= hariIni);
  const sisa = baris.filter((b) => !akan.includes(b));
  const kelompok: [string, BarisAgenda[]][] = [
    ["Akan Datang", akan],
    ["Sepanjang Tahun", sisa.filter((b) => b.tahunan)],
    ["Sudah Lewat", sisa.filter((b) => !b.tahunan)],
  ];

  return (
    <>
      <form
        className="bch-adm-lembar"
        onSubmit={(e) => {
          e.preventDefault();
          kirim({ aksi: "simpan_agenda", data: { ...f, bulan: f.bulan ? Number(f.bulan) : null } }, f.terbit ? "Acara tampil di Things to Do." : "Draf tersimpan.", () => setF(KOSONG));
        }}
      >
        <h2 className="bch-judul-seksi">{f.id ? "Ubah Acara" : "Acara Baru"}</h2>
        <KolomTeks nama="nama" label="Nama Acara" nilai={f.nama} wajib galat={galat.nama} ubah={(v) => atur({ nama: v })} />
        <div className="bch-adm-dua">
          <KolomPilih
            nama="jenis"
            label="Jenis"
            nilai={f.jenis}
            galat={galat.jenis}
            pilihan={JENIS_AGENDA.map((j) => ({ nilai: j.slug, nama: j.nama }))}
            ubah={(v) => atur({ jenis: v })}
          />
          <KolomTeks nama="lokasi" label="Lokasi" nilai={f.lokasi} wajib galat={galat.lokasi} ubah={(v) => atur({ lokasi: v })} />
          <KolomTeks nama="mulai" label="Tanggal Mulai" tipe="date" nilai={f.mulai} wajib={!f.tahunan} galat={galat.mulai} ubah={(v) => atur({ mulai: v })} />
          <KolomTeks nama="selesai" label="Tanggal Selesai" tipe="date" nilai={f.selesai} petunjuk="Kosongkan bila satu hari" galat={galat.selesai} ubah={(v) => atur({ selesai: v })} />
          <KolomTeks nama="jam" label="Jam" nilai={f.jam} petunjuk="Misalnya 19.00 WIB" galat={galat.jam} ubah={(v) => atur({ jam: v })} />
          <KolomTeks nama="harga" label="Harga Tiket" nilai={f.harga} petunjuk="Misalnya Rp150.000 atau Gratis" galat={galat.harga} ubah={(v) => atur({ harga: v })} />
          <KolomTeks nama="penyelenggara" label="Penyelenggara" nilai={f.penyelenggara} galat={galat.penyelenggara} ubah={(v) => atur({ penyelenggara: v })} />
          <KolomTeks nama="tautan" label="Tautan Tiket atau Lokasi" nilai={f.tautan} petunjuk="https:// untuk tiket, /info/tempat/ untuk halaman lokasinya" galat={galat.tautan} ubah={(v) => atur({ tautan: v })} />
        </div>
        {(f.jenis === "konser" || f.artis) && (
          <KolomArea
            nama="artis"
            label="Artis"
            nilai={f.artis}
            petunjuk="Pisahkan dengan koma. Bila lebih dari satu hari, satu baris per hari: Jumat: Perunggu, Barasuara"
            galat={galat.artis}
            ubah={(v) => atur({ artis: v })}
          />
        )}
        <KolomArea nama="keterangan" label="Keterangan" nilai={f.keterangan} galat={galat.keterangan} ubah={(v) => atur({ keterangan: v })} />
        <label className="bch-adm-cek">
          <input type="checkbox" checked={f.tahunan} onChange={(e) => atur({ tahunan: e.target.checked })} />
          Masukkan ke Acara Sepanjang Tahun
        </label>
        {f.tahunan && (
          <div className="bch-adm-dua">
            <KolomTeks
              nama="tulisan_tanggal"
              label="Tulisan di Kartu Tanggal"
              nilai={f.tulisan_tanggal}
              petunjuk="Hanya bila tanggal mulainya kosong, misalnya 27 Ramadan"
              galat={galat.tulisan_tanggal}
              ubah={(v) => atur({ tulisan_tanggal: v })}
            />
            <KolomPilih
              nama="bulan"
              label="Bulan"
              nilai={f.bulan}
              kosong="Berubah-ubah"
              petunjuk="Hanya bila tanggal mulainya kosong"
              galat={galat.bulan}
              pilihan={BULAN.map((n, i) => ({ nilai: String(i + 1), nama: n }))}
              ubah={(v) => atur({ bulan: v })}
            />
          </div>
        )}
        <label className="bch-adm-cek">
          <input type="checkbox" checked={f.batal} onChange={(e) => atur({ batal: e.target.checked })} />
          Acara Dibatalkan
        </label>
        <label className="bch-adm-cek">
          <input type="checkbox" checked={f.terbit} onChange={(e) => atur({ terbit: e.target.checked })} />
          Tampilkan di Situs
        </label>
        <div className="bch-adm-aksi">
          <button type="submit" className="bch-btn" disabled={sibuk}>
            Simpan
          </button>
          {f.id && (
            <button type="button" className="bch-btn" data-variant="ghost" onClick={() => setF(KOSONG)}>
              Batal
            </button>
          )}
        </div>
        <Pesan pesan={pesan} />
      </form>

      {baris.length === 0 && <p>Belum ada acara.</p>}
      {kelompok.map(
        ([judul, isi]) =>
          isi.length > 0 && (
            <section key={judul} className="bch-seksi-rapat">
              <h2 className="bch-judul-seksi">{judul}</h2>
              <ul className="bch-adm-baris">
                {isi.map((b) => (
                  <li key={b.id}>
                    <div>
                      <strong>{b.nama}</strong>
                      <span className="bch-data">
                        {tanggalBaris(b)} · {b.lokasi} · {b.terbit ? "Tampil" : "Draf"}
                      </span>
                    </div>
                    <div className="bch-adm-aksi">
                      <button
                        type="button"
                        className="bch-btn"
                        data-variant="ghost"
                        onClick={() => {
                          setF(keIsian(b));
                          window.scrollTo({ top: 0 });
                        }}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="bch-btn"
                        data-variant="ghost"
                        disabled={sibuk}
                        onClick={() => {
                          if (window.confirm(`Hapus "${b.nama}"? Tidak bisa dibatalkan.`)) kirim({ aksi: "hapus_agenda", id: b.id }, "Acara dihapus.");
                        }}
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </>
  );
}
