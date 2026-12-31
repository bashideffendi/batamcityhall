import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/site/JsonLd";
import Remah from "@/components/site/Remah";
import { grafLd, kumpulanData } from "@/lib/data-terstruktur";
import {
  cariDataset,
  DATASET,
  isiRingkas,
  lepasKolomKosong,
  pratinjau,
  ringkasJenis,
  sebutanBaris,
  serupa,
  tanggalPanjang,
  tanggalRilis,
  temaDari,
} from "@/features/dataset/data";
import { diagramDari, satuanRapi } from "@/features/dataset/diagram";
import GambarDiagram from "@/features/dataset/GambarDiagram";
import "@/features/dataset/dataset.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return DATASET.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = cariDataset((await params).slug);
  return d ? { title: d.judul, description: `${d.judul}. ${ringkasJenis(d)}, dengan pratinjau isinya. Penyedia: ${d.penyedia}.` } : {};
}

const berisi = (x: [string, string | null | undefined]): x is [string, string] => Boolean(x[1]);
/** Kolom yang isinya angka semua ditulis rata kanan supaya mudah dibandingkan. Kode dan tahun ikut rata kiri. */
const kolomAngka = (isi: string[]) => {
  const ada = isi.filter((v) => v.trim() !== "" && v.trim() !== "-");
  return (
    ada.length > 0 &&
    ada.every((v) => /^-?[\d.]+(,\d+)?$/.test(v.trim())) &&
    !ada.every((v) => /^(\d{4}|\d{1,2}(\.\d{2}){1,3}\.?)$/.test(v.trim()))
  );
};
const gabung = new Intl.ListFormat("id", { type: "conjunction" });

export default async function HalamanDataset({ params }: { params: Promise<{ slug: string }> }) {
  const d = cariDataset((await params).slug);
  if (!d) notFound();
  const tema = temaDari(d.tema);
  const asli = pratinjau(d.slug);
  const p = asli && lepasKolomKosong(asli);
  const diagram = asli && diagramDari(d, asli);
  const mirip = serupa(d);
  const kolom = `${d.kolom.toLocaleString("id-ID")} kolom`;
  const fakta = (
    [
      ["Penyedia", d.penyedia],
      ["Tahun", d.periode],
      ["Satuan", satuanRapi(d.satuan)],
      ["Isi", `${isiRingkas(d)}, ${kolom}`],
    ] as [string, string | null][]
  ).filter(berisi);
  const rincian = (
    [
      ["Produsen Data", d.produsen],
      ["Dirilis Penyedia", tanggalRilis(d.rilis)],
      ["Diambil", tanggalPanjang(d.diambil)],
      ["Lisensi", "Tidak dinyatakan oleh penyedia"],
    ] as [string, string | null][]
  ).filter(berisi);
  const tampil = p?.baris.length ?? 0;
  const angkaDi = p ? p.kolom.map((_, i) => i > 0 && kolomAngka(p.baris.map((b) => b[i]))) : [];
  const penuh = tampil >= d.jumlah;
  const catatanTabel = [
    penuh ? null : `Yang tampil ${tampil.toLocaleString("id-ID")} dari ${isiRingkas(d)}.`,
    d.jenis === "peta" ? `Isinya keterangan tiap ${sebutanBaris(d)}, tanpa bentuk petanya.` : null,
    p?.kosong.length
      ? `Kolom ${gabung.format(p.kosong)} ${penuh ? "kosong di penyedia" : "kosong di baris yang tampil"}, jadi tidak ditulis di sini.`
      : null,
  ].filter(Boolean);

  return (
    <article className="bch-page">
      <JsonLd
        data={grafLd(
          kumpulanData({
            judul: d.judul,
            keterangan: `${d.judul}. ${ringkasJenis(d)}, ${kolom}. Penyedia: ${d.penyedia}.`,
            alamat: `/dataset/${d.slug}`,
            penyedia: d.penyedia,
            periode: d.periode,
          }),
        )}
      />
      <Remah
        jejak={[
          { nama: "Dataset", href: "/dataset" },
          ...(tema ? [{ nama: tema.nama, href: `/dataset/tema/${tema.id}` }] : []),
        ]}
        kini={d.judul}
        tampil={null}
      />
      <h1 className="ds-judul">{d.judul}</h1>

      <dl className="ds-fakta">
        {fakta.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="ds-dua ds-dua-kanan">
        <div className="ds-isi">
          {d.catatan.length > 0 && (
            <section aria-labelledby="ds-catatan" className="ds-catatan">
              <h2 id="ds-catatan">Catatan</h2>
              {d.catatan.map((c) => (
                <p key={c}>{c}</p>
              ))}
            </section>
          )}

          {diagram && (
            <section aria-labelledby="ds-diagram">
              <h2 id="ds-diagram" className="bch-judul-seksi">
                Diagram
              </h2>
              <p className="ds-keterangan">
                {diagram.keterangan}.{diagram.adaPeriodeLain ? " Angka tahun lain ada di tabel." : ""}
              </p>
              <GambarDiagram isi={diagram} label={`Diagram ${d.judul}`} />
            </section>
          )}

          {p && tampil > 0 && (
            <section aria-labelledby="ds-tabel">
              <h2 id="ds-tabel" className="bch-judul-seksi">
                Tabel
              </h2>
              {catatanTabel.length > 0 && <p className="ds-keterangan">{catatanTabel.join(" ")}</p>}
              {p.kolom.length > 3 && (
                <p className={p.kolom.length > 8 ? "ds-keterangan" : "ds-keterangan ds-geser-ponsel"}>
                  Geser tabel ke samping untuk melihat kolom lain.
                </p>
              )}
              {/* Wadah bergulir bisa difokus supaya tabel lebar tetap bisa digeser dengan papan ketik. */}
              <div
                className={`bch-table-wrap ds-tabel${tampil > 15 ? " ds-tabel-panjang" : ""}`}
                tabIndex={0}
                role="region"
                aria-label="Tabel Pratinjau"
              >
                <table className="bch-table">
                  <thead>
                    <tr>
                      {p.kolom.map((k, i) => (
                        <th key={`${k}-${i}`} scope="col" className={angkaDi[i] ? "ds-angka" : undefined}>
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {p.baris.map((b, i) => (
                      <tr key={i}>
                        {b.map((v, j) => (
                          <td key={j} className={angkaDi[j] ? "ds-angka" : undefined}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        <aside className="ds-samping">
          <section aria-labelledby="ds-rincian">
            <h2 id="ds-rincian" className="bch-judul-seksi">
              Rincian
            </h2>
            <dl className="ds-rincian">
              {rincian.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="ds-keterangan">
              Karena lisensinya tidak dinyatakan, berkas lengkapnya belum bisa diunduh dari sini.
            </p>
          </section>
          {mirip.length > 0 && (
            <section aria-labelledby="ds-serupa">
              <h2 id="ds-serupa" className="bch-judul-seksi">
                Dataset Serupa
              </h2>
              <ul className="ds-serupa">
                {mirip.map((x) => (
                  <li key={x.slug}>
                    <Link href={`/dataset/${x.slug}`} prefetch={false}>
                      {x.judul}
                    </Link>
                    <small>{[x.periode, isiRingkas(x)].filter(Boolean).join(" · ")}</small>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </article>
  );
}
