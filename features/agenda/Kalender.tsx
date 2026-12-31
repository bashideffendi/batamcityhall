"use client";

import { useEffect, useMemo, useState } from "react";
import IkonKomik from "@/components/site/IkonKomik";
import { useParamUrl } from "@/features/budaya/useParamUrl";
import type { BarisAgenda } from "@/features/konten/store";
import BarisAcara from "./BarisAcara";
import { JENIS_AGENDA } from "./jenis";
import { bagiKolom, perBulan, sudahLewat, type BulanAcara } from "./susun";

/** Di ponsel hanya dua bulan terdekat yang terbuka. */
const BULAN_TERBUKA = 2;

/** Acara sepanjang tahun sebagai kalender dinding: tiga kolom di laptop, satu di ponsel. Tanpa JavaScript semuanya tampil. */
export default function Kalender({ agenda, hariIni }: { agenda: BarisAgenda[]; hariIni: string }) {
  const { siap, param, tulis } = useParamUrl();
  const jenis = param.get("kategori") ?? "";
  const [dibuka, setDibuka] = useState<string[]>([]);
  const tahunan = useMemo(() => agenda.filter((a) => a.tahunan), [agenda]);
  const pilihan = JENIS_AGENDA.filter((j) => tahunan.some((a) => a.jenis === j.slug));
  const bulan = useMemo(() => perBulan(jenis ? tahunan.filter((a) => a.jenis === jenis) : tahunan, hariIni), [tahunan, jenis, hariIni]);
  const kolom = useMemo(() => bagiKolom(bulan), [bulan]);
  const lipat = (b: BulanAcara) => siap && !jenis && bulan.indexOf(b) >= BULAN_TERBUKA && !dibuka.includes(b.kode);

  const [tujuan, setTujuan] = useState<string | null>(null);
  // Menggulir setelah bulannya benar-benar terbuka, bukan sebelumnya.
  useEffect(() => {
    if (tujuan) document.getElementById(tujuan)?.scrollIntoView();
  }, [tujuan]);

  // Tautan ke satu acara (/things-to-do#cap-go-meh) membuka bulannya lalu acaranya.
  useEffect(() => {
    const buka = () => {
      const el = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
      if (!(el instanceof HTMLDetailsElement)) return;
      const kode = el.closest<HTMLElement>("[data-bulan]")?.dataset.bulan;
      if (kode) setDibuka((d) => [...d, kode]);
      el.open = true;
      setTujuan(el.id);
    };
    buka();
    window.addEventListener("hashchange", buka);
    return () => window.removeEventListener("hashchange", buka);
  }, []);

  return (
    <>
      <div className="ttd-saring" role="group" aria-label="Jenis acara" hidden={!siap}>
        <button type="button" aria-pressed={!jenis} onClick={() => tulis({ kategori: null })}>
          Semua
        </button>
        {pilihan.map((j) => (
          <button key={j.slug} type="button" aria-pressed={jenis === j.slug} onClick={() => tulis({ kategori: jenis === j.slug ? null : j.slug })}>
            <IkonKomik nama={j.ikon} ukuran={26} />
            {j.nama}
          </button>
        ))}
      </div>
      <p className="ttd-ket">Kartu bertulisan Terakhir memuat tanggal penyelenggaraan sebelumnya, sekadar perkiraan waktunya. Tanyakan penyelenggara sebelum datang.</p>
      {bulan.length === 0 && <p>Tidak ada acara untuk jenis ini.</p>}
      <div className="ttd-kalender" data-kolom={kolom.length}>
        {kolom.map((k) => (
          <div key={k[0]?.kode ?? "kosong"} className="ttd-kolom">
            {k.map((b) => (
              <section key={b.kode} className="ttd-bulan" data-bulan={b.kode} data-ini={b.ini || undefined} data-lipat={lipat(b) || undefined} aria-labelledby={`ttd-b-${b.kode}`}>
                <h3 id={`ttd-b-${b.kode}`}>
                  <span>{b.nama}</span>
                  <small>
                    {b.ini && "Bulan ini \u00b7 "}
                    {b.isi.length} acara
                  </small>
                  {lipat(b) && <button type="button" aria-label={`Buka ${b.nama}`} onClick={() => setDibuka((d) => [...d, b.kode])} />}
                </h3>
                <ul>
                  {b.isi.map((a) => (
                    <li key={a.id}>
                      <BarisAcara a={a} hariIni={hariIni} aksen={b.ini && !sudahLewat(a, hariIni)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
