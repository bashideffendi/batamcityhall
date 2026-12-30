import { expect, test, type Page } from "@playwright/test";

// CSS halaman yang sudah dibuka tetap terpasang saat pembaca pindah lewat menu. Aturan satu halaman yang terlalu umum
// merusak halaman berikutnya, padahal halaman itu rapi bila dibuka langsung (Cuaca, 30 Des 2026). Tes ini membandingkan
// keduanya: lebar dan letak mendatar tiap unsur harus sama.
const HALAMAN = ["/cuaca", "/jalan", "/makan", "/things-to-do", "/komunitas", "/info", "/cerita", "/berita", "/opini", "/infografik"];

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, json: {} }));
});

const susunan = (page: Page) =>
  page.evaluate(() => {
    const hasil: string[] = [];
    const baca = (e: Element, dalam: number) => {
      if (dalam > 4) return;
      for (const c of e.children) {
        if (["SCRIPT", "STYLE", "svg", "CANVAS"].includes(c.tagName) || c.closest(".sr-only")) continue;
        const r = c.getBoundingClientRect();
        hasil.push(`${"  ".repeat(dalam)}${c.tagName}.${c.getAttribute("class") ?? ""} x${Math.round(r.x)} w${Math.round(r.width)}`);
        baca(c, dalam + 1);
      }
    };
    const isi = document.querySelector("main");
    if (isi) baca(isi, 0);
    return hasil;
  });

test("susunan halaman sama, dibuka langsung atau lewat menu dari beranda", async ({ page }) => {
  test.setTimeout(90_000);
  const langsung = new Map<string, string[]>();
  for (const h of HALAMAN) {
    await page.goto(h);
    await page.waitForTimeout(400);
    langsung.set(h, await susunan(page));
  }
  await page.goto("/");
  for (const h of HALAMAN) {
    await page.locator(`header a[href="${h}"], nav a[href="${h}"]`).first().click();
    await page.waitForURL(`**${h}`);
    await expect.poll(() => susunan(page), { message: h, timeout: 8000 }).toEqual(langsung.get(h));
  }
});
