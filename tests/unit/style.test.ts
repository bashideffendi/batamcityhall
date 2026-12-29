import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { kontras } from "@/features/jalan/trans-data";
import { baseStyle, LUAR_FOKUS, MAP_BOUNDS, PALET, SOURCE_ID, type MapTheme } from "@/features/peta/style";

// Teks status harus terbaca di kedua tema (PEDOMAN 4.2): token gelap tidak boleh mewarisi warna terang.
describe("kontras teks di design_tokens.css", () => {
  const belah = (...jalur: string[]) => {
    const css = readFileSync(join(process.cwd(), ...jalur), "utf8");
    const gelap = css.indexOf('[data-theme="dark"]');
    return { terang: css.slice(css.indexOf(":root"), gelap), gelap: css.slice(gelap) };
  };
  const blok = belah("data", "design", "design_tokens.css");
  // Warna pokok ada di styles/tokens.css; design_tokens.css menunjuk ke sana lewat var(--c-*).
  const pokok = belah("styles", "tokens.css");
  const token = (tema: "terang" | "gelap", nama: string) => {
    const nilai = blok[tema].match(new RegExp(`--bch-${nama}:\\s*(#[0-9A-Fa-f]{6}|var\\((--c-[a-z0-9-]+)\\))`));
    const warna = nilai?.[2] ? pokok[tema].match(new RegExp(`${nilai[2]}:\\s*(#[0-9A-Fa-f]{6})`))?.[1] : nilai?.[1];
    if (!warna) throw new Error(`token ${nama} tidak ada`);
    return warna;
  };

  describe.each(["terang", "gelap"] as const)("tema %s", (tema) => {
    it.each(["ink", "ink-muted", "link", "status-ok", "status-caution", "status-danger"])("%s minimal 4,5 : 1", (nama) => {
      expect(kontras(token(tema, nama), token(tema, "paper"))).toBeGreaterThanOrEqual(4.5);
    });
    // Kartu beranda memakai permukaan pasir, dan data basi memakai latar kuning.
    const c = (nama: string) => pokok[tema].match(new RegExp(`--c-${nama}:\\s*(#[0-9a-f]{6})`))?.[1] ?? "";
    it.each([
      ["ink", "paper-2"],
      ["ink-2", "paper-2"],
      ["accent", "paper-2"],
      ["warn-ink", "warn-bg"],
    ])("%s di atas %s minimal 4,5 : 1", (teks, latar) => {
      expect(kontras(c(teks), c(latar))).toBeGreaterThanOrEqual(4.5);
    });
  });
});

// Teks di kartu Seri Sejarah terbaca di atas warna ubinnya (PEDOMAN 4.2).
it.each([
  ["bata", "#ffffff"],
  ["nila", "#ffffff"],
  ["hutan", "#ffffff"],
  ["arang", "#ffffff"],
  ["pasir", "#161616"],
])("teks di kartu Seri Sejarah warna %s minimal 4,5 : 1", (warna, teks) => {
  const css = readFileSync(join(process.cwd(), "styles", "tokens.css"), "utf8");
  expect(kontras(teks, css.match(new RegExp(`--ubin-${warna}:\\s*(#[0-9a-f]{6})`))?.[1] ?? "")).toBeGreaterThanOrEqual(4.5);
});

const ORIGIN = "http://localhost:3000";
const TEMA: MapTheme[] = ["light", "dark"];

// Mengumpulkan semua nilai string di dalam objek style, termasuk di dalam ekspresi.
function semuaString(nilai: unknown, out: string[] = []): string[] {
  if (typeof nilai === "string") out.push(nilai);
  else if (Array.isArray(nilai)) nilai.forEach((v) => semuaString(v, out));
  else if (nilai && typeof nilai === "object") Object.values(nilai).forEach((v) => semuaString(v, out));
  return out;
}

describe.each(TEMA)("baseStyle %s", (tema) => {
  const style = baseStyle(tema, ORIGIN);
  const layers = style.layers;
  const ids = layers.map((l) => l.id);

  it("memakai URL absolut untuk tile dan glyph", () => {
    const src = style.sources[SOURCE_ID] as { url: string };
    expect(src.url).toBe(`pmtiles://${ORIGIN}/tiles/batam.pmtiles`);
    expect(style.glyphs).toBe(`${ORIGIN}/glyphs/{fontstack}/{range}.pbf`);
  });

  it("id layer unik", () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("tidak ada warna di luar token", () => {
    const token = new Set(Object.values(PALET[tema]).map((c) => c.toLowerCase()));
    const warna = semuaString(layers).filter((s) => /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(s));
    expect(warna.length).toBeGreaterThan(0);
    expect(warna.filter((c) => !token.has(c.toLowerCase()))).toEqual([]);
  });

  it("semua font label punya glyph di public/glyphs", () => {
    const font = new Set<string>();
    for (const l of layers) {
      if (l.type !== "symbol") continue;
      const tf = l.layout?.["text-font"];
      semuaString(tf)
        .filter((s) => /Newsreader|Plus Jakarta/.test(s))
        .forEach((s) => font.add(s));
    }
    expect(font.size).toBeGreaterThan(0);
    for (const f of font) {
      expect(existsSync(join(process.cwd(), "public", "glyphs", f, "0-255.pbf")), f).toBe(true);
    }
  });

  it("tidak bergantung pada sprite", () => {
    expect(style.sprite).toBeUndefined();
    for (const l of layers) {
      if (l.type === "symbol") expect(l.layout?.["icon-image"], l.id).toBeUndefined();
    }
  });

  it("urutan lapisan: jalan, selubung, air, garis pantai, jembatan, label", () => {
    const urutan = ["earth", "buildings", "roads_major", "selubung-luar-fokus", "water", "garis-pantai", "roads_bridges_major"].map((id) =>
      ids.indexOf(id),
    );
    expect(urutan.every((i) => i >= 0)).toBe(true);
    expect(urutan).toEqual([...urutan].sort((a, b) => a - b));
    expect(layers.findIndex((l) => l.type === "symbol")).toBeGreaterThan(ids.indexOf("garis-pantai"));
  });

  it("tanpa garis koordinat dan garis 1 derajat", () => {
    expect(ids.filter((id) => /graticule|garis-1n|waterline/.test(id))).toEqual([]);
  });

  it("selubung memakai warna pulau di luar Batam", () => {
    const selubung = layers.find((l) => l.id === "selubung-luar-fokus");
    expect(selubung?.type === "fill" && selubung.paint?.["fill-color"]).toBe(PALET[tema].landOther);
  });

  it("area luar fokus tidak menyentuh Batam, Rempang, dan Galang", () => {
    const [utara, timur] = LUAR_FOKUS.coordinates.map(([cincin]) => cincin);
    expect(Math.min(...utara.map(([, lat]) => lat))).toBeGreaterThan(1.2);
    expect(Math.min(...timur.map(([lng]) => lng))).toBeGreaterThan(104.18);
  });

});

describe("tema", () => {
  it("warna darat dan laut sesuai token", () => {
    expect(PALET.light.land).toBe("#FFF5E0");
    expect(PALET.light.water).toBe("#E4EFF7");
    expect(PALET.dark.land).toBe("#22201B");
    expect(PALET.dark.water).toBe("#16222C");
  });

  it("bbox mengikuti keputusan research/00", () => {
    expect(MAP_BOUNDS).toEqual([
      [103.55, 0.45],
      [104.75, 1.5],
    ]);
  });
});
