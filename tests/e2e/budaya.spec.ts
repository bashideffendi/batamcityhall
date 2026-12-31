import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import agenda from "../../data/agenda/daftar.json" with { type: "json" };
import kamus from "../../data/budaya/kamus.json" with { type: "json" };
import komunitas from "../../data/komunitas/daftar.json" with { type: "json" };
import tradisi from "../../data/budaya/tradisi_melayu.json" with { type: "json" };

const HALAMAN = ["/things-to-do", "/cerita/kamus", "/cerita/budaya", "/komunitas"];

// Halaman ini tidak butuh API. Kalau ada komponen situs yang memanggil, jangan sampai ke sumber luar.
async function tiruApi(page: Page) {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, json: {} }));
}

test.beforeEach(async ({ page }) => {
  await tiruApi(page);
});

const hariIni = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const TAHUNAN = agenda.filter((a) => a.tahunan);
const MENDATANG = agenda.filter((a) => a.mulai && !a.batal && (a.selesai ?? a.mulai) >= hariIni);

const idTampil = (page: Page, atribut: string) =>
  page.locator(`[${atribut}]`).evaluateAll((el, a) => el.map((e) => e.getAttribute(a) ?? ""), atribut);

const samaDengan = (tampil: string[], data: { id: string }[]) =>
  expect([...tampil].sort()).toEqual(data.map((d) => d.id).sort());

test.describe("semua item file data tampil", () => {
  test("kamus: jumlah entri sama dengan kamus.json", async ({ page }) => {
    await page.goto("/cerita/kamus");
    samaDengan(await idTampil(page, "data-kata"), kamus);
  });

  test("budaya: jumlah kartu sama dengan tradisi_melayu.json", async ({ page }) => {
    await page.goto("/cerita/budaya");
    samaDengan(await idTampil(page, "data-tradisi"), tradisi);
  });
});

test.describe("tanpa JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("kamus dan acara tetap menampilkan daftar penuh di HTML", async ({ page }) => {
    await page.goto("/cerita/kamus");
    await expect(page.locator("[data-kata]")).toHaveCount(kamus.length);
    await expect(page.getByLabel("Cari Kata, Arti, atau Contoh")).toBeHidden();
    await page.goto("/cerita/budaya");
    await expect(page.locator("[data-tradisi]")).toHaveCount(tradisi.length);
    await expect(page.locator(".bm-pil")).toBeHidden();
    await page.goto("/things-to-do");
    for (const a of TAHUNAN) await expect(page.locator(`[data-bulan] [data-acara="${a.id}"]`)).toBeVisible();
    await expect(page.locator(".ttd-saring")).toBeHidden();
  });
});

test.describe("Things to Do", () => {
  // Isinya bisa bertambah dari dashboard (jurnal-admin.spec.ts), jadi yang diperiksa yang dari repo.
  test("konser paling atas dengan kartu tanggal, artis, tempat, dan tiket", async ({ page }) => {
    await page.goto("/things-to-do");
    const konser = MENDATANG.filter((a) => a.jenis === "konser");
    test.skip(!konser.length, "tidak ada konser mendatang di data");
    await expect(page.locator("main h2").first()).toHaveText("Konser");
    for (const a of konser) {
      const baris = page.locator(`.ttd-konser [data-agenda="${a.id}"]`);
      await expect(baris.getByRole("heading", { level: 3 })).toHaveText(a.nama);
      await expect(baris.locator("[data-tanggal]")).toContainText(a.mulai!.slice(0, 4));
      await expect(baris).toContainText(a.lokasi);
      await expect(baris).toContainText(a.artis ? a.artis.replace(/^[^:\n]+: /, "").split(",")[0] : "Artis belum diumumkan");
      await expect(baris.getByRole("link")).toHaveAttribute("href", a.tautan!);
    }
  });

  test("acara terdekat hanya yang belum lewat", async ({ page }) => {
    await page.goto("/things-to-do");
    const isi = MENDATANG.filter((a) => a.jenis !== "konser");
    for (const a of isi) await expect(page.locator(`.ttd-terdekat [data-agenda="${a.id}"]`)).toContainText(a.nama);
    for (const a of agenda.filter((x) => !isi.includes(x))) await expect(page.locator(`.ttd-terdekat [data-agenda="${a.id}"]`)).toHaveCount(0);
  });

  test("semua acara sepanjang tahun ada, mulai bulan ini, semuanya berkartu tanggal", async ({ page }) => {
    await page.goto("/things-to-do");
    const ada = await page.locator("[data-bulan] [data-acara]").evaluateAll((el) => el.map((e) => e.getAttribute("data-acara")));
    for (const a of TAHUNAN) expect(ada.filter((x) => x === a.id), a.nama).toHaveLength(1);
    await expect(page.locator("[data-bulan] [data-tanggal]")).toHaveCount(ada.length);
    const pertama = page.locator("[data-bulan]").first();
    if (TAHUNAN.some((a) => (a.mulai ? Number(a.mulai.slice(5, 7)) : a.bulan) === Number(hariIni.slice(5, 7)))) {
      await expect(pertama).toHaveAttribute("data-ini", "true");
      await expect(pertama.locator("h3")).toContainText("Bulan ini");
    }
  });

  test("saringan jenis menyaring, tersimpan di alamat, dan bisa dilepas", async ({ page }) => {
    await page.goto("/things-to-do");
    await page.getByRole("button", { name: "Pameran" }).click();
    await expect(page).toHaveURL(/kategori=pameran/);
    const tampil = page.locator("[data-bulan] [data-acara]");
    await expect(tampil).toHaveCount(TAHUNAN.filter((a) => a.jenis === "pameran").length);
    for (const b of await tampil.all()) await expect(b).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Pameran" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Semua", exact: true }).click();
    await expect(page).not.toHaveURL(/kategori/);
    expect(await tampil.count()).toBeGreaterThanOrEqual(TAHUNAN.length);
  });

  test("ponsel: dua bulan terdekat terbuka, bulan lain terbuka saat diketuk", async ({ page, viewport }) => {
    await page.goto("/things-to-do");
    const lipat = page.locator("[data-bulan][data-lipat]");
    const jumlah = await page.locator("[data-bulan]").count();
    await expect(lipat).toHaveCount(jumlah - 2);
    if ((viewport?.width ?? 0) > 700) {
      for (const u of await page.locator("[data-bulan] > ul").all()) await expect(u).toBeVisible();
      return;
    }
    const satu = lipat.first();
    const kode = await satu.getAttribute("data-bulan");
    await expect(satu.locator("ul")).toBeHidden();
    await satu.getByRole("button").click();
    await expect(page.locator(`[data-bulan="${kode}"] > ul`)).toBeVisible();
    await expect(lipat).toHaveCount(jumlah - 3);
  });

  test("tautan ke satu acara membuka bulannya dan rinciannya", async ({ page }) => {
    await page.goto("/cerita/budaya");
    await page.locator('a[href="/things-to-do#mandi-safar"]').click();
    const safar = page.locator("#mandi-safar");
    await expect(safar).toHaveAttribute("open", "");
    await expect(safar).toBeInViewport();
    await expect(safar.locator("[data-tanggal]")).toHaveText("Rabu akhir Safar");
    await expect(safar.getByText("Bulan Masehinya bergeser tiap tahun.")).toBeVisible();
    await expect(safar.getByRole("link")).toHaveAttribute("href", "/info/tempat/kt-tereh");
  });

  test("acara batal dicoret, catatan penyusun tidak ikut", async ({ page }) => {
    await page.goto("/things-to-do");
    const batal = page.locator("[data-acara][data-batal]");
    await expect(batal).toHaveCount(1);
    await expect(batal.locator("[data-tanggal]")).toHaveText("Batal");
    expect(await page.locator("main").innerText()).not.toMatch(/[\u26a0\u2705\u274c\u231b]|tahunan|Sumber:|\.go\.id/i);
  });

  test("kartu tanggal tidak terpotong dan baris terakhir penuh", async ({ page }) => {
    await page.goto("/things-to-do");
    const luber = await page.locator("[data-tanggal]").evaluateAll((el) => el.filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth).map((e) => e.textContent));
    expect(luber).toEqual([]);
    const [daftar, akhir] = await page.locator(".ttd-terdekat").evaluate((u) => [u.getBoundingClientRect().right, u.lastElementChild!.getBoundingClientRect().right]);
    expect(Math.abs(daftar - akhir)).toBeLessThanOrEqual(1);
  });
});

test.describe("kamus", () => {
  test("pencarian menyaring, tersimpan di URL, dan punya keadaan kosong", async ({ page }) => {
    await page.goto("/cerita/kamus");
    const kotak = page.getByLabel("Cari Kata, Arti, atau Contoh");
    await kotak.fill("pompong");
    await expect(page.locator('[data-kata="k-003"]')).toBeVisible();
    await expect(page.locator('[data-kata="k-050"]')).toHaveCount(0);
    await expect(page).toHaveURL(/q=pompong/);
    await page.reload();
    await expect(kotak).toHaveValue("pompong");
    await kotak.fill("xyzzy");
    await expect(page.locator("[data-kata]")).toHaveCount(0);
    await expect(page.getByText("Tidak ada hasil untuk “xyzzy”. Coba kata lain atau hapus saringan.")).toBeVisible();
    await kotak.fill("");
    await expect(page.locator("[data-kata]")).toHaveCount(kamus.length);
  });

  test("filter kelompok menyaring", async ({ page }) => {
    await page.goto("/cerita/kamus");
    await page.getByLabel("Kelompok").selectOption({ label: "Dunia Kerja Industri" });
    await expect(page.locator("[data-kata]")).toHaveCount(4);
    await expect(page.locator('[data-kata="k-055"]')).toBeVisible();
  });

  test("per huruf, label asal, tanda bintang, dan arti berpetik tunggal", async ({ page }) => {
    await page.goto("/cerita/kamus");
    await expect(page.locator("[data-keterangan-bintang]")).toHaveText(
      "Kata bertanda * masih menunggu pemeriksaan penutur.",
    );
    await expect(page.getByRole("heading", { level: 2, name: "P", exact: true })).toBeVisible();
    await page
      .getByRole("navigation", { name: "Lompat ke huruf" })
      .getByRole("link", { name: "P", exact: true })
      .click();
    await expect(page).toHaveURL(/#huruf-P$/);
    const pompong = page.locator('[data-kata="k-003"]');
    await expect(pompong).toContainText("Melayu Kepri");
    await expect(pompong).toContainText("Pompong terakhir jam lima.");
    await expect(pompong.getByRole("heading", { level: 3 })).toHaveText("pompong");
    await expect(page.locator('[data-kata="k-001"]')).toContainText("‘rumah liar’");
    const nak = page.locator('[data-kata="k-026"]');
    await expect(nak.getByRole("heading", { level: 3 })).toHaveText("nak*");
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0);
  });
});

test.describe("budaya", () => {
  test("instruksi penyusun tersaring, tanpa tautan sumber", async ({ page }) => {
    await page.goto("/cerita/budaya");
    const teks = await page.locator("main").innerText();
    expect(teks).not.toMatch(/Rekomendasi konten|Buat seri|[⚠✅❌⌛]/);
    expect(teks).not.toMatch(/asli Batam|Belum Terverifikasi/);
    expect(teks).not.toMatch(/Sumber:|Belum ada sumber tertulis|Perlu sumber/);
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0);
  });

  test("tombol kategori menyaring bagian, tersimpan di alamat, dan Semua mengembalikannya", async ({ page }) => {
    await page.goto("/cerita/budaya");
    const bagian = page.locator("main section[data-kategori]");
    await expect(bagian).toHaveCount(8);
    const tombol = page.getByRole("group", { name: "Kategori" });
    await tombol.getByRole("button", { name: "Permainan Rakyat" }).click();
    await expect(page).toHaveURL(/kategori=permainan/);
    await expect(page.locator('section[data-kategori="permainan"]')).toBeVisible();
    await expect(page.locator('section[data-kategori="adat"]')).toBeHidden();
    await expect(page.getByRole("heading", { name: "Diakui sebagai Warisan Budaya" })).toBeHidden();
    await page.reload();
    await expect(page.locator('section[data-kategori="adat"]')).toBeHidden();
    await tombol.getByRole("button", { name: "Semua" }).click();
    for (const b of await bagian.all()) await expect(b).toBeVisible();
  });

  test("semua ilustrasi termuat dan tingginya sejajar dengan isinya", async ({ page }, info) => {
    await page.goto("/cerita/budaya");
    const gambar = page.locator(".bm img");
    for (const g of await gambar.all()) {
      await g.scrollIntoViewIfNeeded();
      await expect.poll(() => g.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    }
    if (info.project.name === "hp") return;
    // Di laptop kolom kiri dan kanan berakhir sama tinggi, jadi tidak ada ruang kosong di bawah salah satunya.
    for (const k of await page.locator(".bm-adat, .bm-busana").all()) {
      const bawah = await k.evaluate((e) => [...e.children].map((c) => c.getBoundingClientRect().bottom));
      expect(Math.abs(bawah[0] - bawah[1])).toBeLessThanOrEqual(2);
    }
  });
});

test.describe("komunitas", () => {
  test("kartu logo, nama, dan akun; seluruh kartunya membuka Instagram", async ({ page }) => {
    await page.goto("/komunitas");
    // Isinya bisa bertambah dari dashboard (jurnal-admin.spec.ts), jadi yang diperiksa yang dari repo.
    for (const k of komunitas) {
      const kartu = page.locator(`[data-komunitas="${k.instagram}"] a`);
      await expect(kartu).toHaveAttribute("href", `https://www.instagram.com/${k.instagram}/`);
      await expect(kartu).toContainText(k.nama);
      await expect(kartu).toContainText(k.kegiatan);
      await expect(kartu).toContainText(`@${k.instagram}`);
      await kartu.scrollIntoViewIfNeeded();
      await expect.poll(() => kartu.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth), { message: k.nama }).toBeGreaterThan(0);
    }
    expect(await page.locator("main").innerText()).not.toMatch(/wa\.me|(\+62|\b08)\d{7,}/);
  });

  test("tidak menghubungi Instagram sebelum kartunya diketuk", async ({ page }) => {
    const luar: string[] = [];
    page.on("request", (r) => /instagram|fbcdn|facebook/.test(new URL(r.url()).host) && luar.push(r.url()));
    await page.goto("/komunitas", { waitUntil: "load" });
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(500);
    expect(luar).toEqual([]);
  });

  test("kartu sebaris sama tinggi dan halaman tidak bergeser ke samping", async ({ page }) => {
    await page.goto("/komunitas");
    const kotak = await page.locator(".kom-kartu").evaluateAll((k) => k.map((x) => x.getBoundingClientRect()).map((r) => [Math.round(r.top), Math.round(r.height)]));
    for (const [atas, tinggi] of kotak) for (const [a, t] of kotak) if (a === atas) expect(t).toBe(tinggi);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe("aksesibilitas", () => {
  for (const tema of ["light", "dark"] as const) {
    for (const h of HALAMAN) {
      test(`${h} (${tema}) tanpa pelanggaran axe`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: tema });
        await page.goto(h);
        await expect(page.locator("main")).toBeVisible();
        const hasil = await new AxeBuilder({ page }).analyze();
        expect(hasil.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
      });
    }
  }

  test("tidak ada scroll horizontal di 360 px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 760 });
    for (const h of HALAMAN) {
      await page.goto(h);
      await expect(page.locator("main")).toBeVisible();
      const lebih = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(lebih, h).toBeLessThanOrEqual(0);
    }
  });

  test("target sentuh kontrol minimal 44 px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto("/things-to-do");
    await expect(page.locator(".ttd-saring")).toBeVisible();
    for (const b of await page.locator(".ttd-saring button, .ttd-acara summary, .ttd-bulan h3 button, .ttd-tautan").all()) {
      if (!(await b.isVisible())) continue;
      const kotak = await b.boundingBox();
      expect(kotak?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("kamus", () => {
  test("kamus ringkas: tanpa label Arti dan Contoh", async ({ page }) => {
    await page.goto("/cerita/kamus");
    const entri = page.locator('[data-kata="k-003"]');
    await expect(entri).toContainText("Pompong terakhir jam lima.");
    const label = await entri.locator("dt, .bud-label, strong, b").allTextContents();
    expect(label.map((t) => t.trim())).not.toContain("Arti");
    expect(label.map((t) => t.trim())).not.toContain("Contoh");
  });
});
