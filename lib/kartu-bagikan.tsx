// Gambar 1200×630 yang muncul saat tautan dibagikan (WhatsApp, Facebook, X). Hanya di server.
// Keluarannya JPEG: PNG dari ImageResponse berukuran beberapa ratus KB, sedangkan WhatsApp sering tidak menampilkan
// gambar yang besar. Warna dari token siang, karena kartunya tidak ikut tema.
import { readFile } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { SIMBOL_LOGO } from "@/components/site/Logo";
import { SITE_LOGO, SITE_TAGLINE } from "./site";

export const UKURAN_BAGIKAN = { width: 1200, height: 630 };
const LEBAR_GAMBAR = 500;
const PUBLIK = join(process.cwd(), "public");

const huruf = (paket: string, berkas: string) =>
  readFile(join(process.cwd(), "node_modules/@fontsource", paket, "files", berkas));

/** Berkas di public/, unggahan (https), atau isinya langsung. Alamat lain diabaikan. */
async function isiGambar(src: string | Buffer): Promise<Buffer | null> {
  if (typeof src !== "string") return src;
  if (src.startsWith("https://")) {
    const r = await fetch(src, { signal: AbortSignal.timeout(6000) });
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  }
  const berkas = normalize(join(PUBLIK, src.split("?")[0]));
  return berkas.startsWith(PUBLIK + sep) ? readFile(berkas) : null;
}

/** Bagian gambar yang dipertahankan. "utuh": tidak dipotong, sisa kotaknya diisi warna pojok gambarnya. "ikon": gambar
 *  berlatar tembus, diletakkan di tengah bidang krem. Angka: tepi kiri potongannya, 0 sampai 1 dari lebar gambar. */
export type Posisi = "top" | "left" | "centre" | "utuh" | "ikon" | number;
const KREM = "#fff7e8";

/** Potongan gambar sebagai data URI JPEG. Satori tidak membaca WebP. Gagal: kartu tetap jadi, tanpa gambar. */
async function potongan(src: string | Buffer | null | undefined, w: number, h: number, posisi: Posisi) {
  if (!src) return null;
  try {
    const isi = await isiGambar(src);
    if (!isi) return null;
    if (posisi === "ikon") return await ikonDiKrem(isi, w, h);
    if (typeof posisi === "number") return await potonganDari(isi, w, h, posisi);
    const jpeg = await sharp(isi)
      .resize(w, h, posisi === "utuh" ? { fit: "contain", background: await warnaPojok(isi) } : { fit: "cover", position: posisi })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 88 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (e) {
    console.error("Gambar bagikan gagal dibaca:", e instanceof Error ? e.message : "galat tidak dikenal");
    return null;
  }
}

async function potonganDari(isi: Buffer, w: number, h: number, mulai: number) {
  const { width = w, height = h } = await sharp(isi).metadata();
  const lebar = Math.min(width, Math.round((height * w) / h));
  const left = Math.min(width - lebar, Math.round(width * mulai));
  const jpeg = await sharp(isi).extract({ left, top: 0, width: lebar, height }).resize(w, h).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

async function ikonDiKrem(isi: Buffer, w: number, h: number) {
  const ikon = await sharp(isi).resize(Math.round(w * 0.76), Math.round(h * 0.76), { fit: "inside" }).toBuffer();
  const jpeg = await sharp({ create: { width: w, height: h, channels: 3, background: KREM } })
    .composite([{ input: ikon, gravity: "centre" }])
    .jpeg({ quality: 88 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

async function warnaPojok(isi: Buffer) {
  const [r, g, b] = await sharp(isi).extract({ left: 0, top: 0, width: 1, height: 1 }).flatten({ background: "#ffffff" }).raw().toBuffer();
  return { r, g, b };
}

/** Judul panjang mengecil supaya tetap muat. */
export const ukuranJudul = (judul: string) =>
  judul.length <= 38 ? 68 : judul.length <= 70 ? 56 : judul.length <= 110 ? 46 : 38;

export async function kartuBagikan(k: {
  kicker: string;
  judul: string;
  gambar?: string | Buffer | null;
  posisi?: Posisi;
}): Promise<Response> {
  const [serif, sans, tebal, gambar] = await Promise.all([
    huruf("newsreader", "newsreader-latin-600-normal.woff"),
    huruf("plus-jakarta-sans", "plus-jakarta-sans-latin-600-normal.woff"),
    huruf("plus-jakarta-sans", "plus-jakarta-sans-latin-800-normal.woff"),
    potongan(k.gambar, LEBAR_GAMBAR * 2, UKURAN_BAGIKAN.height * 2, k.posisi ?? "centre"),
  ]);
  const png = await new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#FFFFFF",
        color: "#161616",
        fontFamily: "Sans",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 48px 48px 56px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, color: "#0B5C8C" }}>{k.kicker}</div>
          <div
            style={{
              display: "flex",
              marginTop: 20,
              fontFamily: "Serif",
              fontSize: ukuranJudul(k.judul),
              lineHeight: 1.12,
              letterSpacing: "-0.015em",
            }}
          >
            {k.judul}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", borderTop: "2px solid #161616", paddingTop: 20 }}>
          <svg width="26" height="33" viewBox="18.5 9 67 84" fill="#161616" style={{ marginRight: 10 }}>
            {SIMBOL_LOGO.map((d) => (
              <path key={d} d={d} />
            ))}
          </svg>
          <span style={{ fontFamily: "Tebal", fontSize: 34, letterSpacing: "-0.02em" }}>{SITE_LOGO.toUpperCase()}</span>
          <span style={{ marginLeft: 18, fontSize: 24, color: "#595959" }}>{SITE_TAGLINE}</span>
        </div>
      </div>
      {gambar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={gambar} alt="" width={LEBAR_GAMBAR} height={UKURAN_BAGIKAN.height} />
      )}
    </div>,
    {
      ...UKURAN_BAGIKAN,
      fonts: [
        { name: "Serif", data: serif, weight: 600, style: "normal" },
        { name: "Sans", data: sans, weight: 600, style: "normal" },
        { name: "Tebal", data: tebal, weight: 800, style: "normal" },
      ],
    },
  ).arrayBuffer();
  const jpeg = await sharp(Buffer.from(png)).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
}
