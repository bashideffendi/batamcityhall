// Gambar 1200×630 yang muncul saat tautan dibagikan (WhatsApp, Facebook, X). Hanya di server.
// Keluarannya JPEG: PNG dari ImageResponse berukuran beberapa ratus KB, sedangkan WhatsApp sering tidak menampilkan
// gambar yang besar. Warna dari token siang, karena kartunya tidak ikut tema.
import { readFile } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { SITE_LOGO, SITE_TAGLINE } from "./site";

export const UKURAN_BAGIKAN = { width: 1200, height: 630 };
const LEBAR_GAMBAR = 500;
const PUBLIK = join(process.cwd(), "public");

const huruf = (paket: string, berkas: string) =>
  readFile(join(process.cwd(), "node_modules/@fontsource", paket, "files", berkas));

/** Berkas di public/, unggahan (https), atau data: dari mode contoh. Alamat lain diabaikan. */
async function isiGambar(src: string): Promise<Buffer | null> {
  if (src.startsWith("data:image/")) return Buffer.from(src.slice(src.indexOf(",") + 1), "base64");
  if (src.startsWith("https://")) {
    const r = await fetch(src, { signal: AbortSignal.timeout(6000) });
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  }
  const berkas = normalize(join(PUBLIK, src.split("?")[0]));
  return berkas.startsWith(PUBLIK + sep) ? readFile(berkas) : null;
}

/** Potongan gambar sebagai data URI JPEG. Satori tidak membaca WebP. Gagal: kartu tetap jadi, tanpa gambar. */
async function potongan(src: string | null | undefined, w: number, h: number, posisi: "top" | "left" | "centre") {
  if (!src) return null;
  try {
    const isi = await isiGambar(src);
    if (!isi) return null;
    const jpeg = await sharp(isi)
      .resize(w, h, { fit: "cover", position: posisi })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 88 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (e) {
    console.error("Gambar bagikan gagal dibaca:", e instanceof Error ? e.message : "galat tidak dikenal");
    return null;
  }
}

/** Judul panjang mengecil supaya tetap muat. */
export const ukuranJudul = (judul: string) =>
  judul.length <= 38 ? 68 : judul.length <= 70 ? 56 : judul.length <= 110 ? 46 : 38;

export async function kartuBagikan(k: {
  kicker: string;
  judul: string;
  gambar?: string | null;
  /** Bagian gambar yang dipertahankan saat dipotong. */
  posisi?: "top" | "left" | "centre";
  /** Angka kunci infografik bawaan, menggantikan gambar. */
  sorotan?: { angka: string; ket: string };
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
        <div style={{ display: "flex", alignItems: "baseline", borderTop: "2px solid #161616", paddingTop: 20 }}>
          <span style={{ fontFamily: "Tebal", fontSize: 34, letterSpacing: "0.02em" }}>{SITE_LOGO.toUpperCase()}</span>
          <span style={{ marginLeft: 18, fontSize: 24, color: "#595959" }}>{SITE_TAGLINE}</span>
        </div>
      </div>
      {gambar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={gambar} alt="" width={LEBAR_GAMBAR} height={UKURAN_BAGIKAN.height} />
      )}
      {!gambar && k.sorotan && (
        <div
          style={{
            width: LEBAR_GAMBAR,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: 40,
            background: "#F4EFE6",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Tebal",
              fontSize: k.sorotan.angka.length > 6 ? 84 : 128,
              letterSpacing: "-0.04em",
              color: "#0B5C8C",
            }}
          >
            {k.sorotan.angka}
          </div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 28, lineHeight: 1.3 }}>{k.sorotan.ket}</div>
        </div>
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
