// Gambar delapan babak dan selingan penduduk di halaman Sejarah Batam. Bentuk pulaunya dari tools/peta/peta_sejarah.py
// (OpenStreetMap), dan labelnya berangkat dari persen yang dicetak skrip itu. Nama pulau digeser ke sisi pulau yang
// bebas dari jalan atau ke laut di sebelahnya; tes e2e memeriksa tidak ada nama yang menyentuh jalan dan jembatan.
import type { ReactNode } from "react";
import { PENDUDUK, type MetodePenduduk } from "./data";

const HITAM = "#111";
const GARIS = { stroke: HITAM, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Label di atas peta. `x` dan `y` dalam persen lebar dan tinggi petanya; `arah` menentukan sisi label dari titiknya. */
type Label = {
  nama: string;
  x: number;
  y: number;
  arah?: "kanan" | "kiri" | "bawah";
  titik?: boolean;
  besar?: boolean;
};

function Peta({
  berkas,
  w,
  h,
  label,
  kelas,
  children,
}: {
  berkas: string;
  w: number;
  h: number;
  label: Label[];
  kelas?: string;
  children?: ReactNode;
}) {
  return (
    <div className={kelas ? `bk-peta ${kelas}` : "bk-peta"} style={{ aspectRatio: `${w} / ${h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG kecil, tidak perlu diperkecil */}
      <img src={`/grafis/sejarah/${berkas}.svg`} alt="" width={w} height={h} loading="lazy" decoding="async" />
      {label.map((l) => (
        <span
          key={l.nama}
          className="bk-label"
          data-arah={l.arah}
          data-titik={l.titik ? "" : undefined}
          data-besar={l.besar ? "" : undefined}
          style={{ left: `${l.x}%`, top: `${l.y}%` }}
        >
          {l.nama}
        </span>
      ))}
      {children}
    </div>
  );
}

/** 1. Hanya Nongsa yang ditandai; warnanya memudar karena batas "rantau sekitarnya" tidak dijelaskan di surat itu. */
const Mandat = () => (
  <Peta
    berkas="nongsa"
    w={640}
    h={381}
    label={[
      { nama: "Nongsa", x: 45, y: 34.5, arah: "kanan", titik: true, besar: true },
      { nama: "Pulau Batam", x: 36.8, y: 63 },
      { nama: "Singapura", x: 0, y: 6.5, arah: "kanan" },
      { nama: "Pulau Bintan", x: 87, y: 58.1 },
    ]}
  />
);

/** 2. Ilustrasi Codex. Angkanya ditulis di gambar, tanpa keterangan satu gambar berarti berapa bata. */
const Bata = () => (
  <div className="bk-lukis">
    <p className="bk-besar">
      <strong>30.000</strong> bata per hari
    </p>
    {/* eslint-disable-next-line @next/next/no-img-element -- dua ukuran sudah disiapkan di srcSet */}
    <img
      src="/grafis/sejarah/pabrik-bata.webp"
      srcSet="/grafis/sejarah/pabrik-bata-kecil.webp 640w, /grafis/sejarah/pabrik-bata.webp 1200w"
      sizes="(max-width: 800px) 94vw, 600px"
      alt=""
      width={1200}
      height={800}
      loading="lazy"
      decoding="async"
    />
  </div>
);

/** 3. Langkah 1971 diarsir tanpa batas karena peta lampiran keputusannya belum pernah kami lihat. */
const Pulau = () => (
  <ol className="bk-tiga">
    {[
      ["1969", "Pertamina masuk"],
      ["1971", "Sebagian pulau"],
      ["1973", "Seluruh pulau"],
    ].map(([tahun, isi]) => (
      <li key={tahun}>
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG kecil, tidak perlu diperkecil */}
        <img
          src={`/grafis/sejarah/batam-${tahun}.svg`}
          alt=""
          width={210}
          height={178}
          loading="lazy"
          decoding="async"
        />
        <p>
          <strong>{tahun}</strong>
          {isi}
        </p>
      </li>
    ))}
  </ol>
);

/** 4. Panjang kedua landasan satu skala; lebarnya tidak. Tahap di antaranya tidak digambar karena catatannya berbeda. */
const PANJANG = 4025;
const Landasan = () => (
  <div className="bk-susun">
    <div className="bk-landasan">
      <p className="bk-besar">
        <strong>700</strong> meter, landasan pertama pada 1973
      </p>
      <div style={{ width: `${(700 / PANJANG) * 100}%` }} />
    </div>
    <div className="bk-landasan">
      <p className="bk-besar">
        <strong>4.025</strong> meter, landasan sekarang
      </p>
      <div>
        <svg viewBox="0 0 62 44" aria-hidden="true">
          <g fill="#fff" strokeWidth="2.5" {...GARIS}>
            <path d="M36 22L21 2H14L23 22L14 42H21Z" />
            <path d="M10 22L5 13H2L4 22L2 31H5Z" />
            <path d="M3 22C7 18 42 17 51 18.5C57 19.5 60 21 60 22C60 23 57 24.5 51 25.5C42 27 7 26 3 22Z" />
          </g>
        </svg>
      </div>
      <ol className="bk-skala" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((k) => (
          <li key={k} style={{ left: `${((k * 1000) / PANJANG) * 100}%` }}>
            {k === 4 ? "4 km" : k}
          </li>
        ))}
      </ol>
    </div>
  </div>
);

/** 5. Jumlah tetesnya debit dibagi 10 liter per detik. Tahunnya ditulis karena kedua sisi bukan satu waktu. */
const Tetes = ({ k, b, hp }: { k: number; b: number; hp?: [number, number] }) => (
  <div
    className="bk-tetes"
    style={{ "--k": k, "--b": b, "--kh": hp?.[0] ?? k, "--bh": hp?.[1] ?? b } as React.CSSProperties}
    data-tetes={k * b}
  />
);
const Waduk = () => (
  <div className="bk-susun">
    <div className="bk-waduk">
      <div>
        <h3>Air per Detik pada 1979</h3>
        <ul>
          <li>
            <p>
              Baloi <b>30 liter</b>
            </p>
            <Tetes k={3} b={1} />
          </li>
          <li>
            <p>
              Nongsa <b>60 liter</b>
            </p>
            <Tetes k={6} b={1} hp={[3, 2]} />
          </li>
          <li>
            <p>
              Sei Harapan <b>210 liter</b>
            </p>
            <Tetes k={7} b={3} />
          </li>
        </ul>
      </div>
      <div>
        <h3>Air per Detik pada 2023</h3>
        <p>
          Duriangkang <b>sekitar 2.200 liter</b>
        </p>
        <Tetes k={20} b={11} />
      </div>
    </div>
  </div>
);

/** 6. 320 hektare dibagi lapangan 105 x 68 meter = 448 lapangan, digambar 28 x 16 (ponsel 16 x 28). */
const Batamindo = () => (
  <div className="bk-susun">
    <p className="bk-besar">
      <strong>320</strong> hektare, kira-kira 448 lapangan bola
    </p>
    <div className="bk-lapangan" />
    <ol className="bk-langkah">
      <li>
        <b>28 Februari 1990</b>
        Batu pertama
      </li>
      <li>
        <b>30 April 1990</b>
        Kontrak pertama, Sumitomo Electric
      </li>
      <li>
        <b>Januari 1991</b>
        Pabrik pertama beroperasi, Thomson
      </li>
    </ol>
  </div>
);

/** 7. Tonton, Nipah, dan Setokok terlalu kecil di peta besar, jadi bagian itu punya peta sendiri dengan nama pulaunya. */
const BESAR: Label[] = [
  { nama: "Batam", x: 24, y: 6.5 },
  { nama: "Rempang", x: 58, y: 56.1, arah: "kiri" },
  { nama: "Galang", x: 69, y: 78, arah: "kiri" },
  { nama: "Galang Baru", x: 76, y: 90.8, arah: "kiri" },
];
const Jembatan = () => (
  <div className="bk-jembatan">
    <div>
      <h3>Sebelum</h3>
      <Peta berkas="barelang-sebelum" w={320} h={419} label={BESAR} />
    </div>
    <div>
      <h3>Sesudah</h3>
      <Peta berkas="barelang" w={320} h={419} label={BESAR} />
    </div>
    <div>
      <h3>Empat Jembatan Menuju Rempang</h3>
      <Peta
        berkas="barelang-dekat"
        w={320}
        h={244}
        label={[
          { nama: "Batam", x: 10, y: 13 },
          { nama: "Tonton", x: 26, y: 36.5, arah: "kiri" },
          { nama: "Nipah", x: 46, y: 36, arah: "kanan" },
          { nama: "Setokok", x: 59, y: 71.5 },
          { nama: "Rempang", x: 88, y: 87.5 },
        ]}
      />
    </div>
  </div>
);

/** 8. Dua lembaga tetap berdampingan sesudah 2019; yang jadi satu adalah pimpinannya. */
function Jalur({ hp }: { hp: boolean }) {
  // Laptop mendatar, ponsel menurun. Jarak antartahun satu skala.
  const t = (tahun: number) => (hp ? 84 + ((tahun - 1983) / 36) * 300 : 34 + ((tahun - 1983) / 36) * 400);
  const temu = t(2019);
  const kota = hp
    ? `M40 ${t(1983)}V${temu - 78}C40 ${temu - 34} 126 ${temu - 44} 126 ${temu}V470`
    : `M${t(1983)} 92H${temu - 92}C${temu - 40} 92 ${temu - 52} 146 ${temu} 146H592`;
  const otorita = hp
    ? `M240 40V${temu - 78}C240 ${temu - 34} 154 ${temu - 44} 154 ${temu}V470`
    : `M8 228H${temu - 92}C${temu - 40} 228 ${temu - 52} 174 ${temu} 174H592`;
  const simpul = (tahun: number, sisi: "kota" | "otorita") => (
    <circle
      cx={hp ? (sisi === "kota" ? 40 : 240) : t(tahun)}
      cy={hp ? t(tahun) : sisi === "kota" ? 92 : 228}
      r="9"
      fill="#FFF6E0"
      strokeWidth="4"
      {...GARIS}
    />
  );
  return (
    <svg
      viewBox={hp ? "0 0 320 480" : "0 -8 600 312"}
      className={hp ? "bk-svg bk-jalur bk-hanya-hp" : "bk-svg bk-jalur bk-hanya-lebar"}
      role="img"
      aria-label="Pemerintah kota menjadi kotamadya administratif pada 1983 dan kota otonom pada 1999. Otorita, yang kemudian menjadi BP Batam, berada di jalur sebelahnya, dengan kawasan perdagangan bebas pada 2007. Sejak 2019 keduanya dipimpin satu orang."
    >
      {[otorita, kota].map((d, i) => (
        <g key={d} fill="none" strokeLinecap="butt" strokeLinejoin="round">
          <path d={d} stroke={HITAM} strokeWidth="32" />
          <path d={d} stroke={i ? "#7FBCF5" : "#FFD12E"} strokeWidth="25" />
        </g>
      ))}
      {simpul(1983, "kota")}
      {simpul(1999, "kota")}
      {simpul(2007, "otorita")}
      <rect
        x={hp ? 104 : temu - 9}
        y={hp ? temu - 9 : 124}
        width={hp ? 72 : 18}
        height={hp ? 18 : 72}
        rx="9"
        fill="#FFF6E0"
        strokeWidth="4"
        {...GARIS}
      />
      {hp ? (
        <>
          <text x="8" y="26" className="n">
            Pemerintah Kota
          </text>
          <text x="240" y="26" textAnchor="middle" className="n">
            Otorita
          </text>
          <text x="68" y={t(1983) + 1} className="t">
            1983
          </text>
          <text x="68" y={t(1983) + 19}>
            Kotamadya
          </text>
          <text x="68" y={t(1983) + 36}>
            administratif
          </text>
          <text x="68" y={t(1999) - 4} className="t">
            1999
          </text>
          <text x="68" y={t(1999) + 14}>
            Kota otonom
          </text>
          <text x="212" y={t(2007) - 14} textAnchor="end" className="t">
            2007
          </text>
          <text x="212" y={t(2007) + 4} textAnchor="end">
            Kawasan
          </text>
          <text x="212" y={t(2007) + 21} textAnchor="end">
            perdagangan bebas
          </text>
          <text x="188" y={temu + 8} className="t">
            2019
          </text>
          <text x="188" y={temu + 27}>
            Satu pimpinan
          </text>
          <text x="264" y={t(2007) + 5} className="n">
            BP
          </text>
          <text x="264" y={t(2007) + 22} className="n">
            Batam
          </text>
        </>
      ) : (
        <>
          <text x={t(1983) - 12} y="8" className="n">
            Pemerintah Kota
          </text>
          <text x={t(1983) - 12} y="32" className="t">
            1983
          </text>
          <text x={t(1983) - 12} y="50">
            Kotamadya
          </text>
          <text x={t(1983) - 12} y="67">
            administratif
          </text>
          <text x={t(1999) - 12} y="32" className="t">
            1999
          </text>
          <text x={t(1999) - 12} y="50">
            Kota otonom
          </text>
          <text x={t(1983) - 12} y="268" className="n">
            Otorita, lalu BP Batam
          </text>
          <text x={t(2007) - 12} y="268" className="t">
            2007
          </text>
          <text x={t(2007) - 12} y="287">
            Kawasan perdagangan bebas
          </text>
          <text x={temu - 9} y="82" className="t">
            2019
          </text>
          <text x={temu - 9} y="102">
            Satu pimpinan
          </text>
        </>
      )}
    </svg>
  );
}

export const GAMBAR_BABAK: Record<string, { warna: string; isi: ReactNode; penuh?: boolean; lebar?: boolean }> = {
  mandat: { warna: "#7FBCF5", isi: <Mandat />, penuh: true },
  "pabrik-bata": { warna: "#FFD12E", isi: <Bata />, penuh: true },
  "proyek-negara": { warna: "#7FBCF5", isi: <Pulau /> },
  bandara: { warna: "#F2684A", isi: <Landasan /> },
  waduk: { warna: "#FFF6E0", isi: <Waduk /> },
  batamindo: { warna: "#FFD12E", isi: <Batamindo /> },
  jembatan: { warna: "#7FBCF5", isi: <Jembatan />, penuh: true, lebar: true },
  bertemu: {
    warna: "#F2684A",
    isi: (
      <>
        <Jalur hp={false} />
        <Jalur hp />
      </>
    ),
  },
};

/** Lima titik selingan penduduk, dari data yang sama dengan grafik lengkapnya. */
const TITIK = PENDUDUK.filter(
  (p) =>
    p.tahun >= 2005 &&
    (p.metode === "sensus_bps" || p.metode === "supas_bps" || (p.metode === "proyeksi_bps" && p.tahun === 2025)),
);

function Tanda({ metode, x, y }: { metode: MetodePenduduk; x: number; y: number }) {
  if (metode === "sensus_bps") return <circle cx={x} cy={y} r="7" fill={HITAM} />;
  if (metode === "supas_bps") return <circle cx={x} cy={y} r="6.5" fill="#FFF6E0" stroke={HITAM} strokeWidth="3" />;
  return (
    <path
      d={`M${x} ${y - 9}L${x + 9} ${y}L${x} ${y + 9}L${x - 9} ${y}Z`}
      fill="#FFD83D"
      stroke={HITAM}
      strokeWidth="3"
    />
  );
}

function BidangSelingan({ hp }: { hp: boolean }) {
  const [w, h, kiri, kanan] = hp ? [330, 230, 30, 34] : [720, 270, 48, 50];
  const [atas, bawah] = [40, 30];
  const fx = (tahun: number) => kiri + ((tahun - 2005) / 20) * (w - kiri - kanan);
  const fy = (n: number) => h - bawah - (n / 1_400_000) * (h - atas - bawah + 10);
  const garis = TITIK.map((t) => `${fx(t.tahun)} ${fy(t.jumlah)}`).join("L");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={hp ? "bk-svg bk-hanya-hp" : "bk-svg bk-hanya-lebar"}
      role="img"
      aria-label="Grafik penduduk Kota Batam 2005 sampai 2025. Angka lengkap ada di tabel Penduduk."
    >
      <path d={`M${fx(2005)} ${h - bawah}L${garis}L${fx(2025)} ${h - bawah}Z`} fill="#7FBCF5" />
      <path d={`M0 ${h - bawah}H${w}`} stroke={HITAM} strokeWidth="2" />
      <path d={`M${garis}`} fill="none" stroke={HITAM} strokeWidth="4" strokeLinejoin="round" />
      {TITIK.map((t) => (
        <g key={t.kunci} textAnchor="middle">
          <Tanda metode={t.metode} x={fx(t.tahun)} y={fy(t.jumlah)} />
          {/* Di ponsel label 2020 pindah ke bawah titiknya supaya tidak menimpa 2015 dan 2025. */}
          <text
            x={fx(t.tahun)}
            y={fy(t.jumlah) + (hp && t.tahun === 2020 ? 25 : -17)}
            fontSize={hp ? 12.5 : 17}
            fontWeight="800"
            fill={HITAM}
          >
            {t.jumlahTeks}
          </text>
          <text x={fx(t.tahun)} y={h - 8} fontSize={hp ? 13 : 15} fill={HITAM}>
            {t.tahun}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function GrafikSelingan() {
  const arti: [MetodePenduduk, string][] = [
    ["sensus_bps", "Sensus"],
    ["supas_bps", "Survei antarsensus"],
    ["proyeksi_bps", "Perkiraan BPS"],
  ];
  return (
    <>
      <BidangSelingan hp={false} />
      <BidangSelingan hp />
      <ul className="bk-kunci">
        {arti.map(([metode, nama]) => (
          <li key={metode}>
            <svg viewBox="0 0 22 22" width="17" height="17" aria-hidden="true">
              <Tanda metode={metode} x={11} y={11} />
            </svg>
            {nama}
          </li>
        ))}
      </ul>
    </>
  );
}
