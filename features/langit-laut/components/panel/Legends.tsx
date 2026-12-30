import IkonKomik from "@/components/site/IkonKomik";
import { OFS_MAX_M, OFS_SWH_COLORS, WARNA_RADAR } from "@/features/langit-laut/lib/radar";

// Warna band mengikuti tile gelombang yang diredam di peta (PEDOMAN 5.2), jadi batangnya ikut diredam.
const OFS_GRADIENT = `linear-gradient(to right, ${OFS_SWH_COLORS.map((s, i) => {
  const from = ((s.m / OFS_MAX_M) * 100).toFixed(1);
  const to = (((OFS_SWH_COLORS[i + 1]?.m ?? OFS_MAX_M) / OFS_MAX_M) * 100).toFixed(1);
  return `${s.c} ${from}% ${to}%`;
}).join(", ")})`;
const TITIK_SKALA: { m: number; label: string }[] = [
  { m: 0, label: "0" },
  { m: 1.25, label: "1,25" },
  { m: 2.5, label: "2,5" },
  { m: 4, label: "4" },
  { m: 6, label: "6" },
];

/** Ketebalan warna tanpa mengubah kelas intensitas. */
export function RainOpacity({ opacity, onOpacity }: { opacity: number; onOpacity: (value: number) => void }) {
  return (
    <label className="cu-opacity">
      <span>Tipis</span>
      <input
        className="cu-rng"
        type="range"
        min={0.3}
        max={1}
        step={0.05}
        value={opacity}
        style={{ "--isi": `${((opacity - 0.3) / 0.7) * 100}%` } as React.CSSProperties}
        onChange={(e) => onOpacity(Number(e.target.value))}
        aria-label="Ketebalan Warna Radar"
        aria-valuetext={Math.round(opacity * 100) + "%"}
      />
      <span>Tebal</span>
    </label>
  );
}

// Batas kelas sama dengan echo.ts: r=0, lalu g>=128, lalu g<128.
const RAIN_GRADIENT =
  "linear-gradient(to right, " +
  WARNA_RADAR.map((c, i) => `${c} ${(i / WARNA_RADAR.length) * 100}% ${((i + 1) / WARNA_RADAR.length) * 100}%`).join(", ") +
  ")";

/** Kunci warna hujan di atas peta, selalu terlihat. */
export function LegendaHujan() {
  return (
    <div className="cu-legenda" role="img" aria-label="Warna radar: biru dan hijau tua hujan ringan, hijau dan kuning hujan sedang, jingga sampai ungu hujan lebat">
      <div className="cu-rain-bar" style={{ background: RAIN_GRADIENT }} />
      <div className="cu-rain-classes">
        <span>Ringan</span>
        <span>Sedang</span>
        <span>Lebat</span>
      </div>
    </div>
  );
}

/** Kunci bidang merah di peta. Tema gelap memakai merah tua, jadi nama warnanya ikut tema lewat CSS. */
export function KunciWilayah() {
  return (
    <p className="cu-warning-key">
      <i aria-hidden />
      <span>
        <span className="cu-kunci-terang">Wilayah merah muda</span>
        <span className="cu-kunci-gelap">Wilayah merah tua</span>: hujan di setengah kecamatan atau lebih
      </span>
    </p>
  );
}

/** Skala tinggi gelombang (m) di atas peta. */
export function LegendaGelombang() {
  return (
    <div className="cu-legenda cu-legenda-ombak" role="img" aria-label="Skala tinggi gelombang, 0 sampai 7 meter">
      <div className="cu-skala-batang" style={{ background: OFS_GRADIENT }} />
      <div className="cu-skala-titik">
        {TITIK_SKALA.map((t) => (
          <span key={t.m} style={{ left: `${(t.m / OFS_MAX_M) * 100}%` }}>
            {t.label}
          </span>
        ))}
        <span className="meter">meter</span>
      </div>
    </div>
  );
}

/** Arti warna pin kamera. */
export function LegendaKamera({ adaMati }: { adaMati: boolean }) {
  return (
    <ul className="cu-legenda cu-legenda-kamera">
      <li>
        <i aria-hidden /> Kamera
      </li>
      {adaMati && (
        <li data-mati="">
          <i aria-hidden /> Tidak aktif
        </li>
      )}
    </ul>
  );
}

const KATEGORI = [
  { nama: "Tenang", rentang: "0—0,5 m", dari: 0, atas: 0.5 },
  { nama: "Rendah", rentang: "0,5—1,25 m", dari: 0.5, atas: 1.25 },
  { nama: "Sedang", rentang: "1,25—2,5 m", dari: 1.25, atas: 2.5, ikon: "pompong", ket: "Berisiko bagi perahu kecil" },
  { nama: "Tinggi", rentang: "2,5—4 m", dari: 2.5, atas: 4, ikon: "feri", ket: "Berisiko bagi kapal feri" },
  { nama: "Sangat Tinggi", rentang: "4—6 m", dari: 4, atas: 6 },
  { nama: "Ekstrem", rentang: "lebih dari 6 m", dari: 6, atas: 7 },
];
const warnaTinggi = (m: number) => [...OFS_SWH_COLORS].reverse().find((s) => s.m <= m)?.c ?? OFS_SWH_COLORS[0].c;

/** Tangga gelombang: tinggi tiap kolom sebanding dengan tinggi gelombangnya. `kini` = tinggi sekarang (m). */
export function KategoriGelombang({ kini }: { kini: number | null }) {
  return (
    <section aria-labelledby="cu-kategori">
      <h2 id="cu-kategori" className="bch-judul-seksi">Seberapa Tinggi Gelombangnya</h2>
      <ol className="cu-tangga">
        {KATEGORI.map((k, i) => {
          const sekarang = kini !== null && kini >= k.dari && (kini < k.atas || i === KATEGORI.length - 1);
          return (
            <li key={k.nama} data-kini={sekarang || undefined}>
              <div className="kolom">
                {sekarang && <b className="kini">Sekarang</b>}
                {k.ikon && <IkonKomik nama={k.ikon} ukuran={52} />}
                <i style={{ height: `${(k.atas / OFS_MAX_M) * 100}%`, background: warnaTinggi(k.dari + 0.01) }} aria-hidden />
              </div>
              <b>{k.nama}</b>
              <span>{k.rentang}</span>
              {k.ket && <em>{k.ket}</em>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
