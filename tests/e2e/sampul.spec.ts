import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import rute from "../../data/peta/trans-batam-rute.json" with { type: "json" };

// Peta isometrik di puncak beranda, selebar layar, tepat di bawah menu (pemilik, 30 Des 2026: petanya tetap di atas).
// Semua /api/* ditiru supaya tes tidak memanggil MSS, BMKG, atau feed berita.

const SAMPUL = "Isometric Batam";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, json: {} }));
});

test.describe("sampul beranda", () => {
  test("peta tepat di bawah menu, selebar layar, atribusi bertaut, dan judul tulisan terlihat di layar pertama", async ({ page }, info) => {
    await page.setViewportSize(info.project.name === "hp" ? { width: 375, height: 812 } : { width: 1366, height: 850 });
    await page.goto("/");
    const sampul = page.getByRole("region", { name: SAMPUL, exact: true });
    await expect(sampul.locator("img").first()).toHaveAttribute("alt", /Peta isometrik/);
    const [kotak, kepala] = [await sampul.boundingBox(), await page.locator("header.bch-kepala").boundingBox()];
    expect(Math.round(kotak?.width ?? 0)).toBe(await page.evaluate(() => document.documentElement.clientWidth));
    expect(Math.abs((kotak?.y ?? 0) - ((kepala?.y ?? 0) + (kepala?.height ?? 0)))).toBeLessThanOrEqual(1);
    const utama = await page.locator(".mx-utama").boundingBox();
    expect(utama?.y ?? 0).toBeGreaterThanOrEqual((kotak?.y ?? 0) + (kotak?.height ?? 0));
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(sampul.getByRole("link", { name: "© OpenStreetMap" })).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
    // Judul peta dan tombolnya di kanan, tidak di bawah logo; judul tepat di atas tombol (pemilik 30 Des 2026).
    const judul = await sampul.getByRole("heading", { name: SAMPUL }).boundingBox();
    const tombol = await sampul.getByRole("button", { name: "Jelajahi Peta" }).boundingBox();
    const jarak = (tombol?.y ?? 0) - ((judul?.y ?? 0) + (judul?.height ?? 0));
    expect(jarak).toBeGreaterThanOrEqual(4);
    expect(jarak).toBeLessThanOrEqual(16);
    const logo = await page.locator("header.bch-kepala a").first().boundingBox();
    for (const x of [judul?.x ?? 0, tombol?.x ?? 0]) expect(x).toBeGreaterThan((logo?.x ?? 9999) + (logo?.width ?? 0));
  });

  test("Lewati peta memindahkan fokus ke isi beranda", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "tidak ada keyboard fisik di profil HP");
    await page.goto("/");
    const lewati = page.getByRole("link", { name: "Lewati peta" });
    await lewati.focus();
    await expect(lewati).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#isi-beranda")).toBeFocused();
  });

  test("desktop: peta interaktif menggantikan gambar, gulir biasa tetap menggulir halaman", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "peta langsung dimuat hanya di layar bertetikus");
    await page.goto("/");
    const peta = page.locator(".bch-peta-sampul");
    await expect(peta).toHaveAttribute("data-keadaan", "siap", { timeout: 30_000 });
    await expect(page.locator(".bch-sampul picture")).toHaveCSS("opacity", "0");
    const k = await page.locator(".bch-sampul").boundingBox();
    const awal = await page.evaluate(() => window.scrollY);
    await page.mouse.move(600, (k?.y ?? 0) + 150);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(awal);
  });

  test("Jelajahi: layar penuh, posisi di alamat, Esc menutup dan fokus kembali", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Jelajahi Peta" }).click();
    const dialog = page.getByRole("dialog", { name: "Jelajahi Peta" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Keluar Peta" })).toBeFocused();
    await expect(page.locator(".bch-peta-sampul .openseadragon-canvas").first()).toBeAttached({ timeout: 30_000 });
    await dialog.getByRole("button", { name: "Perbesar peta isometrik" }).click();
    await expect.poll(() => page.evaluate(() => location.hash), { timeout: 10_000 }).toMatch(/^#\d+,\d+,\d*\.?\d+$/);
    await expect(dialog.locator(".bch-peta-atribusi")).toHaveText("© OpenStreetMap");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(() => location.hash)).toBe("");
    await expect(page.getByRole("button", { name: "Jelajahi Peta" })).toBeFocused();
  });

  test("alamat berposisi langsung membuka Jelajahi", async ({ page }) => {
    await page.goto("/#7400,2600,1.5000");
    await expect(page.getByRole("dialog", { name: "Jelajahi Peta" })).toBeVisible({ timeout: 15_000 });
  });

  test("ponsel: peta baru dimuat setelah Jelajahi ditekan", async ({ page }, info) => {
    test.skip(info.project.name !== "hp", "hanya layar sentuh");
    await page.goto("/");
    await page.waitForTimeout(1500);
    await expect(page.locator(".openseadragon-canvas")).toHaveCount(0);
    await page.getByRole("button", { name: "Jelajahi Peta" }).click();
    await expect(page.locator(".bch-peta-sampul .openseadragon-canvas").first()).toBeAttached({ timeout: 30_000 });
  });

  test("Jelajahi lolos axe", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Jelajahi Peta" }).click();
    await expect(page.locator(".bch-peta-sampul .openseadragon-canvas").first()).toBeAttached({ timeout: 30_000 });
    const { violations } = await new AxeBuilder({ page }).include(".bch-peta-sampul").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  test("sampul lolos axe di dua tema", async ({ page }) => {
    for (const tema of ["light", "dark"] as const) {
      await page.addInitScript((t) => localStorage.setItem("bch-theme", t), tema);
      await page.goto("/");
      const { violations } = await new AxeBuilder({ page }).include(".bch-sampul").analyze();
      expect(violations.map((v) => `${tema} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    }
  });
});

// Tempat untuk Dilihat (pola miniWorld, 11 Des 2026): deretan kartu, panel info, dan label tempat di peta.
test.describe("Jelajahi: Tempat untuk Dilihat", () => {
  async function bukaJelajahi(page: Page) {
    await page.goto("/");
    await page.getByRole("button", { name: "Jelajahi Peta" }).click();
    const dialog = page.getByRole("dialog", { name: "Jelajahi Peta" });
    await expect(page.locator(".bch-peta-sampul .openseadragon-canvas").first()).toBeAttached({ timeout: 30_000 });
    return dialog;
  }

  /** Penanda yang disorot ada di area peta yang tidak tertutup panel, deretan kartu, dan bilah atas. */
  async function penandaDiAreaBebas(page: Page) {
    return page.evaluate(() => {
      const kotak = (s: string) => document.querySelector(s)?.getBoundingClientRect();
      const p = kotak(".bch-pilihan-dipilih .bch-pilihan-titik");
      const panel = kotak(".bch-tempat-panel");
      const deret = kotak(".bch-tempat-deret");
      if (!p || !panel || !deret) return false;
      const x = p.left + p.width / 2;
      const y = p.top + p.height / 2;
      const samping = panel.width < innerWidth * 0.6;
      const bebasPanel = samping ? x < panel.left : y < panel.top;
      return bebasPanel && y < deret.top && x > 0 && y > 60;
    });
  }

  test("kartu menerbangkan peta ke tempatnya, menyorot penanda, membuka panel, dan menulis alamat", async ({ page }) => {
    const dialog = await bukaJelajahi(page);
    const deret = dialog.getByRole("region", { name: "Tempat untuk Dilihat" });
    await expect(deret.locator(".bch-tempat-kartu")).toHaveCount(5);
    const kartu = deret.getByRole("button", { name: "Masjid Agung Batam" });
    await kartu.click();
    await expect(kartu).toHaveAttribute("aria-pressed", "true");
    const panel = dialog.getByRole("region", { name: "Info tempat" });
    await expect(panel.getByRole("heading", { name: "Masjid Agung Batam" })).toBeVisible();
    await expect(panel).toContainText("Diringkas dari Wikipedia");
    await expect(panel.getByRole("link", { name: "Street View" })).toHaveAttribute(
      "href",
      /^https:\/\/www\.google\.com\/maps\/@\?api=1&map_action=pano&viewpoint=1\.\d+,104\.\d+$/,
    );
    await expect(panel.getByRole("link", { name: "Buka di Google Maps" })).toHaveAttribute("target", "_blank");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#tempat=masjid-agung-batam");
    await expect(page.locator(".bch-pilihan-dipilih")).toHaveAttribute("data-id", "masjid-agung-batam");
    await expect(page.locator(".bch-pilihan-bentuk")).toHaveCount(1);
    await expect.poll(() => penandaDiAreaBebas(page), { timeout: 15_000 }).toBe(true);
  });

  test("label tempat di peta membuka panel yang sama", async ({ page }) => {
    const dialog = await bukaJelajahi(page);
    const penanda = page.locator('.bch-pilihan[data-id="jembatan-barelang"]');
    await expect(penanda).toBeVisible({ timeout: 30_000 });
    await penanda.click();
    await expect(dialog.getByRole("region", { name: "Info tempat" }).getByRole("heading", { name: "Jembatan Barelang" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Jembatan Barelang", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#tempat=jembatan-barelang");
  });

  test("Esc menutup panel dulu, lalu Jelajahi", async ({ page }) => {
    const dialog = await bukaJelajahi(page);
    await dialog.getByRole("region", { name: "Tempat untuk Dilihat" }).getByRole("button", { name: "Nagoya" }).click();
    const panel = dialog.getByRole("region", { name: "Info tempat" });
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(page.locator(".bch-pilihan-dipilih")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/^#\d+,\d+,\d*\.?\d+$/);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("alamat #tempat= langsung membuka Jelajahi dan panel tempat itu", async ({ page }) => {
    await page.goto("/#tempat=nagoya");
    const dialog = page.getByRole("dialog", { name: "Jelajahi Peta" });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByRole("heading", { name: "Nagoya", exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".bch-pilihan-dipilih")).toHaveAttribute("data-id", "nagoya");
    await expect(dialog.getByRole("region", { name: "Info tempat" })).toContainText("Mall Nagoya Hill Shopping Centre");
  });

  test("deretan kartu bisa disembunyikan", async ({ page }) => {
    const dialog = await bukaJelajahi(page);
    const deret = dialog.getByRole("region", { name: "Tempat untuk Dilihat" });
    await deret.getByRole("button", { name: "Sembunyikan" }).click();
    await expect(deret.locator(".bch-tempat-kartu")).toHaveCount(5);
    await expect(deret.locator(".bch-tempat-kartu").first()).toBeHidden();
    await deret.getByRole("button", { name: "Tampilkan" }).click();
    await expect(deret.locator(".bch-tempat-kartu").first()).toBeVisible();
  });

  test("ponsel: panel jadi lembar di atas deretan kartu dan tombol +/− disembunyikan", async ({ page }, info) => {
    test.skip(info.project.name !== "hp", "tata letak layar sempit");
    const dialog = await bukaJelajahi(page);
    await dialog.getByRole("region", { name: "Tempat untuk Dilihat" }).getByRole("button", { name: "Ocarina" }).click();
    const panel = dialog.getByRole("region", { name: "Info tempat" });
    await expect(panel).toBeVisible();
    const [p, d] = [await panel.boundingBox(), await dialog.locator(".bch-tempat-deret").boundingBox()];
    expect((p?.y ?? 0) + (p?.height ?? 0)).toBeLessThanOrEqual(d?.y ?? 0);
    await expect(dialog.getByRole("button", { name: "Perbesar peta isometrik" })).toBeHidden();
    await expect.poll(() => penandaDiAreaBebas(page), { timeout: 15_000 }).toBe(true);
  });

  test("hasil cari tempat biasa membuka panel yang sama", async ({ page }) => {
    const dialog = await bukaJelajahi(page);
    const cari = dialog.getByRole("searchbox", { name: "Cari tempat di peta" });
    await expect(cari).toBeVisible({ timeout: 30_000 });
    await cari.fill("harbour");
    const hasil = dialog.getByRole("list", { name: "Hasil pencarian" }).getByRole("button").first();
    const nama = (await hasil.locator(".bch-poi-cari-nama").textContent()) ?? "";
    await hasil.click();
    const panel = dialog.getByRole("region", { name: "Info tempat" });
    await expect(panel.getByRole("heading", { name: nama, exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Buka di Google Maps" })).toBeVisible();
    await expect(dialog.locator(".bch-tempat-kartu[aria-pressed=true]")).toHaveCount(0);
  });

  test("Jelajahi dengan panel terbuka lolos axe", async ({ page }) => {
    const dialog = await bukaJelajahi(page);
    await dialog.getByRole("region", { name: "Tempat untuk Dilihat" }).getByRole("button", { name: "Harbour Bay" }).click();
    await expect(dialog.getByRole("region", { name: "Info tempat" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include(".bch-peta-sampul").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

// Laut anime (pemilik 30 Des 2026: "Biru laut") digambar di layar, bukan di ubin peta (components/site/lautAnime.ts).
test.describe("Jelajahi: laut", () => {
  test("laut di atas gambar peta dan di bawah garis rute; bila petaknya gagal dimuat, laut ubin yang tampil", async ({ page }) => {
    await page.goto("/#50000,20000,0.05");
    const peta = page.locator(".bch-peta-sampul");
    const urutan = () =>
      page.evaluate(() => {
        const laut = document.querySelector(".bch-peta-sampul-osd .bch-peta-laut");
        return [laut?.previousElementSibling?.tagName, laut?.nextElementSibling?.className];
      });
    await expect.poll(urutan, { timeout: 30_000 }).toEqual(["CANVAS", "bch-peta-kanvas"]);
    await expect(peta).not.toHaveAttribute("data-laut", "ubin");

    await page.route("**/grafis/laut/**", (r) => r.abort());
    await page.reload();
    await expect(peta).toHaveAttribute("data-laut", "ubin", { timeout: 30_000 });
    await expect(page.locator(".bch-peta-laut")).toHaveCount(0);
  });
});

// Pilihan lapisan (pemilik 28 Des 2026: tombol Tutup di pojok disangka menutup pilihan, ternyata menutup peta).
test.describe("Jelajahi: pilihan lapisan", () => {
  async function bukaLapisan(page: Page) {
    await page.goto("/");
    await page.getByRole("button", { name: "Jelajahi Peta" }).click();
    const dialog = page.getByRole("dialog", { name: "Jelajahi Peta" });
    const lapisan = dialog.getByRole("button", { name: /^Lapisan/ });
    await expect(lapisan).toBeVisible({ timeout: 30_000 });
    await lapisan.click();
    const pilihan = dialog.getByRole("region", { name: "Pilihan lapisan peta" });
    await expect(pilihan).toBeVisible();
    return { dialog, lapisan, pilihan };
  }

  test("tombol silang, Selesai, dan Esc menutup pilihan saja, peta tetap terbuka", async ({ page }) => {
    const { dialog, lapisan, pilihan } = await bukaLapisan(page);
    const cara = [
      () => pilihan.getByRole("button", { name: "Tutup pilihan lapisan" }).click(),
      () => pilihan.getByRole("button", { name: "Selesai" }).click(),
      () => page.keyboard.press("Escape"),
    ];
    for (const tutup of cara) {
      if (!(await pilihan.isVisible())) await lapisan.click();
      await expect(pilihan).toBeVisible();
      await tutup();
      await expect(pilihan).toBeHidden();
      await expect(dialog).toBeVisible();
      await expect(lapisan).toBeFocused();
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("klik di peta menutup pilihan tanpa membuka info apa pun", async ({ page }) => {
    const { dialog, pilihan } = await bukaLapisan(page);
    await pilihan.getByRole("button", { name: "Hapus Semua" }).click();
    await pilihan.getByRole("button", { name: "Kecamatan", exact: true }).click();
    const lebar = page.viewportSize()!.width;
    await page.locator(".bch-peta-sampul-osd").click({ position: { x: lebar * 0.75, y: 190 } });
    await expect(pilihan).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("region", { name: "Info tempat" })).toHaveCount(0);
  });

  test("satu kelompok bisa dimatikan dan dinyalakan sekaligus, pilihannya tetap setelah ditutup", async ({ page }) => {
    const { lapisan, pilihan } = await bukaLapisan(page);
    const bus = pilihan.getByRole("group", { name: "Trans Batam di peta" });
    const menyala = bus.locator('.bch-poi-chip[aria-pressed="true"]');
    await bus.getByRole("button", { name: "Sembunyikan Trans Batam" }).click();
    await expect(menyala).toHaveCount(0);
    await bus.getByRole("button", { name: "Tampilkan Trans Batam" }).click();
    await expect(menyala).toHaveCount(rute.koridor.length);
    await pilihan.getByRole("button", { name: "Sembunyikan Tempat" }).click();
    await pilihan.getByRole("button", { name: "Selesai" }).click();
    await expect(lapisan).toHaveText(`Lapisan${rute.koridor.length}`);
  });

  test("Hapus Semua hanya ada satu dan menghapus semuanya, garis koridor juga", async ({ page }) => {
    const { lapisan, pilihan } = await bukaLapisan(page);
    // Piksel berwarna di kanvas garis (batas wilayah dan rute bus).
    const garis = () =>
      page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>(".bch-peta-kanvas");
        const d = c?.getContext("2d")?.getImageData(0, 0, c.width, c.height).data ?? [];
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
        return n;
      });
    await expect.poll(garis, { timeout: 15_000 }).toBeGreaterThan(0);
    const hapus = pilihan.getByRole("button", { name: "Hapus Semua" });
    await expect(hapus).toHaveCount(1);
    await hapus.click();
    await expect(pilihan.locator('.bch-poi-chip[aria-pressed="true"]')).toHaveCount(0);
    await expect.poll(garis).toBe(0);
    await expect(lapisan).toHaveText("Lapisan0");
    await pilihan.getByRole("button", { name: "Atur Ulang" }).click();
    await expect.poll(garis).toBeGreaterThan(0);
  });

  test("tombol Selesai selalu terlihat dan tidak tertimpa kendali lain", async ({ page }) => {
    const { pilihan } = await bukaLapisan(page);
    for (const nama of ["Selesai", "Tutup pilihan lapisan"]) {
      const tombol = pilihan.getByRole("button", { name: nama });
      await expect(tombol).toBeInViewport({ ratio: 1 });
      await tombol.click({ trial: true });
    }
  });

  test("layar sempit: membuka Lapisan menutup info tempat supaya tidak bertumpuk", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    const { dialog, lapisan, pilihan } = await bukaLapisan(page);
    await pilihan.getByRole("button", { name: "Selesai" }).click();
    await dialog.getByRole("region", { name: "Tempat untuk Dilihat" }).getByRole("button", { name: "Nagoya" }).click();
    const info = dialog.getByRole("region", { name: "Info tempat" });
    await expect(info).toBeVisible();
    await lapisan.click();
    await expect(pilihan).toBeVisible();
    await expect(info).toHaveCount(0);
  });

  test("Jelajahi dengan pilihan lapisan terbuka lolos axe", async ({ page }) => {
    await bukaLapisan(page);
    const { violations } = await new AxeBuilder({ page }).include(".bch-peta-sampul").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

// Garis rute Trans Batam (pemilik 11 Des 2026: digambar di peta isometrik, dinilai di barelang.co).
test.describe("Jelajahi: rute Trans Batam", () => {
  test("menu Lapisan punya kelompok Trans Batam: satu tombol per koridor, catatan asal garis, bisa dimatikan", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Jelajahi Peta" }).click();
    const dialog = page.getByRole("dialog", { name: "Jelajahi Peta" });
    const lapisan = dialog.getByRole("button", { name: /^Lapisan/ });
    await expect(lapisan).toBeVisible({ timeout: 30_000 });
    await lapisan.click();
    const grup = dialog.getByRole("group", { name: "Trans Batam di peta" });
    const koridor = rute.koridor.map((k) => `Koridor ${k.nomor}`);
    await expect(grup.locator(".bch-poi-chip")).toHaveText(koridor);
    for (const nama of koridor) await expect(grup.getByRole("button", { name: nama, exact: true })).toHaveAttribute("aria-pressed", "true");
    const draf = rute.koridor.filter((k) => k.draf).map((k) => Number(k.nomor));
    await expect(grup).toContainText(`Koridor ${draf[0]}–${draf[draf.length - 1]} disusun dari Peta Bus Batam`);
    await expect(grup).not.toContainText(/draf/i);
    const k1 = grup.getByRole("button", { name: "Koridor 1", exact: true });
    await k1.click();
    await expect(k1).toHaveAttribute("aria-pressed", "false");
  });

  test("kursor di atas garis rute menampilkan nama koridornya", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "label garis hanya untuk tetikus");
    // Titik tengah garis Koridor 1 (OSM) terpanjang, di zoom yang belum menampilkan halte.
    const osm = (rute.garis as [string, number, number[], number[]][]).filter((g) => g[1] === 0);
    const t = osm.reduce((a, b) => (b[3].length > a[3].length ? b : a))[3];
    const i = Math.floor(t.length / 4) * 2;
    await page.goto(`/#${t[i]},${t[i + 1]},0.02`);
    const dialog = page.getByRole("dialog", { name: "Jelajahi Peta" });
    await expect(dialog.getByRole("button", { name: /^Lapisan/ })).toBeVisible({ timeout: 30_000 });
    const kotak = await page.locator(".bch-peta-sampul-osd").boundingBox();
    const [cx, cy] = [(kotak?.x ?? 0) + (kotak?.width ?? 0) / 2, (kotak?.y ?? 0) + (kotak?.height ?? 0) / 2];
    const tip = page.locator(".bch-peta-tip");
    await expect
      .poll(async () => {
        await page.mouse.move(cx + 1, cy);
        await page.mouse.move(cx, cy);
        return (await tip.isVisible()) ? await tip.getAttribute("data-k") : null;
      }, { timeout: 15_000 })
      .toMatch(/^Koridor \d+$/);
  });
});
