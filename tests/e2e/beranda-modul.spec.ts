import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Beranda bergaya media di bawah sampul: tulisan utama, Infografik, Hari Ini, Jelajahi Batam, Seri Sejarah, Kata Hari Ini. Semua /api/* ditiru supaya tidak memanggil MSS,
// BMKG, atau feed berita. Jadwal feri diambil dari /jalan/feri/terakhir.json milik situs sendiri.

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => {
    const url = r.request().url();
    if (url.includes("/api/frames")) return r.fulfill({ json: { frames: [], stale: true, echo: null } });
    if (url.includes("/api/perairan")) return r.fulfill({ json: { warns: [] } });
    if (url.includes("/api/gempa")) return r.fulfill({ json: { status: "ok", diambil: "", gempa: [] } });
    if (url.includes("/api/peringatan-cuaca")) return r.fulfill({ json: { status: "ok", diambil: "", peringatan: [] } });
    if (url.includes("/api/berita")) return r.fulfill({ json: { item: [], sumber: [] } });
    return r.fulfill({ status: 503, json: {} });
  });
});

/** Jam dinding WIB. 9 November 2026 hari Senin. */
const pada = (page: Page, tgl: string, jam: string) => page.clock.setFixedTime(new Date(`${tgl}T${jam}:00+07:00`));
const modul = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);

test.describe("beranda bergaya media", () => {
  test("tulisan Jurnal terbaru menjadi H1 dan menaut ke tulisannya", async ({ page }) => {
    await page.goto("/");
    const utama = page.locator(".mx-utama");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(utama.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(utama.locator("a").first()).toHaveAttribute("href", /^\/jurnal\/[a-z0-9-]+$/);
    await expect(utama.locator(".bch-data").first()).toContainText("Redaksi Barelang.co");
  });

  test("infografik tampil sebagai poster dan menaut ke halamannya", async ({ page }) => {
    await page.goto("/");
    const kartu = modul(page, "mx-infografik").locator("a.mx-ig");
    await expect(kartu).toHaveCount(4);
    await expect(kartu.first()).toHaveAttribute("href", /^\/infografik\/[a-z0-9-]+$/);
    await expect(kartu.first().locator(".ig-sampul")).toBeVisible();
    await expect(modul(page, "mx-infografik").locator(".ig-poster").first()).toBeVisible();
    await expect(modul(page, "mx-infografik").getByRole("link", { name: "Semua Infografik →" })).toHaveAttribute("href", "/infografik");
  });

  test("Jelajahi Batam berisi tujuh bagian pilihan pemilik", async ({ page }) => {
    await page.goto("/");
    const tautan = modul(page, "mx-jelajahi").getByRole("link");
    await expect(tautan).toHaveCount(7);
    const href = await tautan.evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    expect(href).toEqual(["/cuaca/hujan", "/cuaca/gelombang", "/cctv", "/jalan", "/makan", "/things-to-do", "/info"]);
  });

  test("Seri Sejarah memuat lima bab pertama", async ({ page }) => {
    await page.goto("/");
    const bab = modul(page, "mx-seri").locator(".mx-seri li");
    await expect(bab).toHaveCount(5);
    await expect(bab.first()).toContainText("Dari Prasejarah ke Bulang");
  });

  test("Hari Ini di Batam ringkas: tanpa H1 sendiri, peta dan angka tetap ada", async ({ page }) => {
    await pada(page, "2026-11-09", "14:00");
    await page.goto("/");
    const kini = page.locator(".br-pertama.br-ringkas");
    await expect(kini.getByRole("heading", { level: 2, name: /Hari Ini di Batam/ })).toBeVisible();
    await expect(kini.locator("[data-peta-hari-ini]")).toBeVisible();
    await expect(kini.locator('[data-baris="feri"]')).toBeVisible();
    await expect(kini.locator('[data-baris="angin"]')).toBeHidden();
  });

  test("peta Cari Tempat tetap ada di bawahnya", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: "Cari Tempat di Batam" })).toBeAttached();
  });
});

test.describe("Kata Hari Ini", () => {
  test("satu kata per hari, berganti besoknya, menaut ke kamus", async ({ page }) => {
    await pada(page, "2026-11-09", "08:00");
    await page.goto("/");
    const kata = modul(page, "br-kata").locator("[data-kata]");
    await expect(kata).toBeVisible();
    const hariIni = await kata.getAttribute("data-kata");
    await expect(kata.locator(".kata")).not.toBeEmpty();
    await expect(kata.locator(".arti")).not.toBeEmpty();
    const keKamus = modul(page, "br-kata").getByRole("link", { name: /^Selengkapnya tentang .+ di Kamus$/ });
    await expect(keKamus).toHaveAttribute("href", `/cerita/kamus#${hariIni}`);
    await expect(keKamus.locator(".sr-only")).toHaveText(` tentang ${await kata.locator(".kata").textContent()} di Kamus`);

    await pada(page, "2026-11-10", "08:00");
    await page.reload();
    await expect(kata).toBeVisible();
    expect(await kata.getAttribute("data-kata")).not.toBe(hariIni);
  });
});

test.describe("tautan Selengkapnya", () => {
  test("tampil Selengkapnya, pembaca layar mendengar tujuannya", async ({ page }) => {
    await page.goto("/");
    const tujuan = [
      ["Berita", "/berita"],
      ["Cuaca dan Laut", "/cuaca"],
    ];
    for (const [nama, href] of tujuan) {
      const a = page.getByRole("link", { name: `Selengkapnya tentang ${nama}`, exact: true });
      await expect(a).toHaveAttribute("href", href);
      // Yang terlihat tetap "Selengkapnya →" (keputusan pemilik); tujuannya hanya untuk pembaca layar.
      await expect(a.locator(".sr-only")).toHaveText(` tentang ${nama}`);
      await expect(a.locator("[aria-hidden='true']")).toHaveText("→");
    }
  });
});

test.describe("aksesibilitas", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`beranda media lolos axe, tema ${tema}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("bch-theme", t), tema);
      await pada(page, "2026-11-09", "14:00");
      await page.goto("/");
      await expect(page.locator('.br-ringkas [data-baris="feri"]')).toBeVisible();
      await expect(modul(page, "br-kata").locator("[data-kata]")).toBeVisible();
      // Sampul poster di kartu Infografik hanya gambar kecil (aria-hidden); judulnya ditulis lagi di bawahnya.
      const { violations } = await new AxeBuilder({ page }).include(".mx").exclude(".ig-sampul").analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
