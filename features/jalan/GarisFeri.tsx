"use client";

import { useState } from "react";
import IkonKomik from "@/components/site/IkonKomik";
import {
  garisWaktu,
  jamTitik,
  kapital,
  keMenit,
  singkatanZona,
  teksInterval,
  teksMenitLagi,
  type Arah,
  type BarisGaris,
  type EntriFeri,
  type PanelGaris,
  type TitikFeri,
} from "./feri-terakhir";
import "./garis-feri.css";

/** Sumbu sama di semua panel, supaya jam yang sama selalu di tempat yang sama. */
const AWAL = 5 * 60;
const AKHIR = 24 * 60;
const JAM_SUMBU = [6, 9, 12, 15, 18, 21];
const letak = (menit: number) => `${((Math.min(AKHIR, Math.max(AWAL, menit)) - AWAL) / (AKHIR - AWAL)) * 100}%`;
/** Jarak tetikus ke batang terdekat yang masih dianggap menunjuknya. */
const JANGKAUAN = 14;

function Garis({ b, kini }: { b: BarisGaris; kini: number }) {
  const [tunjuk, setTunjuk] = useState<TitikFeri | null>(null);
  const cari = (e: React.PointerEvent<HTMLSpanElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    const px = (t: TitikFeri) => Math.abs(((t.menit - AWAL) / (AKHIR - AWAL)) * k.width - (e.clientX - k.left));
    const dekat = b.titik.reduce<TitikFeri | null>((a, t) => (!a || px(t) < px(a) ? t : a), null);
    setTunjuk(dekat && px(dekat) <= JANGKAUAN ? dekat : null);
  };
  return (
    <span className="gf-garis" aria-hidden="true" onPointerMove={cari} onPointerLeave={() => setTunjuk(null)}>
      {JAM_SUMBU.map((j) => (
        <i key={j} className="gf-kisi" style={{ left: letak(j * 60) }} />
      ))}
      {b.operasi && (
        <i
          className="gf-pita"
          style={{ left: letak(keMenit(b.operasi.buka)), right: `calc(100% - ${letak(keMenit(b.operasi.tutup))})` }}
        />
      )}
      <i className="gf-kini" style={{ left: letak(kini) }} />
      {b.titik.map((t, i) => (
        <i
          key={`${t.jam}-${t.operator}-${i}`}
          className="gf-kapal"
          data-lewat={t.lewat || undefined}
          data-ragu={t.ragu || undefined}
          data-berikut={t.berikut || undefined}
          style={{ left: letak(t.menit) }}
        />
      ))}
      {tunjuk && (
        <span className="gf-keterangan" style={{ left: letak(tunjuk.menit) }}>
          <b>{jamTitik(tunjuk.jam)}</b> {tunjuk.operator}
        </span>
      )}
    </span>
  );
}

function Berikutnya({ b }: { b: BarisGaris }) {
  if (b.terganggu) return <span className="gf-jawab"><b data-teks>Terganggu</b></span>;
  if (b.status === "tidak_hari_ini") {
    return (
      <span className="gf-jawab">
        <b data-teks>Tidak berlayar hari ini</b>
        {b.hariTeks && <span>{kapital(b.hariTeks)}</span>}
      </span>
    );
  }
  if (b.berikut) {
    return (
      <span className="gf-jawab">
        <b>{jamTitik(b.berikut.jam)}</b>
        <span className="gf-lagi">{teksMenitLagi(b.berikut.menitLagi)}</span>
        {b.terakhir && <span>{b.terakhir === b.berikut.jam ? "terakhir hari ini" : `terakhir ${jamTitik(b.terakhir)}`}</span>}
      </span>
    );
  }
  if (b.operasi) {
    return (
      <span className="gf-jawab">
        <b data-teks>{b.operasi.buka_kini ? "Ada kapal" : b.status === "habis" ? "Sudah lewat" : `Mulai ${jamTitik(b.operasi.buka)}`}</b>
        {b.operasi.interval && b.status !== "habis" && <span>{teksInterval(b.operasi.interval)}</span>}
        <span>{b.status === "habis" ? `terakhir sekitar ${jamTitik(b.operasi.tutup)}` : `sampai sekitar ${jamTitik(b.operasi.tutup)}`}</span>
      </span>
    );
  }
  return (
    <span className="gf-jawab">
      <b data-teks>Sudah lewat</b>
      {b.terakhir && <span>terakhir {jamTitik(b.terakhir)}</span>}
      {b.besok && <span>besok {jamTitik(b.besok)}</span>}
    </span>
  );
}

function Baris({ b, kini }: { b: BarisGaris; kini: number }) {
  return (
    <li data-rute-garis={b.ruteId} data-status={b.status}>
      <details>
        <summary>
          <span className="gf-rute">
            <b>{b.tujuan}</b>
            <span>dari {b.asal}</span>
          </span>
          <Garis b={b} kini={kini} />
          <Berikutnya b={b} />
          <svg className="gf-panah" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <dl className="gf-rincian">
          {b.rincian.map((r, i) => (
            <div key={`${r.operator}-${i}`}>
              <dt>
                {r.operator ?? "Operator belum tercatat"}
                {r.catatan && <small>{r.catatan}</small>}
              </dt>
              <dd>
                {r.jam.length > 0 ? (
                  r.jam.map((j) => (
                    <span key={j} data-lewat={keMenit(j) < kini || undefined}>
                      {jamTitik(j)}
                    </span>
                  ))
                ) : b.operasi ? (
                  <em>
                    {jamTitik(b.operasi.buka)}—{jamTitik(b.operasi.tutup)}
                  </em>
                ) : (
                  <em>Tidak berlayar hari ini</em>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </li>
  );
}

function Panel({ p }: { p: PanelGaris }) {
  const jam = `${String(Math.floor(p.kini / 60)).padStart(2, "0")}.${String(p.kini % 60).padStart(2, "0")}`;
  return (
    <section className="gf-panel" aria-label={p.nama}>
      <div className="gf-kepala">
        <h3>
          {p.nama}
          <small>{kapital(singkatanZona(p.zona))}</small>
        </h3>
        <div className="gf-sumbu" aria-hidden="true">
          {JAM_SUMBU.map((j) => (
            <span key={j} style={{ left: letak(j * 60) }}>
              {String(j).padStart(2, "0")}
            </span>
          ))}
          {/* Ditahan di dalam panel: sebelum pukul 06.00 dan menjelang tengah malam kapalnya ada di tepi. */}
          <span className="gf-sekarang" style={{ left: `clamp(20px, ${letak(p.kini)}, 100% - 20px)` }}>
            <IkonKomik nama="feri" ukuran={40} />
            <b>{jam}</b>
          </span>
        </div>
      </div>
      <ul>
        {p.baris.map((b) => (
          <Baris key={`${b.ruteId}-${b.asal}-${b.tujuan}`} b={b} kini={p.kini} />
        ))}
      </ul>
    </section>
  );
}

type Props = {
  entri: EntriFeri[];
  now: Date;
  /** Hanya arah ini, tanpa pilihan. Tanpa nilai: pembaca memilih sendiri. */
  arah?: Arah;
};

const PILIHAN: { id: Arah; nama: string }[] = [
  { id: "dari_batam", nama: "Dari Batam" },
  { id: "ke_batam", nama: "Ke Batam" },
];

/**
 * Jadwal feri sebagai garis waktu satu hari: tiap batang satu keberangkatan, garis tegak dan kapalnya jam sekarang.
 * Pertanyaan utamanya, kapal berikutnya jam berapa, dijawab dengan angka di kanan. Baris dibuka untuk jam per operator.
 */
export default function GarisFeri({ entri, now, arah }: Props) {
  const [pilih, setPilih] = useState<Arah>("dari_batam");
  const panel = garisWaktu(entri, now, arah ?? pilih);
  const adaRagu = panel.some((p) => p.baris.some((b) => b.titik.some((t) => t.ragu)));
  return (
    <div className="gf">
      {!arah && (
        <div className="gf-arah" role="group" aria-label="Arah">
          {PILIHAN.map((a) => (
            <button key={a.id} type="button" aria-pressed={pilih === a.id} onClick={() => setPilih(a.id)}>
              {a.nama}
            </button>
          ))}
        </div>
      )}
      {panel.map((p) => (
        <Panel key={p.id} p={p} />
      ))}
      <ul className="gf-legenda" aria-label="Arti Garis">
        <li>
          <i className="gf-kapal" data-berikut /> Berikutnya
        </li>
        <li>
          <i className="gf-kapal" /> Masih ada
        </li>
        <li>
          <i className="gf-kapal" data-lewat /> Sudah lewat
        </li>
        {adaRagu && (
          <li>
            <i className="gf-kapal" data-ragu /> Belum pasti, tanya operator
          </li>
        )}
      </ul>
    </div>
  );
}
