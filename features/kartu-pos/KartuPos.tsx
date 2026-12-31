"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { KECAMATAN } from "@/lib/data/konstanta";
import { DESAIN, gambarLayar, gambarPilihan, salamDari, versiGambarKartu } from "./desain";

const MAKS_PESAN = 240;
const MAKS_BARIS_PESAN = 6;
const MAKS_BARIS_ALAMAT = 3;

function Depan({ gambar, tempat, cetak = false }: { gambar: string; tempat: string; cetak?: boolean }) {
  return (
    <div className="kp-depan">
      <Image
        src={versiGambarKartu(cetak ? gambar : gambarLayar(gambar))}
        alt=""
        width={cetak ? 1748 : 874}
        height={cetak ? 1240 : 620}
        unoptimized
        loading="eager"
      />
      <p className="kp-salam" data-nama-panjang={tempat.length > 12 || undefined}>
        <span>Salam dari</span>
        {tempat}
      </p>
    </div>
  );
}

function Belakang({ pesan, dari, untuk, alamat }: { pesan: string; dari: string; untuk: string; alamat: string }) {
  const barisAlamat = alamat.split("\n");
  const pesanRapat = pesan.length > 150 || pesan.split("\n").length > 4;
  const alamatRapat = alamat.length + untuk.length > 110;
  return (
    <div className="kp-belakang">
      <p className="kp-jenis">Kartu Pos</p>
      <div className="kp-perangko" aria-hidden="true">Perangko</div>
      <div className="kp-pesan" data-rapat={pesanRapat || undefined}>
        <p>{pesan}</p>
        {dari && <p className="kp-dari">{dari}</p>}
      </div>
      <div className="kp-alamat" data-rapat={alamatRapat || undefined}>
        <p className="kp-untuk">{untuk}</p>
        {Array.from({ length: MAKS_BARIS_ALAMAT }, (_, i) => <p key={i}>{barisAlamat[i] ?? ""}</p>)}
      </div>
      <p className="kp-merek">Barelang.co</p>
    </div>
  );
}

export default function KartuPos() {
  const [desain, setDesain] = useState<string>(DESAIN[0].id);
  const [tempat, setTempat] = useState("Batam");
  const [pesan, setPesan] = useState("");
  const [dari, setDari] = useState("");
  const [untuk, setUntuk] = useState("");
  const [alamat, setAlamat] = useState("");
  const [sisi, setSisi] = useState<"depan" | "belakang">("depan");
  const [menyiapkan, setMenyiapkan] = useState(false);
  const [galatCetak, setGalatCetak] = useState("");
  const lembarCetak = useRef<HTMLDivElement>(null);
  const pilih = DESAIN.find((d) => d.id === desain) ?? DESAIN[0];
  const salam = salamDari(tempat);
  const isian = { pesan, dari, untuk, alamat };
  const pesanTerlaluPanjang = pesan.split("\n").length > MAKS_BARIS_PESAN;
  const alamatTerlaluPanjang = alamat.split("\n").length > MAKS_BARIS_ALAMAT;
  const lihatBelakang = () => {
    setSisi("belakang");
    setGalatCetak("");
  };

  async function cetakKartu() {
    const lembar = lembarCetak.current;
    const gambar = lembar?.querySelector<HTMLImageElement>(".kp-depan img");
    if (!lembar || !gambar || menyiapkan || pesanTerlaluPanjang || alamatTerlaluPanjang) return;
    setMenyiapkan(true);
    setGalatCetak("");
    try {
      await Promise.all([gambar.decode(), document.fonts.ready]);
      lembar.setAttribute("data-ukur", "");
      const isianTerpotong = Array.from(lembar.querySelectorAll<HTMLElement>(".kp-pesan, .kp-alamat"))
        .some((bidang) => bidang.scrollHeight > bidang.clientHeight);
      lembar.removeAttribute("data-ukur");
      if (isianTerpotong) {
        setGalatCetak("Pesan atau alamat tidak muat di kartu. Ringkas teksnya, lalu coba cetak lagi.");
        return;
      }
      window.print();
    } catch {
      setGalatCetak("Cetak belum dapat dibuka. Coba lagi.");
    } finally {
      lembar.removeAttribute("data-ukur");
      setMenyiapkan(false);
    }
  }

  return (
    <>
      <div className="kp-tata">
        <div className="kp-pratinjau" id="pratinjau-kartu">
          <div className="kp-pratinjau-kepala">
            <h2>Pratinjau</h2>
            <div className="kp-sisi" role="group" aria-label="Sisi kartu">
              <button type="button" aria-pressed={sisi === "depan"} onClick={() => setSisi("depan")}>Depan</button>
              <button type="button" aria-pressed={sisi === "belakang"} onClick={lihatBelakang}>Belakang</button>
            </div>
          </div>
          {sisi === "depan"
            ? <Depan gambar={pilih.gambar} tempat={salam} />
            : <Belakang {...isian} />}
          <p className="kp-rincian"><span>{pilih.nama}</span><span>148 × 105 mm</span></p>
        </div>

        <div className="kp-isian">
          <fieldset className="kp-desain">
            <legend>Pilih ilustrasi</legend>
            <div className="kp-pilihan">
              {DESAIN.map((d) => (
                <label key={d.id} data-pilih={d.id === desain || undefined}>
                  <input type="radio" name="desain" value={d.id} checked={d.id === desain} onChange={() => {
                    setDesain(d.id);
                    setSisi("depan");
                  }} />
                  <Image src={versiGambarKartu(gambarPilihan(d.gambar))} alt="" width={320} height={227} unoptimized loading="lazy" />
                  <span>{d.nama}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="kp-form">
            <label className="bch-field">
              Salam dari
              <select className="bch-select" value={tempat} onChange={(e) => {
                setTempat(e.target.value);
                setSisi("depan");
              }}>
                <option value="Batam">Batam</option>
                {KECAMATAN.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </label>
            <label className="bch-field">
              <span className="kp-label-sebaris">Pesan <span aria-hidden="true">{pesan.length}/{MAKS_PESAN}</span></span>
              <textarea className="bch-input" rows={4} maxLength={MAKS_PESAN} value={pesan}
                aria-invalid={pesanTerlaluPanjang || undefined}
                aria-describedby={pesanTerlaluPanjang ? "kp-pesan-galat" : undefined}
                onChange={(e) => { setPesan(e.target.value); lihatBelakang(); }} />
            </label>
            {pesanTerlaluPanjang && <p className="kp-galat" id="kp-pesan-galat">Gunakan paling banyak {MAKS_BARIS_PESAN} baris agar pesan muat di kartu.</p>}
            <div className="kp-nama">
              <label className="bch-field">
                Dari
                <input className="bch-input" maxLength={40} value={dari} onChange={(e) => { setDari(e.target.value); lihatBelakang(); }} />
              </label>
              <label className="bch-field">
                Untuk
                <input className="bch-input" maxLength={60} value={untuk} onChange={(e) => { setUntuk(e.target.value); lihatBelakang(); }} />
              </label>
            </div>
            <label className="bch-field">
              Alamat penerima
              <textarea className="bch-input" rows={3} maxLength={160} value={alamat}
                aria-invalid={alamatTerlaluPanjang || undefined}
                aria-describedby="kp-alamat-catatan"
                onChange={(e) => { setAlamat(e.target.value); lihatBelakang(); }} />
            </label>
            <p className={alamatTerlaluPanjang ? "kp-galat" : "kp-catatan"} id="kp-alamat-catatan">Maksimal tiga baris alamat.</p>
          </div>

          <div className="kp-aksi">
            <button type="button" className="bch-btn kp-tombol" disabled={menyiapkan || pesanTerlaluPanjang || alamatTerlaluPanjang} onClick={cetakKartu}>
              {menyiapkan ? "Menyiapkan cetak" : "Cetak kartu pos"}
            </button>
            <a className="kp-kembali" href="#pratinjau-kartu">Lihat pratinjau ↑</a>
            {galatCetak && <p className="kp-galat" role="status">{galatCetak}</p>}
            <p className="kp-catatan">Cetak A6 dua sisi. Pesan dan alamat tetap di perangkat ini.</p>
          </div>
        </div>
      </div>

      <div className="kp-cetak" ref={lembarCetak} aria-hidden="true">
        <section><Depan gambar={pilih.gambar} tempat={salam} cetak /></section>
        <section><Belakang {...isian} /></section>
      </div>
    </>
  );
}
