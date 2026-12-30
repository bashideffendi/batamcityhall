// Isi tulisan dari editor dashboard, disimpan sebagai pohon JSON. Bentuknya sama dengan dokumen Tiptap, tetapi modul
// ini tidak memuat Tiptap: halaman publik hanya memerlukan bentuk dan pembersihnya.
import { z } from "zod";
import { unggahanBerukuran } from "@/lib/gambar-unggahan";

export const MAKS_KARAKTER = 60_000;
const MAKS_BLOK = 600;
const MAKS_DALAM = 8;

// Karakter kendali, penanda arah teks, dan karakter tanpa lebar sering ikut saat menyalin dari dokumen lain.
const TAK_TERLIHAT = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
export const teksBersih = (s: string) => s.replace(TAK_TERLIHAT, "").replace(/\u00A0/g, " ");

/** Tautan yang boleh ditulis di tulisan: https atau halaman situs ini. Selain itu null. */
export function hrefAman(masukan: unknown): string | null {
  if (typeof masukan !== "string") return null;
  const s = masukan.trim();
  if (s.length > 1000 || /[\s"'<>\\]/.test(s)) return null;
  // "//host" dibaca peramban sebagai situs lain, jadi bukan alamat di situs ini.
  if (s.startsWith("/")) return s.startsWith("//") ? null : s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password ? s : null;
  } catch {
    return null;
  }
}

export const SkemaGambar = z.object({
  src: z.string().max(1000).refine(unggahanBerukuran, { error: "Alamat gambar tidak dikenal." }),
  w: z.number().int().positive(),
  h: z.number().int().positive(),
  /** Isi gambar dalam teks, untuk pembaca layar. */
  alt: z.string().trim().max(300, { error: "Teks alternatif paling banyak 300 karakter." }),
  ket: z.string().trim().max(400, { error: "Keterangan paling banyak 400 karakter." }),
  kredit: z.string().trim().max(160, { error: "Kredit paling banyak 160 karakter." }),
});
export type GambarTulisan = z.output<typeof SkemaGambar>;

/** Infografik disisipkan menurut alamatnya. Gambar, sumber, dan isi teksnya dibaca dari infografiknya, jadi perubahannya ikut tampil. */
const SkemaSisipan = z.object({ slug: z.string().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: "Infografik tidak dikenal." }) });

const SkemaTanda = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }),
  z.object({ type: z.literal("italic") }),
  z.object({ type: z.literal("link"), attrs: z.object({ href: z.string().refine((s) => hrefAman(s) !== null) }) }),
]);
const SkemaSebaris = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string().min(1), marks: SkemaTanda.array().optional() }),
  z.object({ type: z.literal("hardBreak") }),
]);
const SkemaParagraf = z.object({ type: z.literal("paragraph"), content: SkemaSebaris.array().min(1) });
const SkemaBlok = z.discriminatedUnion("type", [
  SkemaParagraf,
  z.object({ type: z.literal("heading"), attrs: z.object({ level: z.literal(2) }), content: SkemaSebaris.array().min(1) }),
  z.object({ type: z.literal("blockquote"), content: SkemaParagraf.array().min(1) }),
  // Bahan dan langkah resep. Hanya ada di tulisan repo: editor dashboard mengurai daftar menjadi paragraf.
  z.object({ type: z.literal("daftar"), attrs: z.object({ urut: z.boolean() }), content: SkemaParagraf.array().min(1) }),
  z.object({ type: z.literal("gambar"), attrs: SkemaGambar }),
  z.object({ type: z.literal("infografik"), attrs: SkemaSisipan }),
]);

export type Tanda = z.output<typeof SkemaTanda>;
export type Sebaris = z.output<typeof SkemaSebaris>;
type Paragraf = z.output<typeof SkemaParagraf>;
export type Blok = z.output<typeof SkemaBlok>;
type Benda = Extract<Blok, { attrs: object; content?: undefined }>;
/** Gambar dan infografik: blok tanpa teks yang bisa disunting. */
const benda = (b: Blok): b is Benda => b.type === "gambar" || b.type === "infografik";
/** Kutipan dan daftar: isinya beberapa paragraf. */
const berparagraf = (b: Blok) => b.type === "blockquote" || b.type === "daftar";
export type Dok = { type: "doc"; content: Blok[] };

export const DOK_KOSONG: Dok = { type: "doc", content: [] };

type Simpul = { type?: unknown; text?: unknown; attrs?: Record<string, unknown> | null; marks?: unknown; content?: unknown };
const anak = (n: Simpul): Simpul[] => (Array.isArray(n.content) ? n.content.filter((x) => x && typeof x === "object") : []);

function tandaBersih(marks: unknown): Tanda[] {
  if (!Array.isArray(marks)) return [];
  // Satu tanda per jenis: tautan di dalam tautan bukan HTML yang sah.
  const hasil = new Map<string, Tanda>();
  for (const m of marks as Simpul[]) {
    if (m?.type === "bold" || m?.type === "italic") hasil.set(m.type, { type: m.type });
    const href = m?.type === "link" && hrefAman(m.attrs?.href);
    if (href) hasil.set("link", { type: "link", attrs: { href } });
  }
  return [...hasil.values()];
}

function sebarisBersih(daftar: Simpul[]): Sebaris[] {
  const hasil: Sebaris[] = [];
  for (const n of daftar) {
    if (n.type === "hardBreak") hasil.push({ type: "hardBreak" });
    if (n.type !== "text" || typeof n.text !== "string") continue;
    const text = teksBersih(n.text);
    if (!text) continue;
    const marks = tandaBersih(n.marks);
    hasil.push(marks.length ? { type: "text", text, marks } : { type: "text", text });
  }
  // Pindah baris di awal dan akhir paragraf hanya menambah ruang kosong.
  while (hasil[0]?.type === "hardBreak") hasil.shift();
  while (hasil.at(-1)?.type === "hardBreak") hasil.pop();
  return hasil.some((s) => s.type === "text" && s.text.trim()) ? hasil : [];
}

const SEBARIS = new Set(["text", "hardBreak"]);

function blokBersih(n: Simpul, dalam: number): Blok[] {
  if (dalam > MAKS_DALAM) return [];
  if (n.type === "gambar") {
    const a = n.attrs ?? {};
    const teks = (v: unknown) => (typeof v === "string" ? teksBersih(v) : "");
    const g = SkemaGambar.safeParse({ ...a, alt: teks(a.alt), ket: teks(a.ket), kredit: teks(a.kredit) });
    return g.success ? [{ type: "gambar", attrs: g.data }] : [];
  }
  if (n.type === "infografik") {
    const s = SkemaSisipan.safeParse(n.attrs);
    return s.success ? [{ type: "infografik", attrs: s.data }] : [];
  }
  const isi = anak(n);
  if (n.type === "blockquote") {
    // Kutipan hanya berisi paragraf. Subjudul di dalamnya menjadi paragraf, gambar dan infografik dipindah ke bawahnya.
    const paragraf: Paragraf[] = [];
    const bawah: Blok[] = [];
    for (const b of isi.flatMap((x) => blokBersih(x, dalam + 1))) {
      if (benda(b)) bawah.push(b);
      else if (berparagraf(b)) paragraf.push(...b.content);
      else paragraf.push({ type: "paragraph", content: b.content });
    }
    return paragraf.length ? [{ type: "blockquote", content: paragraf }, ...bawah] : bawah;
  }
  // Susunan yang tidak dikenal (daftar, tabel) diurai menjadi paragraf, supaya teksnya tidak hilang.
  if (isi.some((x) => !SEBARIS.has(String(x.type)))) return isi.flatMap((x) => blokBersih(x, dalam + 1));
  const content = sebarisBersih(n.type === "text" ? [n] : isi);
  if (!content.length) return [];
  return n.type === "heading" ? [{ type: "heading", attrs: { level: 2 }, content }] : [{ type: "paragraph", content }];
}

/** Hanya simpul, tanda, dan atribut yang dikenal yang tersisa. Sisanya dibuang, teksnya dipertahankan. */
export function bersihkanDok(masukan: unknown): Dok {
  const akar = (masukan ?? {}) as Simpul;
  return { type: "doc", content: anak(akar).flatMap((n) => blokBersih(n, 0)) };
}

/** Keterangan lalu kredit, dalam satu baris di bawah gambar. */
export const ketDanKredit = (g: Pick<GambarTulisan, "ket" | "kredit">) =>
  [g.ket && !/[.?”"…)]$/.test(g.ket) ? `${g.ket}.` : g.ket, g.kredit].filter(Boolean).join(" ");

const teksSebaris = (s: Sebaris[]) => s.map((x) => (x.type === "text" ? x.text : " ")).join("");

/** Teks tiap blok, tanpa keterangan gambar dan infografik. */
export const teksDok = (d: Dok): string[] =>
  d.content.flatMap((b) => {
    if (benda(b)) return [];
    return berparagraf(b) ? b.content.map((p) => teksSebaris(p.content)) : [teksSebaris(b.content)];
  });

export const gambarDok = (d: Dok): GambarTulisan[] => d.content.flatMap((b) => (b.type === "gambar" ? [b.attrs] : []));

/** Alamat infografik yang disisipkan, menurut urutannya di tulisan. */
export const infografikDok = (d: Dok): string[] => [...new Set(d.content.flatMap((b) => (b.type === "infografik" ? [b.attrs.slug] : [])))];

export const tautanDok = (d: Dok): string[] =>
  d.content
    .flatMap((b) => (benda(b) ? [] : berparagraf(b) ? b.content.flatMap((p) => p.content) : b.content))
    .flatMap((s) => (s.type === "text" ? (s.marks ?? []) : []))
    .flatMap((m) => (m.type === "link" ? [m.attrs.href] : []));

export const jumlahKata = (d: Dok) => teksDok(d).join(" ").split(/\s+/).filter(Boolean).length;

/** Dibersihkan dulu, lalu hasilnya diperiksa bentuknya. */
export const SkemaDok = z
  .unknown()
  .transform(bersihkanDok)
  .pipe(
    z.object({
      type: z.literal("doc"),
      content: SkemaBlok.array().max(MAKS_BLOK, { error: `Isi paling banyak ${MAKS_BLOK} bagian.` }),
    }),
  )
  .refine((d) => teksDok(d).join("").length <= MAKS_KARAKTER, { error: "Isi tulisan terlalu panjang." });
