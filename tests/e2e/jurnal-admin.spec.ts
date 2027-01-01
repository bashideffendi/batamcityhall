import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import sharp from "sharp";
import { BUTUH_SANDI, ISI_MASUK, SANDI, test } from "./bantu";

// Dashboard redaksi di /admin/jurnal: menulis, jadwal, versi, pratinjau, dan pemeriksaan sebelum terbit. Isinya
// sintetis dan hanya ada di server uji. API lain ditiru supaya tidak memanggil situs luar.

const API = "/api/admin/jurnal";

test.skip(!SANDI, BUTUH_SANDI);

const kepala = (baseURL?: string) => ({ Origin: new URL(baseURL ?? "http://localhost:3100").origin });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/api/**", (r) =>
    /^\/api\/(admin|konten\/gambar)\//.test(new URL(r.request().url()).pathname) ? r.fallback() : r.fulfill({ status: 503, json: {} }),
  );
  const r = await page.request.post("/api/admin/masuk", { headers: kepala(baseURL), data: ISI_MASUK });
  expect(r.ok()).toBe(true);
});

const foto = (w = 2000, h = 1250, warna = "#2c5e50") => sharp({ create: { width: w, height: h, channels: 3, background: warna } }).jpeg().toBuffer();
const paragraf = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const acak = () => randomUUID().slice(0, 8);

type Keadaan = { id: string; revisi: number; status: string };
type Jawaban = { ok: boolean; pesan?: string; galat?: Record<string, string>; keadaan: Keadaan };

/** Penulis tulisan lewat API, untuk tes yang tidak menguji pengetikannya. */
function redaksi(req: APIRequestContext, baseURL?: string) {
  const headers = kepala(baseURL);
  const kirim = async (data: Record<string, unknown>) => (await (await req.post(API, { headers, data })).json()) as Jawaban;
  const unggah = async () => {
    const r = await req.post("/api/admin/unggah", {
      headers,
      multipart: { folder: "jurnal", berkas: { name: "uji.jpg", mimeType: "image/jpeg", buffer: await foto() } },
    });
    return (await r.json()) as { src: string; w: number; h: number };
  };
  const isi = async (judul: string, slug: string, tambahan: Record<string, unknown> = {}) => ({
    judul,
    slug,
    penulis: "Redaksi Barelang.co",
    rubrik: "Asal-Usul",
    topik: "Kota",
    wilayah: "",
    ringkasan: "Ringkasan uji otomatis.",
    gambar: { ...(await unggah()), alt: "Bidang hijau polos", ket: "", kredit: "Ilustrasi: Redaksi" },
    dok: { type: "doc", content: [paragraf(`Paragraf uji ${slug}.`)] },
    rujukan: ["Dokumen Uji, 2026"],
    terkait: [],
    ...tambahan,
  });
  const simpan = async (data: Record<string, unknown>, k?: Keadaan) => kirim({ aksi: "simpan", id: k?.id ?? null, revisi: k?.revisi ?? null, isi: data });
  const terbitkan = (k: Keadaan, waktu: { tanggal: string; jam: string } | null = null) =>
    kirim({ aksi: "terbitkan", id: k.id, revisi: k.revisi, waktu, tandai_diperbarui: false });
  return { kirim, unggah, isi, simpan, terbitkan };
}

/** Semua tempat tulisan bisa bocor ke pembaca. */
async function tampakPublik(req: APIRequestContext, slug: string) {
  const [halaman, kartu, rss, peta, jurnal, beranda] = await Promise.all(
    [`/jurnal/${slug}`, `/jurnal/${slug}/opengraph-image`, "/rss.xml", "/sitemap.xml", "/jurnal", "/"].map((h) => req.get(h)),
  );
  return {
    halaman: halaman.status(),
    kartu: kartu.status(),
    rss: (await rss.text()).includes(slug),
    peta: (await peta.text()).includes(slug),
    jurnal: (await jurnal.text()).includes(slug),
    beranda: (await beranda.text()).includes(slug),
  };
}
const TERSEMBUNYI = { halaman: 404, kartu: 404, rss: false, peta: false, jurnal: false, beranda: false };

const tersimpan = (page: Page) => expect(page.locator(".jr-panel .jr-simpan")).toHaveText(/^Tersimpan pukul \d\d\.\d\d WIB$/, { timeout: 15_000 });
const panel = (page: Page) => page.getByRole("region", { name: "Status" });
const editor = (page: Page) => page.getByRole("textbox", { name: "Isi", exact: true });

test("menulis dari kosong sampai terbit, lalu mengubah dan menarik", async ({ page }) => {
  test.setTimeout(120_000);
  const kode = acak();
  const judul = `Dermaga Uji ${kode}`;
  const slug = `dermaga-uji-${kode}`;
  await page.goto("/admin/jurnal");
  await page.getByRole("link", { name: "Tulisan Baru" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tulisan Baru");
  const terbitkan = panel(page).getByRole("button", { name: "Terbitkan", exact: true });
  await expect(terbitkan).toBeDisabled();
  for (const id of ["ringkasan", "rubrik", "topik", "gambar", "alt", "kredit", "rujukan"]) await expect(page.locator(`[data-periksa="${id}"]`)).toHaveAttribute("data-lolos", "false");

  await page.getByLabel("Judul", { exact: true }).fill(judul);
  await expect(page.getByLabel("Alamat", { exact: true })).toHaveValue(slug);
  await page.getByLabel("Ringkasan", { exact: true }).fill("Ringkasan dermaga uji.");
  await page.getByRole("combobox", { name: "Rubrik", exact: true }).selectOption("Asal-Usul");
  await page.getByLabel("Topik", { exact: true }).selectOption("Kota");

  const utama = page.getByRole("region", { name: "Gambar Utama" });
  await utama.locator('input[type="file"]').setInputFiles({ name: "utama.jpg", mimeType: "image/jpeg", buffer: await foto() });
  await utama.getByLabel("Teks Alternatif").fill("Bidang hijau polos");
  await utama.getByLabel("Keterangan").fill("Gambar uji");
  await utama.getByLabel("Kredit").fill("Ilustrasi: Redaksi");

  const alat = page.getByRole("toolbar", { name: "Alat Tulis" });
  await editor(page).click();
  await page.keyboard.type("Paragraf pembuka.");
  await page.keyboard.press("Enter");
  await alat.getByRole("button", { name: "Subjudul" }).click();
  await page.keyboard.type("Bagian Kedua");
  await page.keyboard.press("Enter");
  await alat.getByRole("button", { name: "Kutipan" }).click();
  await page.keyboard.type("Kalimat kutipan.");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Baca aturannya");
  await page.keyboard.press("Shift+Home");
  await alat.getByRole("button", { name: "Tautan" }).click();
  const alamat = page.getByLabel("Alamat Tautan");
  await alamat.fill("javascript:alert(1)");
  await alamat.press("Enter");
  await expect(page.getByText("Tautan harus diawali https://")).toBeVisible();
  await alamat.fill("contoh.test/aturan");
  await alamat.press("Enter");
  await expect(editor(page).locator('a[href="https://contoh.test/aturan"]')).toHaveText("Baca aturannya");
  // Tanpa memindahkan kursor: teks yang baru ditautkan tidak boleh hilang oleh ketikan berikutnya.
  await page.keyboard.press("Enter");
  await alat.locator('input[type="file"]').setInputFiles({ name: "isi.png", mimeType: "image/png", buffer: await sharp(await foto(700, 500, "#b14e37")).png().toBuffer() });
  const diIsi = editor(page).locator("figure");
  await expect(page.locator('[data-periksa="alt"]')).toContainText("gambar ke-1 di isi");
  await diIsi.getByLabel("Teks Alternatif").fill("Bidang merah bata");
  await diIsi.getByLabel("Kredit").fill("Foto: Redaksi");

  await page.getByLabel("Rujukan", { exact: true }).fill("1. Dokumen Uji A, 2026\n2. Dokumen Uji B, 2025");
  await page.getByLabel("Baca Juga 1").selectOption({ label: "Raja Isa bin Raja Ali (Nong Isa)" });

  // Simpan otomatis tanpa menekan apa pun, dan alamat halamannya ikut menunjuk tulisan ini.
  await tersimpan(page);
  await expect(page).toHaveURL(/\/admin\/jurnal\/[0-9a-f-]{36}$/);
  expect(await tampakPublik(page.request, slug)).toEqual(TERSEMBUNYI);

  await panel(page).getByRole("button", { name: "Tandai Siap Tinjau" }).click();
  await expect(panel(page).locator(".jr-status")).toHaveText("Siap Tinjau");
  expect(await tampakPublik(page.request, slug)).toEqual(TERSEMBUNYI);

  await terbitkan.click();
  await expect(panel(page).locator(".jr-status")).toContainText(/^Terbit\d+ \S+ \d{4} pukul/);
  // Halaman yang sedang dirender saat tulisan terbit disegarkan ulang beberapa detik kemudian.
  await expect
    .poll(() => tampakPublik(page.request, slug), { timeout: 10_000 })
    .toEqual({ halaman: 200, kartu: 200, rss: true, peta: true, jurnal: true, beranda: expect.any(Boolean) });
  await expect(page.getByLabel("Alamat", { exact: true })).toBeDisabled();

  const publik = await page.context().newPage();
  await publik.route("**/api/**", (r) => (r.request().url().includes("/api/konten/gambar/") ? r.fallback() : r.fulfill({ status: 503, json: {} })));
  await publik.goto(`/jurnal/${slug}`);
  await expect(publik.getByRole("heading", { level: 1 })).toHaveText(judul);
  const isi = publik.locator(".bch-tulisan-isi");
  await expect(isi.locator("> p").first()).toHaveText("Paragraf pembuka.");
  await expect(isi.getByRole("heading", { level: 2 })).toHaveText("Bagian Kedua");
  await expect(isi.locator("blockquote")).toHaveText("Kalimat kutipan.");
  await expect(isi.getByRole("link", { name: "Baca aturannya" })).toHaveAttribute("rel", "noopener noreferrer");
  await expect(isi.getByRole("img", { name: "Bidang merah bata" })).toHaveAttribute("srcset", /-kecil\.webp 480w, \S+-besar\.webp 700w$/);
  await expect(isi.locator("figcaption")).toHaveText("Foto: Redaksi");
  await expect(publik.locator("article > figure figcaption")).toHaveText("Gambar uji. Ilustrasi: Redaksi");
  await expect(publik.locator(".bch-rujukan li")).toHaveText(["Dokumen Uji A, 2026", "Dokumen Uji B, 2025"]);
  await expect(publik.locator(".bch-baca-juga li")).toHaveCount(3);
  await expect(publik.locator(".bch-baca-juga li").first()).toContainText("Raja Isa bin Raja Ali");
  // Sisipan Rujukan dan Baca Juga hanya di kaki tulisan, tidak di tengah teks.
  await expect(isi.locator(".bch-rujukan, .bch-baca-juga")).toHaveCount(0);

  // Perubahan sesudah terbit tersimpan, tetapi pembaca baru melihatnya setelah diterbitkan.
  await page.getByLabel("Ringkasan", { exact: true }).fill("Ringkasan yang diperbarui.");
  await tersimpan(page);
  await expect(panel(page)).toContainText("Pembaca masih melihat versi sebelumnya");
  await publik.reload();
  await expect(publik.locator(".bch-tulisan-dek")).toHaveText("Ringkasan dermaga uji.");
  await panel(page).getByRole("button", { name: "Terbitkan Perubahan" }).click();
  await expect(panel(page).getByRole("status")).toHaveText("Perubahan sudah terbit.");
  await publik.reload();
  await expect(publik.locator(".bch-tulisan-dek")).toHaveText("Ringkasan yang diperbarui.");

  page.once("dialog", (d) => void d.accept());
  await panel(page).getByRole("button", { name: "Tarik Tulisan" }).click();
  await expect(panel(page).locator(".jr-status")).toHaveText("Ditarik");
  // Sama seperti saat terbit.
  await expect.poll(() => tampakPublik(page.request, slug), { timeout: 10_000 }).toEqual(TERSEMBUNYI);
});

test("tulisan terjadwal tidak terbaca di mana pun sebelum waktunya", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `terjadwal-${acak()}`;
  const { keadaan } = await r.simpan(await r.isi(`Tulisan ${slug}`, slug));
  await page.goto(`/admin/jurnal/${keadaan.id}`);
  await page.getByLabel("Pilih Tanggal dan Jam").check();
  await page.getByLabel("Tanggal", { exact: true }).fill("2099-01-02");
  await page.getByLabel("Jam WIB").fill("08:30");
  await panel(page).getByRole("button", { name: "Simpan Jadwal" }).click();
  await expect(panel(page).locator(".jr-status")).toHaveText("Terjadwal2 Januari 2099 pukul 08.30 WIB");
  expect(await tampakPublik(page.request, slug)).toEqual(TERSEMBUNYI);

  // Tetap tersembunyi setelah dibuka lagi, dan jadwalnya terbaca kembali.
  await page.reload();
  await expect(page.getByLabel("Tanggal", { exact: true })).toHaveValue("2099-01-02");
  await expect(page.getByLabel("Jam WIB")).toHaveValue("08:30");

  // Jam yang sudah lewat berarti langsung terbit dengan tanggal itu.
  await page.getByLabel("Tanggal", { exact: true }).fill("2026-11-20");
  await panel(page).getByRole("button", { name: "Perbarui Jadwal" }).click();
  await expect(panel(page).locator(".jr-status")).toHaveText("Terbit20 November 2026 pukul 08.30 WIB");
  await page.goto(`/jurnal/${slug}`);
  await expect(page.locator(".bch-tulisan-byline")).toContainText("Terbit 20 November 2026");
  expect(await (await page.request.get("/rss.xml")).text()).toContain("Fri, 20 Nov 2026 01:30:00 GMT");
});

test("infografik disisipkan di tulisan, dan tulisannya terkumpul di halaman Infografik", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const konten = async (data: Record<string, unknown>) => page.request.post("/api/admin/konten", { headers: kepala(baseURL), data });
  const kode = acak();
  const slug = `berinfografik-${kode}`;
  const grafik = {
    slug: `grafik-${kode}`,
    judul: `Grafik ${kode}`,
    ringkasan: "Ringkasan grafik uji.",
    topik: "Ekonomi",
    tanggal: "2026-12-30",
    gambar: (await r.unggah()).src,
    lebar: 2000,
    tinggi: 1250,
    deskripsi: "Tiga batang uji.",
    sumber: "Dokumen Uji, 2026",
    terbit: true,
  };
  expect((await konten({ aksi: "simpan_infografik", data: grafik })).ok()).toBe(true);

  const { keadaan } = await r.simpan(await r.isi(`Berinfografik ${kode}`, slug, { rubrik: "Berita", topik: "Ekonomi", wilayah: "Bengkong" }));
  await page.goto(`/admin/jurnal/${keadaan.id}`);
  await editor(page).click();
  await page.getByRole("toolbar", { name: "Alat Tulis" }).getByRole("button", { name: "Infografik" }).click();
  await page.getByLabel("Pilih Infografik").selectOption({ label: grafik.judul });
  await page.getByRole("button", { name: "Sisipkan" }).click();
  await expect(editor(page).locator("figure")).toContainText(grafik.judul);
  await expect(page.locator('[data-periksa="infografik"]')).toHaveCount(0);
  await tersimpan(page);
  await panel(page).getByRole("button", { name: "Terbitkan", exact: true }).click();
  await expect(panel(page).locator(".jr-status")).toContainText("Terbit");

  await page.goto(`/jurnal/${slug}`);
  const sisipan = page.locator(".bch-tulisan-isi figure");
  await expect(sisipan.getByRole("img", { name: `Infografik: ${grafik.judul}` })).toBeVisible();
  await expect(sisipan).toContainText("Data dari Dokumen Uji, 2026");
  await sisipan.getByText("Isi Infografik dalam Teks").click();
  await expect(sisipan.getByText("Tiga batang uji.")).toBeVisible();
  await expect(page.locator(".bch-remah")).toContainText("Berita");

  // Halaman yang sedang dirender saat tulisan terbit disegarkan ulang beberapa detik kemudian.
  await expect(async () => {
    await page.goto("/infografik");
    const kartu = page.locator(".ig-kartu", { hasText: kode });
    await expect(kartu).toHaveCount(1);
    await expect(kartu).toHaveAttribute("href", `/jurnal/${slug}`);
    await page.goto("/info/kecamatan/bengkong");
    await expect(page.getByRole("link", { name: `Berinfografik ${kode}` })).toHaveAttribute("href", `/jurnal/${slug}`);
    await page.goto("/berita");
    await expect(page.locator(".jd-daftar li", { hasText: kode })).toContainText("Dengan Infografik");
    await page.goto(`/infografik/${grafik.slug}`);
    await expect(page.getByText("Dibahas di tulisan")).toContainText(`Berinfografik ${kode}`);
  }).toPass({ timeout: 20_000 });

  // Infografik yang dipakai tulisan tayang tidak bisa dihapus, dijadikan draf, atau diganti alamatnya.
  await page.goto("/admin/infografik");
  const baris = page.locator(".bch-adm-baris li", { hasText: grafik.judul });
  page.once("dialog", (d) => void d.accept());
  await baris.getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByText(`Infografik ini dipakai di tulisan “Berinfografik ${kode}”`)).toBeVisible();
  await expect(baris).toHaveCount(1);
  await page.goto(`/infografik/${grafik.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(grafik.judul);
});

test("Opini: penulis atas nama orang, tanpa rujukan, dengan keterangan untuk pembaca", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `opini-${acak()}`;
  const isi = await r.isi(`Opini ${slug}`, slug, { rubrik: "Opini", rujukan: [] });
  const { keadaan } = await r.simpan(isi);
  expect((await r.terbitkan(keadaan)).ok).toBe(false);
  const lagi = await r.simpan({ ...isi, penulis: "Penulis Uji" }, keadaan);
  expect((await r.terbitkan(lagi.keadaan)).ok).toBe(true);
  await page.goto(`/jurnal/${slug}`);
  await expect(page.locator(".bch-tulisan-byline")).toContainText("Oleh Penulis Uji");
  await expect(page.locator("article > header")).toContainText("bukan sikap redaksi Barelang.co");
  expect(await page.content()).toContain('"OpinionNewsArticle"');
});

test("tulisan Liputan tampil di rubriknya, di Liputan, di beranda, dan di dropdown", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `kuliner-${acak()}`;
  await r.terbitkan((await r.simpan(await r.isi(`Kuliner ${slug}`, slug, { rubrik: "Kuliner", topik: "Makanan" }))).keadaan);
  await expect(async () => {
    for (const h of ["/liputan/kuliner", "/liputan", "/jurnal", "/"]) {
      await page.goto(h);
      const kartu = page.locator(`main a[href="/jurnal/${slug}"]`).first();
      // Di beranda, tulisan terbaru dari tiap rubrik bergiliran di kartu besar: maju sampai gilirannya.
      const maju = page.getByRole("button", { name: "Tulisan Berikutnya" });
      for (let i = 0; h === "/" && i < 4 && (await kartu.getAttribute("data-kini")) === null && (await kartu.getAttribute("inert")) !== null; i++) await maju.click();
      await expect(kartu, h).toBeVisible();
    }
    const menu = await (await page.request.get("/api/menu")).json();
    expect(menu.kuliner.map((k: { href: string }) => k.href)).toContain(`/jurnal/${slug}`);
    expect(menu.otomotif.map((k: { href: string }) => k.href)).not.toContain(`/jurnal/${slug}`);
  }).toPass({ timeout: 20_000 });
  await page.goto("/liputan/kuliner");
  await expect(page.locator(".jd-kosong")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  for (const h of ["/jurnal", "/liputan/kuliner", "/infografik"]) {
    await page.goto(h);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${h} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), h).toBeLessThanOrEqual(0);
  }
});

test("komunitas ditambah, diubah, disembunyikan, dan dihapus dari dashboard", async ({ page }) => {
  const nama = `Uji ${acak()}`;
  await page.goto("/admin/komunitas");
  await page.getByLabel("Nama").fill(nama);
  await page.getByLabel("Kegiatan").fill("Lari");
  await page.getByLabel("Instagram").fill("bukan akun");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Akun Instagram tidak dikenal.")).toBeVisible();
  await page.getByLabel("Instagram").fill("https://www.instagram.com/Uji.Dashboard/?hl=en");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Tampil di halaman Komunitas.")).toBeVisible();

  const kartu = page.locator(".kom-kartu", { hasText: nama });
  await expect(async () => {
    await page.goto("/komunitas");
    await expect(kartu).toHaveAttribute("href", "https://www.instagram.com/uji.dashboard/", { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  // Tanpa logo yang tampil huruf pertama namanya.
  await expect(kartu.locator(".kom-logo")).toHaveText("U");

  await page.goto("/admin/komunitas");
  const baris = page.locator(".bch-adm-baris li", { hasText: nama });
  await baris.getByRole("button", { name: "Ubah" }).click();
  await expect(page.getByLabel("Instagram")).toHaveValue("uji.dashboard");
  await page.getByLabel("Tampilkan di Situs").uncheck();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(baris).toContainText("Draf");
  await expect(async () => {
    await page.goto("/komunitas");
    await expect(kartu).toHaveCount(0, { timeout: 1000 });
  }).toPass({ timeout: 20_000 });

  await page.goto("/admin/komunitas");
  page.once("dialog", (d) => d.accept());
  await baris.getByRole("button", { name: "Hapus" }).click();
  await expect(baris).toHaveCount(0);
});

test("konser dan acara sepanjang tahun ditambah, diubah, dan dihapus dari dashboard", async ({ page }) => {
  const nama = `Uji ${acak()}`;
  const simpan = page.getByRole("button", { name: "Simpan" });
  await page.goto("/admin/agenda");
  await page.getByLabel("Nama Acara").fill(nama);
  await page.getByLabel("Lokasi", { exact: true }).fill("Lapangan Uji");
  await page.getByLabel("Tanggal Mulai").fill("2099-05-04");
  await page.getByLabel("Artis").fill("Jumat: Band Uji, Penyanyi Uji");
  await simpan.click();
  await expect(page.getByText("Acara tampil di Things to Do.")).toBeVisible();

  const konser = page.locator(".ttd-konser li", { hasText: nama });
  await expect(async () => {
    await page.goto("/things-to-do");
    await expect(konser.locator("[data-tanggal]")).toHaveText("4Mei2099", { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await expect(konser).toContainText("Band Uji \u00b7 Penyanyi Uji");

  await page.goto("/admin/agenda");
  const baris = page.locator(".bch-adm-baris li", { hasText: nama });
  await baris.getByRole("button", { name: "Ubah" }).click();
  await expect(page.getByLabel("Tanggal Mulai")).toHaveValue("2099-05-04");
  await page.getByLabel("Tanggal Mulai").fill("");
  await page.getByLabel("Masukkan ke Acara Sepanjang Tahun").check();
  await page.getByLabel("Tulisan di Kartu Tanggal").fill("27 Ramadan");
  await page.getByLabel("Bulan", { exact: true }).selectOption({ label: "Maret" });
  await simpan.click();
  await expect(baris).toContainText("27 Ramadan");
  await expect(async () => {
    await page.goto("/things-to-do");
    await expect(page.locator('[data-bulan="3"] [data-acara]', { hasText: nama })).toHaveCount(1, { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await expect(konser).toHaveCount(0);

  await page.goto("/admin/agenda");
  page.once("dialog", (d) => d.accept());
  await baris.getByRole("button", { name: "Hapus" }).click();
  await expect(baris).toHaveCount(0);
});

test("riwayat versi bisa dilihat dan dikembalikan", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `versi-${acak()}`;
  const isi = await r.isi("Judul Pertama", slug, { dok: { type: "doc", content: [paragraf("Isi versi pertama.")] } });
  const satu = await r.terbitkan((await r.simpan(isi)).keadaan);
  await r.simpan({ ...isi, judul: "Judul Kedua", dok: { type: "doc", content: [paragraf("Isi versi kedua.")] } }, satu.keadaan);

  await page.goto(`/admin/jurnal/${satu.keadaan.id}`);
  await expect(editor(page)).toHaveText("Isi versi kedua.");
  await page.getByText("Riwayat Versi").click();
  const versi = page.locator(".jr-riwayat li");
  await expect(versi).toHaveCount(3);
  await expect(versi.first()).toContainText("Sekarang");
  await expect(versi.nth(1)).toContainText("Terbit · 3 kata");

  await versi.nth(1).getByRole("button", { name: "Lihat" }).click();
  await expect(page.frameLocator("iframe").getByRole("heading", { level: 1 })).toHaveText("Judul Pertama");
  await page.getByRole("button", { name: "Tutup" }).click();

  page.once("dialog", (d) => void d.accept());
  await versi.nth(1).getByRole("button", { name: "Kembalikan" }).click();
  await expect(page.getByLabel("Judul", { exact: true })).toHaveValue("Judul Pertama");
  await expect(editor(page)).toHaveText("Isi versi pertama.");
  await tersimpan(page);
  // Versi yang tadinya terbaru tetap ada, jadi pengembaliannya pun bisa dibatalkan.
  await page.getByText("Riwayat Versi").click();
  await expect(versi).toHaveCount(4);
  await expect(versi.first()).toContainText("Dikembalikan");
});

test("pratinjau ponsel dan laptop memakai halaman tulisan yang sebenarnya", async ({ page, baseURL, browser }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `pratinjau-${acak()}`;
  const { keadaan } = await r.simpan(await r.isi(`Draf ${slug}`, slug));
  await page.goto(`/admin/jurnal/${keadaan.id}`);
  await page.getByLabel("Ringkasan", { exact: true }).fill("Diketik sesaat sebelum pratinjau.");
  await page.getByRole("button", { name: "Pratinjau" }).filter({ visible: true }).first().click();
  const bingkai = page.frameLocator("iframe");
  await expect(bingkai.locator("article.bch-tulisan h1")).toHaveText(`Draf ${slug}`);
  await expect(bingkai.locator(".bch-tulisan-dek")).toHaveText("Diketik sesaat sebelum pratinjau.");
  const lebar = () => bingkai.locator("body").evaluate(() => window.innerWidth);
  expect(await lebar()).toBe(390);
  await bingkai.locator(".bch-tulisan-byline a").click();
  await expect(bingkai.locator("article.bch-tulisan h1")).toBeVisible();
  await page.getByRole("button", { name: "Laptop" }).click();
  await expect(bingkai.locator("article.bch-tulisan h1")).toBeVisible();
  expect(await lebar()).toBe(1280);

  // Tanpa masuk, drafnya tidak terbaca. Halaman lain tetap tidak boleh dibingkai.
  const tamu = await browser.newContext({ baseURL });
  const alamat = `/admin/jurnal/${keadaan.id}/pratinjau`;
  const jawab = await tamu.request.get(alamat);
  expect(await jawab.text()).not.toContain(slug);
  expect(jawab.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  const lain = await tamu.request.get("/admin/jurnal");
  expect(lain.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(lain.headers()["x-frame-options"]).toBe("DENY");
  await tamu.close();
});

test("dua tab tidak saling menimpa", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `bentrok-${acak()}`;
  const isi = await r.isi("Judul Awal", slug);
  const { keadaan } = await r.simpan(isi);
  await page.goto(`/admin/jurnal/${keadaan.id}`);
  await expect(editor(page)).toBeVisible();
  expect((await r.simpan({ ...isi, judul: "Dari Tab Lain" }, keadaan)).ok).toBe(true);

  await page.getByLabel("Judul", { exact: true }).fill("Dari Tab Ini");
  await expect(panel(page).getByRole("alert")).toContainText("diubah di tab atau perangkat lain", { timeout: 15_000 });
  await expect(panel(page).locator(".jr-simpan")).toHaveText("Tidak disimpan");
  await panel(page).getByRole("button", { name: "Pakai yang di Sini" }).click();
  await tersimpan(page);
  await page.reload();
  await expect(page.getByLabel("Judul", { exact: true })).toHaveValue("Dari Tab Ini");
});

test("gambar diperkecil dalam tiga ukuran, berkas lain ditolak", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const { src, w, h } = await r.unggah();
  expect([w, h]).toEqual([1600, 1000]);
  for (const [ukuran, lebar] of [["kecil", 480], ["sedang", 960], ["besar", 1600]] as const) {
    const g = await page.request.get(src.replace("-besar.webp", `-${ukuran}.webp`));
    expect(g.headers()["content-type"]).toBe("image/webp");
    expect((await sharp(await g.body()).metadata()).width).toBe(lebar);
  }
  const kirim = (name: string, mimeType: string, buffer: Buffer) =>
    page.request.post("/api/admin/unggah", { headers: kepala(baseURL), multipart: { folder: "jurnal", berkas: { name, mimeType, buffer } } });
  expect((await kirim("a.svg", "image/svg+xml", Buffer.from("<svg/>"))).status()).toBe(400);
  expect((await kirim("a.jpg", "image/jpeg", Buffer.from("bukan gambar"))).ok()).toBe(false);
  expect((await kirim("a.jpg", "image/jpeg", Buffer.alloc(12 * 1024 * 1024 + 1))).status()).toBe(413);
  expect((await page.request.get("/api/konten/gambar/..%2f..%2fpackage.json")).status()).toBe(404);
});

test("server memeriksa sendiri: akses, kelengkapan, dan isi berbahaya", async ({ page, baseURL, browser }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `periksa-${acak()}`;
  const isi = await r.isi("Judul Periksa", slug, {
    dok: {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "<script>window.bocor=1</script> tulis", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] },
        { type: "gambar", attrs: { src: "https://pelacak.test/a.gif", w: 1, h: 1, alt: "a", ket: "", kredit: "b" } },
      ],
    },
  });

  const tamu = await browser.newContext({ baseURL });
  expect((await tamu.request.post(API, { headers: kepala(baseURL), data: { aksi: "simpan", id: null, revisi: null, isi } })).status()).toBe(403);
  expect((await tamu.request.get(`${API}?id=${randomUUID()}`)).status()).toBe(403);
  await tamu.close();
  expect((await page.request.post(API, { headers: { Origin: "https://jahat.test" }, data: { aksi: "simpan", id: null, revisi: null, isi } })).status()).toBe(403);

  const kurang = await r.simpan({ ...isi, ringkasan: "", rujukan: [] });
  const tolak = await r.terbitkan(kurang.keadaan);
  expect(tolak).toMatchObject({ ok: false, galat: { ringkasan: expect.any(String), rujukan: expect.any(String) } });

  const lengkap = await r.simpan(isi, kurang.keadaan);
  expect((await r.terbitkan(lengkap.keadaan)).ok).toBe(true);
  await page.goto(`/jurnal/${slug}`);
  await expect(page.locator(".bch-tulisan-isi")).toHaveText("<script>window.bocor=1</script> tulis");
  await expect(page.locator(".bch-tulisan-isi :is(a, img, script)")).toHaveCount(0);
  expect(await page.evaluate(() => "bocor" in window)).toBe(false);
});

test("daftar tulisan: saring status dan hapus", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `hapus-${acak()}`;
  await r.terbitkan((await r.simpan(await r.isi(`Hapus ${slug}`, slug))).keadaan);
  await page.goto("/admin/jurnal");
  await page.getByRole("button", { name: /^Terbit \d+$/ }).click();
  const baris = page.locator(".bch-adm-baris li", { hasText: slug });
  await expect(baris).toContainText("Terbit");
  await expect(page.locator('.bch-adm-baris li:not([data-status="terbit"])')).toHaveCount(0);
  page.once("dialog", (d) => void d.accept());
  await baris.getByRole("button", { name: "Hapus" }).click();
  await expect(baris).toHaveCount(0);
  // Beranda yang sedang dirender saat tulisan dihapus disegarkan ulang beberapa detik kemudian.
  await expect.poll(() => tampakPublik(page.request, slug), { timeout: 10_000 }).toEqual(TERSEMBUNYI);
});

test("layar sunting: tanpa pelanggaran aksesibilitas dan tidak melebar", async ({ page, baseURL }) => {
  const r = redaksi(page.request, baseURL);
  const slug = `akses-${acak()}`;
  const { keadaan } = await r.simpan(await r.isi(`Akses ${slug}`, slug, { ringkasan: "" }));
  for (const h of ["/admin/jurnal", `/admin/jurnal/${keadaan.id}`]) {
    await page.goto(h);
    await expect(page.locator("[data-admin-masuk]")).toBeVisible();
    if (h !== "/admin/jurnal") await expect(editor(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${h} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), h).toBeLessThanOrEqual(0);
  }
});

test("kode editor hanya termuat di layar sunting", async ({ page }) => {
  const adaEditor = async (h: string) => {
    await page.goto(h, { waitUntil: "networkidle" });
    return page.evaluate(async () => {
      const berkas = performance.getEntriesByType("resource").map((r) => r.name).filter((n) => /\/_next\/static\/.*\.js/.test(n));
      const isi = await Promise.all(berkas.map(async (b) => (await fetch(b)).text()));
      return isi.some((t) => t.includes("ProseMirror"));
    });
  };
  // Layar sunting dicek juga, supaya tes ini gagal bila penandanya berganti nama.
  expect(await adaEditor("/admin/jurnal/baru")).toBe(true);
  for (const h of ["/", "/jurnal", "/jurnal/nongsa-dan-mandat-1829", "/infografik", "/admin/jurnal"]) expect(await adaEditor(h), h).toBe(false);
});
