"use client";

import IkonKomik from "@/components/site/IkonKomik";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import {
  jamDari,
  kategoriUdara,
  tanggalDari,
  teksPartikel,
  type UdaraResponse,
} from "@/features/langit-laut/lib/udara";

const POLL_MS = 15 * 60 * 1000;
const LATAR_NADA = { ok: "aman", netral: "cerah", caution: "kabur", danger: "bahaya" } as const;

/** Letak angka sekarang di skala 0—300. Batas kategorinya sama dengan tabel Arti Angka. */
function SkalaUdara({ aqi }: { aqi: number }) {
  return (
    <div className="pc-skala-udara" aria-hidden="true">
      <i style={{ left: `${Math.min(100, (aqi / 300) * 100)}%` }} />
      {[50, 100, 150, 200].map((b) => (
        <span key={b} style={{ left: `${(b / 300) * 100}%` }}>
          {b}
        </span>
      ))}
    </div>
  );
}

/** Bagian halaman Kualitas Udara yang bergantung data: angka sekarang dan 24 jam ke depan. */
export default function KualitasUdara() {
  const { data, error, load } = useResource<UdaraResponse>("/api/kualitas-udara", POLL_MS, true, false);
  const kini = data?.status === "ok" ? data.sekarang : null;

  if (!kini) {
    return error ? (
      <p className="m-0" data-status="gagal">
        Data kualitas udara belum dapat dimuat.{" "}
        <button type="button" className="bch-tautan-tombol" onClick={() => void load()}>
          Muat Ulang
        </button>
      </p>
    ) : (
      <p className="m-0 bch-tunggu">Memuat data</p>
    );
  }

  const k = kategoriUdara(kini.aqi);
  const hariIni = tanggalDari(kini.waktu);
  const depan = data?.depan ?? [];
  // Skala batang sampai batas Sedang (100), atau nilai tertinggi bila lebih. Warnanya yang menandai kategori.
  const puncak = Math.max(100, ...depan.map((j) => j.aqi));
  return (
    <div className="pc-halaman" data-udara>
      <section aria-labelledby="udara-sekarang" className="pc-utama pc-utama-lebar" data-latar={LATAR_NADA[k.nada ?? "netral"]} data-udara-sekarang={k.kode}>
        <IkonKomik nama="udara" ukuran={200} className="pc-utama-ikon" />
        <div className="pc-utama-isi">
          <h2 id="udara-sekarang" className="pc-utama-waktu">
            Pukul {jamDari(kini.waktu)} WIB
          </h2>
          <p className="pc-utama-suhu">AQI {kini.aqi}</p>
          <p className="pc-utama-label">{k.label}</p>
          <SkalaUdara aqi={kini.aqi} />
          <p className="pc-utama-kalimat">{k.saran}</p>
        </div>
      </section>

      {depan.length > 0 && (
        <section aria-labelledby="udara-depan">
          <h2 id="udara-depan" className="bch-judul-seksi">
            24 Jam ke Depan
          </h2>
          {/* Di ponsel deretnya digeser, jadi harus bisa dicapai dengan papan tik. */}
          <div className="bch-table-wrap" tabIndex={0} role="group" aria-label="Kualitas udara 24 jam ke depan">
            <table className="pc-batang">
              <caption className="sr-only">Perkiraan kualitas udara setiap 3 jam</caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">AQI</th>
                  <th scope="col">Pukul</th>
                  <th scope="col">Kategori</th>
                </tr>
              </thead>
              <tbody>
                {depan.map((j) => {
                  const kj = kategoriUdara(j.aqi);
                  return (
                    <tr key={j.waktu} data-udara-jam={j.waktu}>
                      <td className="nilai">
                        <span className="tiang" data-kode={kj.kode} style={{ height: `${Math.max(4, (j.aqi / puncak) * 100)}%` }}>
                          <b>{j.aqi}</b>
                        </span>
                      </td>
                      <td className="jam">
                        {jamDari(j.waktu)}
                        {tanggalDari(j.waktu) !== hariIni && " besok"}
                      </td>
                      <td className="ket">{kj.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section aria-labelledby="udara-partikel">
        <h2 id="udara-partikel" className="bch-judul-seksi">
          Debu di Udara
        </h2>
        <dl className="pc-angka">
          <div>
            <dt>PM2.5</dt>
            <dd>{teksPartikel(kini.pm25)}</dd>
          </div>
          <div>
            <dt>PM10</dt>
            <dd>{teksPartikel(kini.pm10)}</dd>
          </div>
          {data?.lalu && (
            <div>
              <dt>24 Jam Terakhir</dt>
              <dd>{data.lalu.min === data.lalu.max ? `AQI ${data.lalu.min}` : `AQI ${data.lalu.min}—${data.lalu.max}`}</dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  );
}
