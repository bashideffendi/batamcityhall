import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Halaman tulisan dan infografik, gambar bagikan, jejak halaman, dan syarat baca yang berlaku di semua halaman
// (rancang ulang "Editorial Clean" F7 sampai F10). Sumber data luar tidak boleh terpanggil dari tes.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, json: {} }));
});

const TULISAN = "/jurnal/nongsa-dan-mandat-1829";
const POSTER = "/infografik/penduduk-batam-dari-1965";

const ld = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => {
      const d = JSON.parse(s.textContent ?? "{}");
      return (d["@graph"] ?? [d]) as Record<string, unknown>[];
    }),
  );

test("tulisan: penulis, keterangan gambar, Rujukan tanpa tautan, dan Baca Juga", async ({ page }) => {
  await page.goto(TULISAN);
  await expect(page.locator(".bch-tulisan-byline")).toContainText("Terbit 5 November 2026");
  await expect(page.locator(".bch-tulisan-byline").getByRole("link")).toHaveAttribute("href", "/tentang");
  await expect(page.locator("article figcaption")).toHaveText("Ilustrasi cat air, dibuat dengan AI.");
  const rujukan = page.locator(".bch-rujukan");
  expect(await rujukan.getByRole("listitem").count()).toBeGreaterThanOrEqual(3);
  await expect(rujukan.getByRole("link")).toHaveCount(0);
  await expect(page.locator(".bch-baca-juga li")).toHaveCount(3);
  const jenis = (await ld(page)).map((s) => s["@type"]);
  expect(jenis).toEqual(expect.arrayContaining(["NewsArticle", "BreadcrumbList"]));
});

test("tulisan: baris isi tidak lebih dari 80 karakter dan rata kiri", async ({ page }) => {
  await page.goto(TULISAN);
  const p = page.locator("article p", { hasText: "Raja Isa dikenal" });
  // Karakter per baris dihitung dari letak hurufnya di layar.
  const [terpanjang, rata] = await p.evaluate((e) => {
    const baris = new Map<number, number>();
    const teks = e.firstChild!;
    const r = document.createRange();
    for (let i = 0; i < teks.textContent!.length; i++) {
      r.setStart(teks, i);
      r.setEnd(teks, i + 1);
      const y = Math.round(r.getBoundingClientRect().top);
      baris.set(y, (baris.get(y) ?? 0) + 1);
    }
    return [Math.max(...baris.values()), getComputedStyle(e).textAlign] as const;
  });
  expect(terpanjang).toBeGreaterThan(20);
  expect(terpanjang).toBeLessThanOrEqual(80);
  expect(rata).toBe("start");
});

test("tulisan: ponsel mengambil gambar kecil", async ({ page }, info) => {
  test.skip(info.project.name !== "hp");
  await page.goto(TULISAN);
  await expect(page.locator("article figure img")).toHaveAttribute("srcset", /kecil\/cerita-nongsa\.webp 768w/);
});

test("infografik: teks poster terbaca, angkanya ada dalam tabel", async ({ page }) => {
  await page.goto(POSTER);
  const kecil = await page.locator(".ig-figur .ig-poster").evaluate((p) =>
    [...p.querySelectorAll("*")]
      .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
      .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12)
      .map((e) => e.className),
  );
  expect(kecil).toEqual([]);
  const tabel = page.getByRole("table");
  await expect(tabel.getByRole("rowheader").first()).toHaveText("1965");
  await expect(tabel).toContainText("1.394.459");
});

for (const [alamat, kartu] of [
  ["/", "/opengraph-image"],
  [TULISAN, `${TULISAN}/opengraph-image`],
  [POSTER, `${POSTER}/opengraph-image`],
] as const) {
  test(`gambar bagikan ${alamat}: JPEG 1200 x 630 di bawah 300 KB`, async ({ page, request }) => {
    await page.goto(alamat);
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(new URL(og!).pathname).toContain(kartu);
    await expect(page.locator('meta[property="og:image:width"]').first()).toHaveAttribute("content", "1200");
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    const r = await request.get(new URL(og!).pathname);
    expect(r.headers()["content-type"]).toBe("image/jpeg");
    expect((await r.body()).length).toBeLessThan(300 * 1024);
  });
}

for (const alamat of ["/cerita/nama-jalan/nong_isa", "/info/kecamatan/nongsa", "/dataset/tema/ekonomi"]) {
  test(`jejak halaman di ${alamat} sama dengan data terstrukturnya`, async ({ page }) => {
    await page.goto(alamat);
    const remah = page.getByRole("navigation", { name: "Lokasi Halaman" });
    await expect(remah).toBeVisible();
    const daftar = (await ld(page)).find((s) => s["@type"] === "BreadcrumbList")!.itemListElement as { name: string; item?: string }[];
    expect(await remah.getByRole("link").allTextContents()).toEqual(daftar.filter((d) => d.item).map((d) => d.name));
  });
}

test("peta sampul: data lapisan baru diambil saat Jelajahi dibuka", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  const diminta: string[] = [];
  await page.route("https://barelang-peta.pages.dev/**", (r) => {
    diminta.push(r.request().url());
    return r.fallback();
  });
  await page.goto("/");
  await expect.poll(() => diminta.some((u) => u.endsWith(".dzi")), { timeout: 20_000 }).toBe(true);
  await page.waitForTimeout(1500);
  expect(diminta.filter((u) => u.endsWith(".json"))).toEqual([]);
  await page.getByRole("button", { name: /Jelajahi Peta/ }).first().click();
  await expect.poll(() => diminta.filter((u) => u.endsWith(".json")).length, { timeout: 20_000 }).toBe(2);
});

test("papan ketik: elemen yang difokus tidak tertutup menu lengket", async ({ page }) => {
  await page.goto("/makan");
  await page.locator("footer a").first().focus();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Shift+Tab");
    const tertutup = await page.evaluate(() => {
      const e = document.activeElement!;
      const r = e.getBoundingClientRect();
      const nav = document.querySelector('nav[aria-label="Bagian situs"]')!;
      if (nav.contains(e) || r.height < 2) return null;
      return r.bottom <= nav.getBoundingClientRect().bottom ? e.textContent : null;
    });
    expect(tertutup).toBeNull();
  }
});

for (const alamat of [TULISAN, POSTER, "/infografik", "/jurnal"]) {
  for (const tema of ["light", "dark"] as const) {
    test(`${alamat} lolos axe, tema ${tema}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("bch-theme", t), tema);
      await page.goto(alamat);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    });
  }
}
