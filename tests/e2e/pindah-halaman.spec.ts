import { expect, test, type Page } from "@playwright/test";

// CSS halaman yang sudah dibuka tetap terpasang saat pembaca pindah lewat menu. Aturan satu halaman yang terlalu umum
// merusak halaman berikutnya, padahal halaman itu rapi bila dibuka langsung (Cuaca, 30 Des 2026). Tes ini membandingkan
// keduanya: lebar dan letak mendatar tiap unsur harus sama.
const HALAMAN = ["/cuaca", "/jalan", "/makan", "/things-to-do", "/komunitas", "/info", "/cerita/budaya", "/berita", "/liputan", "/opini", "/infografik", "/dataset"];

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
    // Diagram feri baru tersusun sesudah jadwalnya termuat; di komputer yang sibuk itu bisa lebih dari 400 ms.
    if (h === "/jalan") await page.locator(".jl-feri .gf").waitFor();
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

// Peta dasar, garis, nama tempat, dan citra radar harus memakai bingkai yang sama. Di ponsel, halaman yang dibuka
// langsung pernah memakai peta dasar versi laptop dengan radar versi ponsel, jadi letak hujannya bergeser (30 Des 2026).
test("peta di Cuaca memakai bingkai yang sesuai dengan layarnya sejak dibuka", async ({ page }) => {
  await page.goto("/cuaca");
  const ponsel = await page.evaluate(() => window.matchMedia("(max-width: 700px)").matches);
  const bingkai = page.locator(".br-bingkai");
  await expect.poll(() => bingkai.evaluate((e) => (e as HTMLElement).style.aspectRatio)).toBe(ponsel ? "358 / 400" : "760 / 780");
  const dasar = page.locator(".br-bingkai > img").first();
  await expect(dasar).toHaveAttribute("width", ponsel ? "358" : "760");
  // Nama tempat tidak terpotong tepi peta.
  const terpotong = await bingkai.evaluate((e) => {
    const t = e.getBoundingClientRect();
    return [...e.querySelectorAll(":scope > span")].filter((l) => l.getBoundingClientRect().right > t.right || l.getBoundingClientRect().left < t.left).map((l) => l.textContent);
  });
  expect(terpotong).toEqual([]);
  // Peta hujan tanpa pelabuhan dan rute feri (pemilik, 30 Des 2026).
  await expect(bingkai).toContainText("Pulau Batam");
  await expect(page.locator("[data-peta-hari-ini]")).not.toContainText(/feri|Batam Centre|Harbour Bay|Nongsapura/i);
});
