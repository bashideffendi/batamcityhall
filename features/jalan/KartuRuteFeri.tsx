import { kaidahJudul } from "@/lib/judul";
import { catatanJadwalLama, dataSudahLama, kapital } from "./feri-terakhir";
import type { KartuRute } from "./feri-data";

// Waktu build dipakai untuk catatan jadwal lama di tabel statis; widget menghitung ulang dari jam pengguna.
const SEKARANG = new Date();
const BELUM = "Belum tercatat";

/** Angka pertama di teks harga, "SGD 28" atau "Rp80.500", untuk dibaca sekilas. Rinciannya di dalam baris. */
const hargaRingkas = (harga: string) => harga.match(/(?:SGD |MYR |Rp)[\d.]+(?:,\d+)?/)?.[0].replace(/\.$/, "");

/** Satu rute: nama, harga awal, dan lama perjalanan sebaris. Dibuka untuk rincian dan jadwalnya. */
export default function KartuRuteFeri({ r }: { r: KartuRute }) {
  const ringkas = r.harga && hargaRingkas(r.harga);
  return (
    <details id={r.id} className="jl-kartu-rute" data-rute={r.id}>
      <summary>
        <h4>{kaidahJudul(r.judul)}</h4>
        <span className="harga">
          {r.terganggu ? <b data-nada="danger">Terganggu</b> : ringkas ? <>mulai <b>{ringkas}</b></> : "Harga belum tercatat"}
        </span>
        <span className="lama">{r.durasi}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="isi">
        {r.terganggu && (
          <p className="bch-note" data-tone="danger">
            {r.terganggu}
          </p>
        )}
        <dl className="bch-daftar jl-kartu-fakta">
          {r.harga && (
            <>
              <dt>Harga Mulai dari</dt>
              <dd>{r.harga}</dd>
            </>
          )}
          {r.operator && (
            <>
              <dt>Operator</dt>
              <dd>{r.operator}</dd>
            </>
          )}
        </dl>
        {r.catatan && <p className="jl-kartu-catatan">{r.catatan}</p>}
        {r.jadwal.length > 0 ? (
          <div className="bch-table-wrap">
            <table className="bch-table bch-tabel-tumpuk jl-tabel-jadwal">
              <caption className="jl-caption">Waktu setempat di pelabuhan asal</caption>
              <thead>
                <tr>
                  <th scope="col">Rute</th>
                  <th scope="col">Operator</th>
                  <th scope="col">Jam Berangkat</th>
                  <th scope="col">Lama Perjalanan</th>
                </tr>
              </thead>
              <tbody>
                {r.jadwal.map((j, i) => (
                  <tr key={`${j.rute}-${i}`}>
                    <td data-label="Rute">
                      {j.rute}
                      {(j.perluCek || dataSudahLama(j.tanggal, SEKARANG)) && (
                        <span className="jl-catatan-kecil jl-blok">{catatanJadwalLama(j.tanggal)}</span>
                      )}
                    </td>
                    <td data-label="Operator">{j.operator ?? r.operator ?? BELUM}</td>
                    <td data-label="Jam Berangkat">
                      {j.operasi && <span className="bch-data">{j.operasi}</span>}
                      <span className="jl-jam-daftar bch-data">
                        {j.jam.map((t) => (
                          <span key={`${t.jam}-${t.tanda}`} data-tanda={t.tanda ? "" : undefined}>
                            {t.jam}
                            {t.tanda && <small> {t.tanda}</small>}
                          </span>
                        ))}
                      </span>
                      {j.jam.length > 0 && <span className="jl-zona"> {j.zona ?? "waktu setempat"}</span>}
                      {j.hari && <span className="jl-catatan-kecil jl-blok">{kapital(j.hari)}</span>}
                    </td>
                    <td data-label="Lama Perjalanan" className="bch-data">
                      {r.durasi ?? BELUM}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="jl-jadwal-kosong">Jadwal belum tersedia.</p>
        )}
        {r.link && (
          <a href={r.link} target="_blank" rel="noopener" className="bch-btn" data-variant="ghost">
            Jadwal Operator
          </a>
        )}
      </div>
    </details>
  );
}
