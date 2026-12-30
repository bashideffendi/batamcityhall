import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Menu Dataset. Sumber cuaca tidak boleh terpanggil dari tes.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, json: {} }));
});

const tanpaPelanggaran = async (page: import("@playwright/test").Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
};

test("halaman Dataset: cari, tema, tiga diagram, penyedia tanpa tautan, dan lolos axe", async ({ page }) => {
  await page.goto("/dataset");
  await expect(page.getByRole("heading", { level: 1, name: "Dataset" })).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Cari dataset" })).toBeInViewport();
  await expect(page.locator(".ds-tema a")).toHaveCount(12);
  await expect(page.locator(".ds-pilihan article")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Asal Data" })).toBeVisible();
  // Penyedia disebut sebagai teks; tidak ada tautan keluar situs di isi halaman.
  expect(await page.locator('main a[href^="http"]').count()).toBe(0);
  await tanpaPelanggaran(page);
});

test("mencari dataset mengganti isi halaman dengan hasilnya, dan tersimpan di alamat", async ({ page }) => {
  await page.goto("/dataset");
  await page.getByRole("button", { name: "Sekolah" }).click();
  await expect(page).toHaveURL(/[?]q=Sekolah$/);
  await expect(page.getByRole("heading", { name: /^\d+ Dataset$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Menurut Tema" })).toHaveCount(0);
  const baris = page.locator(".ds-daftar li:visible");
  await expect(baris).toHaveCount(25);
  await page.getByRole("button", { name: /^Tampilkan \d+ Lagi$/ }).click();
  await expect(baris).toHaveCount(50);
  await expect(baris.nth(25).getByRole("link")).toBeFocused();
  await tanpaPelanggaran(page);

  const kotak = page.getByRole("searchbox", { name: "Cari dataset" });
  await kotak.fill("kapal penumpang");
  await expect(page.getByRole("link", { name: "Rekapitulasi Kunjungan Kapal Penumpang" })).toBeVisible();
  await kotak.fill("zzzz");
  await expect(page.locator("main")).toContainText("Tidak ada dataset yang cocok");
  await kotak.fill("");
  await expect(page.getByRole("heading", { name: "Menurut Tema" })).toBeVisible();

  await page.goto("/dataset?q=puskesmas");
  await expect(kotak).toHaveValue("puskesmas");
  await expect(page.locator(".ds-daftar li").first()).toContainText(/puskesmas/i);
});

test("daftar dataset yang gagal dimuat bisa dicoba lagi", async ({ page }) => {
  await page.route("**/dataset/indeks.json", (r) => r.abort(), { times: 1 });
  await page.goto("/dataset?q=penduduk");
  await expect(page.getByRole("heading", { name: "Daftar Gagal Dimuat" })).toBeVisible();
  await page.getByRole("button", { name: "coba lagi" }).click();
  await expect(page.getByRole("heading", { name: /^\d+ Dataset$/ })).toBeVisible();
});

test("halaman tema: 25 baris sekali tampil, saringan tahun dan penyedia, pindah tema", async ({ page }, info) => {
  await page.goto("/dataset/tema/ekonomi");
  const baris = page.locator(".ds-daftar li:visible");
  await expect(baris).toHaveCount(25);
  // Semua barisnya tetap ada di HTML untuk mesin pencari.
  expect(await page.locator(".ds-daftar li").count()).toBeGreaterThan(100);
  await page.getByRole("combobox", { name: "Penyedia" }).selectOption("Portal Satu Data BP Batam");
  await expect(page.locator(".ds-jumlah")).toHaveText(/^\d+ dari \d+ dataset$/);
  await expect(baris.first()).toContainText("Portal Satu Data BP Batam");
  await page.getByRole("combobox", { name: "Penyedia" }).selectOption("");
  await page.getByRole("combobox", { name: "Tahun" }).selectOption("2022");
  await expect(baris.first()).toContainText(/20(1\d|2[0-2])/);
  await page.getByRole("searchbox").fill("zzzz");
  await page.getByRole("button", { name: "Hapus saringan" }).click();
  await expect(baris).toHaveCount(25);
  await tanpaPelanggaran(page);

  const sisi = page.getByRole("navigation", { name: "Tema Dataset" });
  if (info.project.name !== "desktop") return expect(sisi).toBeHidden();
  await expect(sisi.locator('[aria-current="page"]')).toContainText("Ekonomi");
  await sisi.getByRole("link", { name: "Pariwisata" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pariwisata" })).toBeVisible();
});

test("tema menuju halaman dataset dengan keterangan, catatan, dan pratinjau yang bisa digulir", async ({ page }) => {
  await page.goto("/dataset/tema/transportasi");
  await expect(page.getByRole("heading", { level: 1, name: "Transportasi dan Pelabuhan" })).toBeVisible();
  await page.getByRole("searchbox").fill("kapal penumpang");
  await page.getByRole("link", { name: "Rekapitulasi Kunjungan Kapal Penumpang" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Rekapitulasi Kunjungan Kapal Penumpang" })).toBeVisible();
  await expect(page.locator(".ds-fakta")).toContainText("Portal Satu Data BP Batam");
  await expect(page.locator(".ds-rincian")).toContainText("Tidak dinyatakan oleh penyedia");
  await expect(page.locator(".ds-catatan")).toContainText("GT");
  const wadah = page.getByRole("region", { name: "Tabel Pratinjau" });
  await expect(wadah).toHaveAttribute("tabindex", "0");
  expect(await wadah.locator("tbody tr").count()).toBeGreaterThan(0);
  expect(await page.locator('main a[href^="http"]').count()).toBe(0);
  await tanpaPelanggaran(page);
});

test("data peta tampil sebagai atribut, tanpa kolom tautan foto", async ({ page }) => {
  await page.goto("/dataset/sebaran-bangunan-niaga");
  await expect(page.locator(".ds-fakta")).toContainText("14 titik");
  await expect(page.locator("main")).toContainText("tanpa bentuk petanya");
  await expect(page.locator("main thead")).not.toContainText(/img_link|foto|gambar/i);
});

test("dataset yang angkanya bersih digambar, angkanya sama dengan tabel, dan tidak melebar di ponsel", async ({
  page,
}) => {
  await page.goto("/dataset/statistik-jumlah-penduduk-menurut-jenis-kelamin-dan-kecamatan-di-kot-2");
  const batang = page.locator(".ds-batang li");
  await expect(batang).toHaveCount(12);
  await expect(batang.first()).toContainText("Sagulung");
  await expect(batang.first()).toContainText("225.144");
  await expect(page.locator(".ds-legenda li")).toHaveText(["Perempuan", "Laki-laki"]);
  expect(await page.locator(".ds-serupa a").count()).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await tanpaPelanggaran(page);
});

test("alamat dataset kembar yang dilepas pindah ke dataset yang dipakai", async ({ page }) => {
  await page.goto("/dataset/statistik-jumlah-rumah-tangga-kegiatan-perikanan-budidaya-menurut-ke-2");
  await expect(page).toHaveURL(/budidaya-menurut-kecama$/);
});

test("alamat dataset yang tidak ada menjawab 404", async ({ request }) => {
  expect((await request.get("/dataset/tidak-ada-dataset-ini")).status()).toBe(404);
  expect((await request.get("/dataset/tema/tidak-ada")).status()).toBe(404);
});
