"use client";

import IkonKomik from "@/components/site/IkonKomik";
import { useNow } from "@/features/langit-laut/hooks/useBrowser";
import { useResource } from "@/features/langit-laut/hooks/useResource";
import type { PeringatanCuaca, PeringatanResponse } from "@/features/langit-laut/lib/api-types";
import { aktifPada, bahayaDisebut, daftarNama, lamaTeks, rapikanTeks, waktuWib } from "@/features/langit-laut/lib/peringatan-cuaca";
import { IconWarn } from "./icons";
import PetaKecamatan from "./PetaKecamatan";

const POLL_MS = 2 * 60 * 1000;
const TICK_MS = 30 * 1000;

const paragraf = (s: string) =>
  rapikanTeks(s)
    .split(/\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

function Status({ belum }: { belum: boolean }) {
  return (
    <p className="bch-status pc-poster-status m-0" data-tone="danger">
      <IconWarn className="bch-ikon-status" />
      {belum ? "Akan berlaku" : "Berlaku"}
    </p>
  );
}

function TeksLengkap({ p }: { p: PeringatanCuaca }) {
  return (
    <details className="pc-lipat">
      <summary>Teks Lengkap Peringatan</summary>
      {paragraf(p.deskripsi).map((b) => (
        <p key={b}>{b}</p>
      ))}
    </details>
  );
}

/** Poster satu peringatan untuk Batam: bahayanya, sampai kapan, dan di mana. Teks penerbitnya dilipat di bawah. */
function Poster({ p, now }: { p: PeringatanCuaca; now: number }) {
  const mulai = Date.parse(p.mulai);
  const sampai = Date.parse(p.sampai);
  const belum = mulai > now;
  const maju = belum ? 0 : Math.min(100, ((now - mulai) / Math.max(1, sampai - mulai)) * 100);
  const bahaya = bahayaDisebut(p);
  return (
    <li data-peringatan={p.kode}>
      <article className="pc-poster" data-latar="bahaya">
        <div className="pc-poster-atas">
          <div className="pc-poster-isi">
            <Status belum={belum} />
            <h3>{p.kejadian || p.judul}</h3>
            <p className="pc-poster-sisa">
              {belum ? `Mulai ${lamaTeks(mulai - now)} lagi` : `${lamaTeks(sampai - now)} lagi`}
            </p>
            <div className="pc-garis">
              <span className="pc-garis-batang" aria-hidden="true">
                <i style={{ width: `${maju}%` }} />
              </span>
              <span>Mulai {waktuWib(p.mulai, now)}</span>
              <span>Sampai {waktuWib(p.sampai, now)}</span>
            </div>
            {bahaya.length > 0 && (
              <ul className="pc-bahaya" aria-label="Yang Perlu Diwaspadai">
                {bahaya.map((b) => (
                  <li key={b.nama}>
                    <IkonKomik nama={b.ikon} ukuran={72} />
                    {b.nama}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="pc-poster-peta">
            <PetaKecamatan kena={p.batam} />
            <p>
              <strong>Kecamatan di Batam:</strong> {daftarNama(p.batam)}
            </p>
          </div>
        </div>
        <TeksLengkap p={p} />
      </article>
    </li>
  );
}

/** Peringatan Kepulauan Riau di luar Batam: satu baris bergambar. */
function Baris({ p, now }: { p: PeringatanCuaca; now: number }) {
  const belum = Date.parse(p.mulai) > now;
  return (
    <li className="pc-baris" data-peringatan={p.kode}>
      <IkonKomik nama={bahayaDisebut(p)[0]?.ikon ?? "peringatan"} ukuran={64} />
      <div>
        <Status belum={belum} />
        <h3>{p.kejadian || p.judul}</h3>
        <p className="m-0">
          {waktuWib(p.mulai, now)} sampai {waktuWib(p.sampai, now)}
        </p>
        <TeksLengkap p={p} />
      </div>
    </li>
  );
}

export default function DaftarPeringatan() {
  const now = useNow(TICK_MS);
  const { data, error, load } = useResource<PeringatanResponse>("/api/peringatan-cuaca", POLL_MS, true, false);
  const aktif = aktifPada(data?.peringatan, now);
  const batam = aktif.filter((p) => p.batam.length > 0);
  const lain = aktif.filter((p) => p.batam.length === 0);
  const lamaAda = data?.status === "basi" || (error && !!data);

  return (
    <div className="pc-halaman" data-daftar-peringatan>
      {!data && !error && <p className="m-0">Memuat data</p>}
      {!data && error && (
        <p className="m-0" data-status="gagal">
          Peringatan cuaca belum dapat dimuat, jadi keadaannya belum diketahui.{" "}
          <button type="button" className="bch-tautan-tombol" onClick={() => void load()}>
            Muat Ulang
          </button>
        </p>
      )}
      {lamaAda && (
        <p className="m-0" data-status="basi">
          Data terbaru belum dapat dimuat. Ini data terakhir
          {data?.diambil ? ` pukul ${waktuWib(data.diambil, now)}` : ""}.
        </p>
      )}
      {data?.status === "sebagian" && !error && (
        <p className="m-0" data-status="sebagian">
          Sebagian peringatan belum dapat dimuat, jadi daftar mungkin belum lengkap.
        </p>
      )}

      {data && (
        <>
          <section aria-labelledby="peringatan-batam">
            <h2 id="peringatan-batam" className="sr-only">
              Untuk Batam
            </h2>
            {batam.length ? (
              <ul className="pc-daftar">
                {batam.map((p) => (
                  <Poster key={p.id} p={p} now={now} />
                ))}
              </ul>
            ) : (
              <div className="pc-poster pc-poster-kosong">
                <PetaKecamatan kena={[]} />
                <p>Tidak ada peringatan yang menyebut kecamatan di Batam saat ini.</p>
              </div>
            )}
          </section>
          <section aria-labelledby="peringatan-kepri">
            <h2 id="peringatan-kepri" className="bch-judul-seksi">
              Kepulauan Riau Lainnya
            </h2>
            {lain.length ? (
              <ul className="pc-daftar pc-daftar-baris">
                {lain.map((p) => (
                  <Baris key={p.id} p={p} now={now} />
                ))}
              </ul>
            ) : (
              <p className="m-0">Tidak ada peringatan lain untuk Kepulauan Riau saat ini.</p>
            )}
          </section>
        </>
      )}

      <p className="pc-kecil">Tidak ada peringatan tidak berarti cuaca pasti baik. Hujan lebat bisa datang tanpa peringatan.</p>
    </div>
  );
}
