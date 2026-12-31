import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PNG } from "pngjs";

// Semua sumber data ditiru supaya tes tidak bergantung pada MSS, BMKG, atau kamera Pemko yang hidup.
const png = (() => {
  const p = new PNG({ width: 4, height: 4 });
  for (let i = 0; i < p.data.length; i += 4) {
    p.data[i] = 0;
    p.data[i + 1] = 255;
    p.data[i + 2] = 0;
    p.data[i + 3] = 255;
  }
  return PNG.sync.write(p);
})();

const pad = (n: number) => String(n).padStart(2, "0");
const tsSgt = (menitLalu: number) => {
  const d = new Date(Date.now() - menitLalu * 60000 + 8 * 3600000);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes() - (d.getUTCMinutes() % 5))}`;
};

function frames(jumlah = 6) {
  const out = [];
  for (let i = jumlah - 1; i >= 0; i--) {
    const ts = tsSgt(i * 5 + 5);
    out.push({
      url: `/api/radar-citra/${ts}`,
      ts,
      time: `${ts.slice(8, 10)}.${ts.slice(10, 12)}`,
      date: "Rabu, 4 November",
    });
  }
  return out;
}

const fmtUtc = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;

// Gema nyata di dua kecamatan Batam: kode dari lib/kecamatan-geo.json. Nongsa kena 60% daratannya (menyeluruh),
// Sekupang 43% (sebagian).
const NONGSA = {
  code: "21.71.04",
  name: "Nongsa",
  kab: "Batam",
  land: 100,
  rain: 60,
  ringan: 10,
  sedang: 10,
  lebat: 40,
};
const SEKUPANG = {
  code: "21.71.03",
  name: "Sekupang",
  kab: "Batam",
  land: 70,
  rain: 30,
  ringan: 30,
  sedang: 0,
  lebat: 0,
};
const ECHO_HUJAN = {
  near: true,
  coverage: 0.2,
  level: "lebat",
  kec: [NONGSA, SEKUPANG],
  region: { near: true, coverage: 0.1, level: "lebat", landKm2: 1000, lastTs: null, kec: [NONGSA, SEKUPANG] },
  lastTs: null,
  lookbackMin: 60,
};

async function tiruSumber(
  page: Page,
  opsi: { citraGagal?: boolean; echo?: unknown; statusKamera?: Record<string, unknown>; bmkgMati?: boolean } = {},
) {
  await page.route("**/api/berita", (r) => r.fulfill({ status: 503, json: {} }));
  await page.route("**/api/cctv-status", (r) =>
    r.fulfill({ json: { diperiksa: new Date().toISOString(), kamera: opsi.statusKamera ?? {} } }),
  );
  await page.route("**/api/frames", (r) =>
    r.fulfill({ json: { frames: frames(), stale: false, echo: opsi.echo ?? null } }),
  );
  await page.route("**/api/radar-citra/**", (r) =>
    opsi.citraGagal ? r.fulfill({ status: 404, body: "" }) : r.fulfill({ contentType: "image/png", body: png }),
  );
  await page.route("**/api/gempa", (r) => r.fulfill({ json: { status: "ok", diambil: "", gempa: [] } }));
  await page.route("**/api/peringatan-cuaca**", (r) =>
    r.fulfill({ json: { status: "ok", diambil: "", peringatan: [] } }),
  );
  await page.route("**/api/conditions", (r) => r.fulfill({ json: {} }));
  await page.route("**/api/prakiraan", (r) => r.fulfill({ status: 503, json: {} }));
  await page.route("**/api/ofs-frame", (r) => {
    const base = new Date(Date.now() - 6 * 3600000);
    const f = [0, 3, 6, 9].map((h) => fmtUtc(new Date(base.getTime() + h * 3600000)));
    return r.fulfill({
      json: {
        baserun: fmtUtc(base),
        frames: f,
        nowIndex: 2,
        fallback: false,
        source: "modelrun",
        ageH: 6,
        expired: false,
      },
    });
  });
  await page.route("**/api/perairan", (r) =>
    r.fulfill({
      json: {
        code: "P.R.02",
        name: "Perairan Kep. Batam",
        issued: "",
        current: null,
        upcoming: false,
        warns: [],
        slots: [],
      },
    }),
  );
  const cors = { "Access-Control-Allow-Origin": "*" };
  await page.route("**/maritim.bmkg.go.id/**", (r) =>
    opsi.bmkgMati
      ? r.fulfill({ status: 404, headers: cors, body: "" })
      : r.fulfill({ contentType: "image/png", headers: cors, body: png }),
  );
  // Copernicus Marine: legenda skala abu-abu (merah = indeks) dan ubin PNG.
  await page.route("**/wmts.marine.copernicus.eu/**", (r) =>
    r.request().url().includes("GetLegend")
      ? r.fulfill({
          headers: cors,
          json: { continuous: { cmap: { colorMap: Array.from({ length: 256 }, (_, i) => [i, i, i]) } } },
        })
      : r.fulfill({ contentType: "image/png", headers: cors, body: png }),
  );
}

const petaSiap = (page: Page) => expect(page.locator(".maplibregl-canvas")).toBeVisible({ timeout: 45_000 });

// Rombak: satu halaman per mode. /langit-laut tinggal pengalihan.
/** Di ponsel panel mulai tertutup. */
async function bukaPanel(page: Page) {
  const buka = page.getByRole("button", { name: "Buka panel" });
  if (await buka.isVisible().catch(() => false)) await buka.click();
}

const HALAMAN_MODE = { hujan: "/cuaca/hujan", ombak: "/cuaca/gelombang", cctv: "/cctv" } as const;

test.describe("Cuaca dan CCTV", () => {
  test("tiga halaman mode terbuka dan submenu Cuaca menautkan semuanya", async ({ page }) => {
    await tiruSumber(page);
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    const sub = page.locator('nav.bch-submenu[aria-label="Cuaca"] a');
    expect((await sub.allTextContents()).map((t) => t.trim())).toEqual([
      "Sekarang",
      "Radar Hujan",
      "Tinggi Gelombang",
      "Peringatan Dini",
      "Kualitas Udara",
      "Gempa Terkini",
    ]);
    await page.goto(HALAMAN_MODE.ombak);
    await petaSiap(page);
    await expect(page.locator(".cu-halaman")).toHaveAttribute("data-mode", "ombak");
    await page.goto(HALAMAN_MODE.cctv);
    await petaSiap(page);
    await expect(page.locator(".cu-halaman")).toHaveAttribute("data-mode", "cctv");
  });

  test("alamat lama /langit-laut dialihkan, view dan cam dipertahankan", async ({ page }) => {
    await tiruSumber(page);
    await page.goto("/langit-laut?mode=ombak&view=natuna");
    await expect(page).toHaveURL(/\/cuaca\/gelombang\?view=natuna$/);
    await page.goto("/langit-laut?mode=cctv");
    await expect(page).toHaveURL(/\/cctv$/);
    await page.goto("/cuaca/hujan");
    await expect(page).toHaveURL(/\/cuaca(\/hujan)?$/);
  });

  test("deep link ?view= membuka wilayah yang diminta", async ({ page }) => {
    await tiruSumber(page);
    await page.goto("/cuaca/gelombang?view=natuna");
    await petaSiap(page);
    await bukaPanel(page);
    await expect(page.getByRole("button", { name: "Natuna", pressed: true })).toBeVisible();
  });

  test("radar memakai route sendiri, tile ombak skema TMS langsung ke BMKG", async ({ page }) => {
    await tiruSumber(page);
    const diminta: string[] = [];
    page.on("request", (r) => diminta.push(r.url()));
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    await expect.poll(() => diminta.some((u) => u.includes("/api/radar-citra/"))).toBe(true);
    expect(diminta.some((u) => u.includes("weather.gov.sg"))).toBe(false);
    await page.goto(HALAMAN_MODE.ombak);
    await petaSiap(page);
    await expect
      .poll(() => diminta.some((u) => u.includes("maritim.bmkg.go.id/api21/mpl_req/w3g_hires/swh")))
      .toBe(true);
  });

  test("ubin BMKG gagal: peta gelombang beralih ke Copernicus dan berkata jujur", async ({ page }) => {
    await tiruSumber(page, { bmkgMati: true });
    const diminta: string[] = [];
    page.on("request", (r) => diminta.push(r.url()));
    await page.goto(HALAMAN_MODE.ombak);
    await petaSiap(page);
    await bukaPanel(page);
    await expect(page.locator(".cu-masalah")).toContainText("BMKG sedang tidak tersedia", { timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Copernicus", pressed: true })).toBeVisible();
    await expect.poll(() => diminta.some((u) => u.includes("wmts.marine.copernicus.eu") && u.includes("GetTile"))).toBe(true);
  });

  test("pilihan Data Peta: Copernicus dipilih sendiri dan diingat", async ({ page }) => {
    await tiruSumber(page);
    const diminta: string[] = [];
    page.on("request", (r) => diminta.push(r.url()));
    await page.goto(HALAMAN_MODE.ombak);
    await petaSiap(page);
    await bukaPanel(page);
    await expect(page.getByRole("button", { name: "BMKG", pressed: true })).toBeVisible();
    await page.getByRole("button", { name: "Copernicus" }).click();
    await expect(page.getByRole("button", { name: "Copernicus", pressed: true })).toBeVisible();
    await expect(page.locator(".cu-masalah")).toHaveCount(0);
    await expect.poll(() => diminta.some((u) => u.includes("wmts.marine.copernicus.eu") && u.includes("GetTile"))).toBe(true);
    await page.reload();
    await petaSiap(page);
    await bukaPanel(page);
    await expect(page.getByRole("button", { name: "Copernicus", pressed: true })).toBeVisible();
  });

  test("citra yang gagal sesaat dicoba lagi sendiri tanpa memuat ulang halaman", async ({ page }) => {
    // Sesaat sesudah penayangan 31 Des 2026 sebagian citra dijawab 502 dan baru dicoba lagi dua menit kemudian.
    await tiruSumber(page);
    const diminta = new Map<string, number>();
    const berhasil = new Set<string>();
    await page.route("**/api/radar-citra/**", (r) => {
      const u = new URL(r.request().url()).pathname;
      const ke = (diminta.get(u) ?? 0) + 1;
      diminta.set(u, ke);
      // Peta dan pramuat meminta citra yang sama hampir bersamaan, jadi kegagalannya dihitung menurut waktu.
      if (Date.now() - mulai < 3000) return r.fulfill({ status: 502, body: "" });
      berhasil.add(u);
      return r.fulfill({ contentType: "image/png", body: png });
    });
    const mulai = Date.now();
    await page.goto("/cuaca/hujan");
    await expect.poll(() => diminta.size, { timeout: 15000 }).toBeGreaterThan(0);
    await expect.poll(() => berhasil.size > 0 && berhasil.size === diminta.size, { timeout: 25000 }).toBe(true);
  });

  test("citra 404 tidak pernah tampil sebagai tidak hujan", async ({ page }) => {
    await tiruSumber(page, { citraGagal: true });
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    await expect(page.locator(".answer")).toBeVisible();
    await expect(page.locator(".answer")).not.toContainText(/Tidak Ada Hujan/i);
  });

  test("peringatan yang belum diketahui tidak terbaca aman", async ({ page }) => {
    await tiruSumber(page);
    await page.goto(HALAMAN_MODE.ombak);
    await petaSiap(page);
    await expect(page.locator(".cu-panel")).not.toContainText("Tidak Ada Peringatan");
  });

  test("CCTV: 28 kamera di peta tanpa klaster, nol permintaan video sebelum dipilih", async ({ page }) => {
    await tiruSumber(page);
    const video: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("matanya.batam.go.id")) video.push(r.url());
    });
    await page.goto(HALAMAN_MODE.cctv);
    await petaSiap(page);
    const tombol = page.locator(".cam-marker .cam-hit");
    await expect(tombol.first()).toBeAttached();
    await expect(page.getByText("Sumber: Matanya Batam", { exact: true })).toBeVisible();
    // Titik tidak pernah digabung: tidak ada penanda berangka, dan tiap kamera satu titik.
    await expect(page.locator(".cam-cluster")).toHaveCount(0);
    await expect(tombol).toHaveCount(28);
    expect(video).toEqual([]);
  });

  test("CCTV: kamera mati menurut server ditandai sebelum diketuk, tanpa menyentuh server kamera", async ({ page }) => {
    await tiruSumber(page, {
      statusKamera: {
        pura1: { verdict: "mati", lastSeen: null, mbPerMenit: null },
        danganom1: { verdict: "ok", lastSeen: Date.now(), mbPerMenit: 55.8 },
      },
    });
    const video: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("matanya.batam.go.id")) video.push(r.url());
    });
    await page.goto(HALAMAN_MODE.cctv);
    await petaSiap(page);
    await expect(page.getByRole("button", { name: "Kamera Depan Pura Sei Ladi, tidak aktif" })).toBeAttached();
    await expect(page.getByRole("button", { name: "Kamera Taman Dang Anom", exact: true })).toBeAttached();
    await expect(page.locator(".cu-masalah")).toContainText("Ada 1 kamera tidak aktif.");
    const baris = page.locator(".cam-row", { hasText: "Taman Dang Anom" }).first();
    await expect(baris).toContainText("Sekitar 56 MB per menit");
    await expect(page.locator(".cam-row", { hasText: "Depan Pura Sei Ladi" })).toContainText("Kamera tidak aktif");
    expect(video).toEqual([]);
  });

  test("CCTV: pin punya nama aksesibel dan bisa dibuka dengan keyboard", async ({ page }) => {
    await tiruSumber(page);
    await page.route("**/matanya.batam.go.id/**", (r) => r.fulfill({ status: 404, body: "" }));
    await page.goto(HALAMAN_MODE.cctv);
    await petaSiap(page);
    const pin = page.getByRole("button", { name: /^Kamera / }).first();
    await pin.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".cctv-backdrop")).toBeVisible();
    // Kepala situs menetap di atas: pemutar menutupinya, dan tombol tutup tetap bisa ditekan di layar pendek.
    await page.setViewportSize({ width: page.viewportSize()?.width ?? 1280, height: 560 });
    const tutup = page.locator(".cctv-modal").getByRole("button", { name: /^Tutup/ });
    expect((await tutup.boundingBox())?.y ?? -1).toBeGreaterThanOrEqual(0);
    await tutup.click();
    await expect(page.locator(".cctv-backdrop")).toHaveCount(0);
  });

  test("kecamatan yang hujan ditandai label bertulisan dan jawaban menyebut namanya", async ({ page }) => {
    await tiruSumber(page, { echo: ECHO_HUJAN });
    const galat: string[] = [];
    page.on("pageerror", (e) => galat.push(e.message));
    await page.goto(`${HALAMAN_MODE.hujan}?view=batam`);
    await petaSiap(page);
    await expect(page.locator(".answer")).toContainText("Hujan");
    await expect(page.locator(".kec-pill", { hasText: "Nongsa" })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".kec-pill", { hasText: "Sekupang" })).toBeVisible();
    await expect(page.locator(".kec-pill[data-level=lebat]").first()).toBeVisible();
    await expect(page.locator(".answer")).toContainText("Hujan lebat di Kecamatan Nongsa dan sebagian Kecamatan Sekupang.");
    // Kelas di label baru muat mulai zoom 10; daftar di panel selalu menulisnya.
    await bukaPanel(page);
    await expect(page.locator(".cu-kec button", { hasText: "Nongsa" })).toContainText("Hujan lebat");
    await expect(page.locator(".cu-kec button", { hasText: "Sekupang" })).toContainText("Ringan di sebagian");
    expect(galat).toEqual([]);
  });

  test("kamera gagal tandai abu di sesi ini", async ({ page }) => {
    await tiruSumber(page);
    await page.route("**/matanya.batam.go.id/**", (r) => r.fulfill({ status: 404, body: "" }));
    await page.goto(HALAMAN_MODE.cctv);
    await petaSiap(page);
    const pin = page.getByRole("button", { name: /^Kamera / }).first();
    await pin.evaluate((el) => (el as HTMLElement).click());
    await expect(page.locator(".cctv-backdrop")).toBeVisible();
    await expect(page.locator(".cctv-backdrop")).toContainText(/Gagal|Mati|Belum Bisa|Tidak/i, { timeout: 20_000 });
  });

  test("Bagikan menyalin tautan yang mencerminkan tampilan", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await tiruSumber(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    });
    await page.goto("/cuaca/gelombang?view=kepri");
    await petaSiap(page);
    await bukaPanel(page);
    await page.getByRole("button", { name: "Bagikan" }).first().click();
    await expect(page.locator(".toast")).toBeVisible();
    const teks = await page.evaluate(() => navigator.clipboard.readText());
    expect(teks).toContain("/cuaca/gelombang?view=kepri");
  });

  test("HP landscape: panel tidak melebihi layar", async ({ page }) => {
    await page.setViewportSize({ width: 780, height: 360 });
    await tiruSumber(page);
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(lebar).toBeLessThanOrEqual(780);
    await expect(page.locator(".cu-panel")).toBeVisible();
  });

  test("laptop: hanya halamannya yang bergulir, peta tetap terlihat", async ({ page }) => {
    const TINGGI = 600;
    await page.setViewportSize({ width: 1366, height: TINGGI });
    await tiruSumber(page);
    for (const mode of ["hujan", "ombak", "cctv"] as const) {
      await page.goto(HALAMAN_MODE[mode]);
      await petaSiap(page);
      const ukur = () =>
        page.evaluate(() => {
          const kotak = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const panel = document.querySelector(".cu-panel")!;
          return {
            sisaPanel: panel.scrollHeight - panel.clientHeight,
            gulirPanel: getComputedStyle(panel).overflowY,
            peta: [Math.round(kotak(".cu-peta").top), Math.round(kotak(".cu-peta").bottom)],
            panel: Math.round(kotak(".cu-panel").top),
            bawahPanel: Math.round(kotak(".cu-panel").bottom),
          };
        });
      // Daftar kecamatan dan kamera datang sesudah petanya; ukur sesudah isinya lengkap.
      if (mode !== "ombak") await expect.poll(async () => (await ukur()).bawahPanel, { message: mode }).toBeGreaterThan(TINGGI + 150);
      const awal = await ukur();
      expect([awal.gulirPanel, awal.sisaPanel], mode).toEqual(["visible", 0]);
      expect(awal.peta[1], mode).toBe(TINGGI);
      // Isi Tinggi Gelombang lebih pendek daripada petanya, jadi tidak ada yang perlu digulir di sampingnya.
      if (mode === "ombak") continue;
      await page.evaluate(() => window.scrollTo(0, 150));
      await expect.poll(async () => (await ukur()).panel, { message: mode }).toBe(awal.panel - 150);
      expect((await ukur()).peta, mode).toEqual(awal.peta);
    }
  });

  test("Radar Hujan menyebut sumber radarnya, tanpa Tempat Berteduh dan catatan akurasi", async ({ page }) => {
    await tiruSumber(page);
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    await expect(page.getByText("Sumber: Meteorological Service Singapore", { exact: true })).toBeVisible();
    await expect(page.locator(".cu-panel")).not.toContainText(/Berteduh|kurang akurat|bukan hujan/);
  });

  test("tidak ada sisa Leaflet atau CARTO", async ({ page }) => {
    await tiruSumber(page);
    const luar: string[] = [];
    page.on("request", (r) => {
      if (/cartocdn|circlegeo|leaflet/.test(r.url())) luar.push(r.url());
    });
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    expect(await page.locator("[class*=leaflet]").count()).toBe(0);
    expect(luar).toEqual([]);
    await expect(page.locator(".maplibregl-ctrl-attrib")).toContainText("OpenStreetMap");
  });

  test("tema ikut tombol situs", async ({ page }) => {
    await tiruSumber(page);
    await page.addInitScript(() => localStorage.setItem("bch-theme", "light"));
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    await page.getByRole("button", { name: "Ganti ke tampilan gelap" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("halaman lain tidak terganggu CSS cuaca setelah navigasi klien", async ({ page }) => {
    await tiruSumber(page);
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    await page.locator("footer").getByRole("link", { name: "Tentang" }).click();
    await expect(page).toHaveURL(/\/tentang$/);
    const ukuran = await page
      .getByRole("heading", { level: 1 })
      .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(ukuran).toBeGreaterThanOrEqual(28);
    const overflow = await page.evaluate(() => getComputedStyle(document.body).overflow);
    expect(overflow).not.toBe("hidden");
  });

  test("footer wajib bisa dicapai", async ({ page }) => {
    await tiruSumber(page);
    await page.goto(HALAMAN_MODE.hujan);
    await petaSiap(page);
    const footer = page.locator("footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    await expect(footer.getByRole("link", { name: "Kolofon" })).toBeVisible();
  });

  for (const tema of ["light", "dark"] as const) {
    for (const mode of ["hujan", "ombak", "cctv"] as const) {
      test(`axe ${mode} tema ${tema}`, async ({ page }) => {
        await tiruSumber(page);
        await page.addInitScript((t) => localStorage.setItem("bch-theme", t), tema);
        await page.goto(HALAMAN_MODE[mode]);
        await petaSiap(page);
        await page.waitForTimeout(800);
        const { violations } = await new AxeBuilder({ page }).exclude(".maplibregl-canvas").analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  }
});

test.describe("route radar", () => {
  test("menolak timestamp yang tidak sah", async ({ request }) => {
    expect((await request.get("/api/radar-citra/abc")).status()).toBe(400);
    expect((await request.get("/api/radar-citra/..%2F..%2Fetc")).status()).toBeGreaterThanOrEqual(400);
  });
});

test.describe("Hari ini di beranda", () => {
  test("tampil dan peringatan yang belum diketahui jujur", async ({ page }) => {
    await tiruSumber(page);
    await page.goto("/");
    const hari = page.locator(".br-pertama");
    await expect(hari).toContainText(/Hari ini di Batam/i);
    await expect(hari.locator('[data-baris="hujan"]')).toBeVisible();
    await expect(hari.locator('[data-baris="gelombang"]')).toBeVisible();
    await expect(hari).not.toContainText(/Tidak ada peringatan|aman/i);
  });

  test("kecamatan yang hujan disebut di kalimatnya, merah muda hanya bila setengahnya atau lebih kena", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "di ponsel tanpa peta");
    await tiruSumber(page, { echo: ECHO_HUJAN });
    await page.goto("/");
    const kalimat = page.locator('.br-pertama [data-baris="hujan"]');
    await expect(kalimat.getByRole("link")).toHaveText("Hujan lebat di Nongsa dan sebagian Sekupang");
    await expect(kalimat.getByRole("link")).toHaveAttribute("href", "/cuaca/hujan");
    // Keduanya disebut di peta, tetapi hanya Nongsa (60% kena) yang diwarnai.
    for (const nama of ["Nongsa", "Sekupang"]) await expect(page.locator(".br-kecamatan[data-hujan]", { hasText: nama })).toHaveCount(1);
    const bidang = page.locator(".br-pertama [data-kecamatan-hujan]");
    await expect(bidang).toHaveCount(1);
    await expect(bidang).toHaveAttribute("data-kecamatan-hujan", "Nongsa");
    await expect.poll(() => bidang.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  });

  test("Cuaca tertaut dari menu dan dari beranda", async ({ page }) => {
    await tiruSumber(page);
    await page.goto("/");
    await expect(page.locator('nav[aria-label="Info Kota"] a[href="/cuaca"]')).toHaveText("Cuaca");
    await expect(page.locator('.br-pertama a[href="/cuaca"]').first()).toBeVisible();
  });
});

test.describe("PWA", () => {
  test("manifest dan service worker tersedia", async ({ request }) => {
    const m = await (await request.get("/manifest.webmanifest")).json();
    expect(m.short_name).toBe("Barelang.co");
    expect((await request.get("/sw.js")).status()).toBe(200);
    expect((await request.get("/icon-192.png")).status()).toBe(200);
    expect((await request.get("/icon-512.png")).status()).toBe(200);
  });
});

// ---- Peringatan dini cuaca dan gempa. Semua ditiru: tes tidak boleh memanggil BMKG. ----
const jamLagi = (jam: number) => new Date(Date.now() + jam * 3600000).toISOString();

const PERINGATAN_BATAM = {
  id: "2.49.0.1.360.0.2026.11.05.03.21.001",
  kode: "CKR20261105001",
  kejadian: "Hujan Lebat dan Petir",
  judul: "Hujan Lebat disertai Petir di Kep. Riau",
  deskripsi:
    "Hujan lebat disertai petir akan terjadi di sebagian wilayah Kep. Riau, khususnya di BATU AJI, SAGULUNG.\n Kondisi ini berpotensi menimbulkan dampak berupa jarak pandang berkurang.",
  terbit: jamLagi(-1),
  mulai: jamLagi(-1),
  sampai: jamLagi(1),
  keparahan: "Moderate",
  urgensi: "Immediate",
  kepastian: "Observed",
  wilayah: "Kep. Riau",
  batam: ["Batu Aji", "Sagulung"],
  web: "https://nowcasting.bmkg.go.id/infografis/CKR/2026/11/05/infografis.jpg",
  poligon: [
    [
      [103.97, 1.04],
      [104.0, 1.04],
      [104.0, 1.07],
      [103.97, 1.04],
    ],
  ],
};
const PERINGATAN_LUAR = {
  ...PERINGATAN_BATAM,
  id: "2.49.0.1.360.0.2026.11.05.03.21.002",
  kode: "CKR20261105002",
  deskripsi: "Hujan lebat disertai petir akan terjadi di sebagian wilayah Kep. Riau, khususnya di KARIMUN, MORO.",
  batam: [],
};
const GEMPA_DEKAT = {
  waktu: jamLagi(-2),
  tanggal: "05 Nov 2026",
  jam: "09:00:00 WIB",
  lat: 0.5,
  lon: 101,
  magnitudo: 5.3,
  kedalamanKm: 10,
  wilayah: "Pusat gempa berada di darat 40 km utara Pekanbaru",
  potensi: "Tidak berpotensi tsunami",
  dirasakan: "III Pekanbaru",
  shakemap: "20261105090000.mmi.jpg",
  daftar: ["terbaru"],
  jarakKm: 280,
  arah: "barat",
};
const GEMPA_JAUH = {
  ...GEMPA_DEKAT,
  waktu: jamLagi(-30),
  lat: -1.14,
  lon: 120.15,
  magnitudo: 3.4,
  wilayah: "Pusat gempa berada di darat 40 km timur laut Sigi",
  dirasakan: "III Sigi, II Palu",
  potensi: "",
  shakemap: "",
  daftar: ["dirasakan"],
  jarakKm: 1796,
  arah: "timur",
};

async function tiruPeringatan(page: Page, peringatan: unknown[], status = "ok") {
  await page.route("**/api/peringatan-cuaca**", (r) =>
    r.fulfill({ json: { status, diambil: jamLagi(0), peringatan } }),
  );
}
async function tiruGempa(page: Page, gempa: unknown[], status = "ok") {
  await page.route("**/api/gempa", (r) => r.fulfill({ json: { status, diambil: jamLagi(0), gempa } }));
}

test.describe("peringatan cuaca di kotak Hari Ini", () => {
  test("yang mengenai Batam disebut kecamatannya", async ({ page }) => {
    await tiruSumber(page);
    await tiruPeringatan(page, [PERINGATAN_BATAM]);
    await page.goto("/");
    const baris = page.locator('.br-pertama [data-baris="cuaca"]');
    await expect(baris.locator(".prg-bahaya")).toHaveText("Hujan Lebat dan Petir");
    await expect(baris.locator(".prg-tempat")).toHaveText("Batu Aji dan Sagulung");
    await expect(baris.locator(".prg-jam")).toContainText(/^Sampai .*WIB$/);
    await expect(baris.locator("a")).toHaveAttribute("href", "/cuaca/peringatan");
  });

  test("tidak ada atau hanya di luar Batam: barisnya tidak tampil", async ({ page }) => {
    await tiruSumber(page);
    await tiruPeringatan(page, [PERINGATAN_LUAR]);
    await page.goto("/");
    await expect(page.locator(".br-pertama")).toContainText(/Hari ini di Batam/i);
    await expect(page.locator('.br-pertama [data-baris="feri"]')).toBeVisible();
    await expect(page.locator('.br-pertama [data-baris="cuaca"]')).toHaveCount(0);
  });

  test("sudah lewat menurut jam pengguna: barisnya tidak tampil", async ({ page }) => {
    await tiruSumber(page);
    await tiruPeringatan(page, [{ ...PERINGATAN_BATAM, sampai: jamLagi(-0.1) }]);
    await page.goto("/");
    await expect(page.locator('.br-pertama [data-baris="feri"]')).toBeVisible();
    await expect(page.locator('.br-pertama [data-baris="cuaca"]')).toHaveCount(0);
  });

  test("sumber gagal ditulis gagal, tidak diam-diam kosong", async ({ page }) => {
    await tiruSumber(page);
    await page.route("**/api/peringatan-cuaca**", (r) =>
      r.fulfill({ status: 503, json: { status: "gagal", diambil: "", peringatan: [] } }),
    );
    await page.goto("/");
    const baris = page.locator('.br-pertama [data-baris="cuaca"]');
    await expect(baris).toContainText("belum dapat dimuat");
    await expect(baris).not.toContainText("aman");
  });
});

test.describe("jalan masuk ke halaman BMKG", () => {
  test("menu Cuaca selalu menaut ke peringatan dan gempa", async ({ page }) => {
    await tiruSumber(page);
    await page.goto("/cuaca/hujan");
    const sub = page.locator('nav.bch-submenu[aria-label="Cuaca"]');
    await expect(sub.getByRole("link", { name: "Peringatan Dini" })).toHaveAttribute("href", "/cuaca/peringatan");
    await expect(sub.getByRole("link", { name: "Gempa Terkini" })).toHaveAttribute("href", "/cuaca/gempa");
  });
});

test.describe("gempa di kotak Hari Ini", () => {
  test("gempa dekat disebut dengan jaraknya", async ({ page }) => {
    await tiruSumber(page);
    await tiruGempa(page, [GEMPA_DEKAT, GEMPA_JAUH]);
    await page.goto("/");
    const baris = page.locator('.br-pertama [data-baris="gempa"]');
    await expect(baris).toContainText("M 5,3, ±280 km barat Batam");
    await expect(baris).toContainText("Dirasakan: III Pekanbaru");
    await expect(baris.locator("a")).toHaveAttribute("href", "/cuaca/gempa");
  });

  test("tidak relevan: barisnya tidak tampil", async ({ page }) => {
    await tiruSumber(page);
    await tiruGempa(page, [GEMPA_JAUH]);
    await page.goto("/");
    await expect(page.locator('.br-pertama [data-baris="feri"]')).toBeVisible();
    await expect(page.locator('.br-pertama [data-baris="gempa"]')).toHaveCount(0);
  });
});

test.describe("halaman peringatan cuaca", () => {
  test("Batam di atas, teks BMKG disalin, atribusi ada", async ({ page }) => {
    await tiruPeringatan(page, [PERINGATAN_BATAM, PERINGATAN_LUAR]);
    await page.goto("/cuaca/peringatan");
    await expect(page.getByRole("heading", { level: 1, name: "Peringatan Dini Cuaca" })).toBeVisible();
    const batam = page.locator('section[aria-labelledby="peringatan-batam"]');
    await expect(batam.locator("[data-peringatan]")).toHaveCount(1);
    await expect(batam).toContainText("Kecamatan di Batam: Batu Aji dan Sagulung");
    await expect(batam).toContainText("khususnya di BATU AJI, SAGULUNG");
    // Tanpa tautan ke situs pemerintah (PEDOMAN 2.9).
    await expect(page.locator('main a[href*=".go.id"]')).toHaveCount(0);
    const lain = page.locator('section[aria-labelledby="peringatan-kepri"]');
    await expect(lain.locator("[data-peringatan]")).toHaveCount(1);
    await expect(page.locator("[data-peringatan]").first().locator(".bch-status")).toContainText("Berlaku");
  });

  test("kosong tidak ditulis aman", async ({ page }) => {
    await tiruPeringatan(page, []);
    await page.goto("/cuaca/peringatan");
    const isi = page.locator("[data-daftar-peringatan]");
    await expect(isi).toContainText("Tidak ada peringatan yang menyebut kecamatan di Batam");
    await expect(isi).toContainText("Tidak ada peringatan tidak berarti cuaca pasti baik");
  });

  test("gagal memberi jalan ke BMKG", async ({ page }) => {
    await page.route("**/api/peringatan-cuaca**", (r) =>
      r.fulfill({ status: 503, json: { status: "gagal", diambil: "", peringatan: [] } }),
    );
    await page.goto("/cuaca/peringatan");
    const catatan = page.locator('[data-status="gagal"]');
    await expect(catatan).toContainText("Peringatan cuaca belum dapat dimuat");
    await expect(catatan).not.toContainText(/aman/i);
    await expect(catatan.getByRole("button", { name: "Muat Ulang" })).toBeVisible();
    await expect(catatan.locator("a")).toHaveCount(0);
  });

  test("sebagian gagal diberi tahu", async ({ page }) => {
    await tiruPeringatan(page, [PERINGATAN_LUAR], "sebagian");
    await page.goto("/cuaca/peringatan");
    await expect(page.locator('[data-status="sebagian"]')).toContainText("belum lengkap");
  });

  test("lolos axe", async ({ page }) => {
    await tiruPeringatan(page, [PERINGATAN_BATAM, PERINGATAN_LUAR]);
    await page.goto("/cuaca/peringatan");
    await expect(page.locator("[data-peringatan]").first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe("halaman gempa", () => {
  test("gempa terbaru dan daftar, jarak dihitung dari Batam", async ({ page }) => {
    await tiruGempa(page, [GEMPA_DEKAT, GEMPA_JAUH]);
    await page.goto("/cuaca/gempa");
    await expect(page.getByRole("heading", { level: 1, name: "Gempa Terkini" })).toBeVisible();
    const terbaru = page.locator("[data-gempa-terbaru]");
    await expect(terbaru).toContainText("M 5,3");
    await expect(terbaru).toContainText("±280 km barat Batam");
    await expect(terbaru).toContainText("Tidak berpotensi tsunami");
    await expect(terbaru.locator('a[href*=".go.id"]')).toHaveCount(0);
    await expect(page.locator("[data-gempa]")).toHaveCount(1);
    await expect(page.locator("[data-gempa]")).toContainText("±1.800 km timur Batam");
    await expect(page.locator("[data-tsunami]")).toHaveCount(0);
  });

  test("potensi tsunami dari BMKG ditampilkan dengan ikon dan kata", async ({ page }) => {
    await tiruGempa(page, [{ ...GEMPA_JAUH, waktu: jamLagi(-1), potensi: "Berpotensi tsunami" }]);
    await page.goto("/cuaca/gempa");
    const catatan = page.locator("[data-tsunami]");
    await expect(catatan).toContainText("BMKG menyatakan gempa ini berpotensi tsunami");
    await expect(catatan).toContainText("tidak menilai apakah Batam terdampak");
    await expect(catatan.locator("svg")).toHaveCount(1);
  });

  test("gagal memberi jalan ke BMKG", async ({ page }) => {
    await page.route("**/api/gempa", (r) =>
      r.fulfill({ status: 503, json: { status: "gagal", diambil: "", gempa: [] } }),
    );
    await page.goto("/cuaca/gempa");
    const catatan = page.locator('[data-status="gagal"]');
    await expect(catatan).toContainText("Data gempa belum dapat dimuat");
    await expect(catatan.getByRole("button", { name: "Muat Ulang" })).toBeVisible();
    await expect(catatan.locator("a")).toHaveCount(0);
  });

  test("lolos axe", async ({ page }) => {
    await tiruGempa(page, [GEMPA_DEKAT, GEMPA_JAUH]);
    await page.goto("/cuaca/gempa");
    await expect(page.locator("[data-gempa-terbaru]")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe("peringatan cuaca di radar", () => {
  test("label di panel mengikuti wilayah Batam", async ({ page }) => {
    await tiruSumber(page);
    await tiruPeringatan(page, [PERINGATAN_BATAM]);
    await page.goto("/cuaca/hujan");
    await petaSiap(page);
    await bukaPanel(page);
    const chip = page.locator("[data-peringatan-cuaca]");
    // Pemilik 31 Des 2026: judulnya tidak boleh menyatu dengan kalimat isinya; bahaya, tempat, dan jam terpisah.
    const [judul, bahaya, tempat] = [".prg-atas", ".prg-bahaya", ".prg-tempat"].map((k) => chip.locator(k));
    await expect(judul).toContainText(/Peringatan Dini\s*Sampai .*WIB/);
    await expect(bahaya).toHaveText("Hujan Lebat dan Petir");
    await expect(tempat).toHaveText("Batu Aji dan Sagulung");
    const [a, b, c] = await Promise.all([judul, bahaya, tempat].map((x) => x.boundingBox()));
    expect(b!.y).toBeGreaterThanOrEqual(a!.y + a!.height);
    expect(c!.y).toBeGreaterThanOrEqual(b!.y + b!.height);
    await expect(chip.getByRole("link")).toHaveAttribute("href", "/cuaca/peringatan");
  });

  test("wilayah peringatan tidak digambar di peta; legenda menjelaskan wilayah merah muda", async ({ page }) => {
    // Pemilik 16 Nov 2026: garis wilayah peringatan membingungkan, "ikutin aja hujandibatam, kecamatan yang hujan
    // areanya jadi merah". Peringatan tetap ditulis di panel; di peta hanya kecamatan hujan yang menjadi merah.
    await tiruSumber(page, { echo: ECHO_HUJAN });
    await tiruPeringatan(page, [PERINGATAN_BATAM]);
    // Dikunci supaya tes tidak bergantung pada preferensi tema profil peramban.
    await page.addInitScript(() => localStorage.setItem("bch-theme", "light"));
    await page.goto("/cuaca/hujan");
    await petaSiap(page);
    await expect(page.locator("[data-kunci-peringatan]")).toHaveCount(0);
    await bukaPanel(page);
    await expect(page.locator(".cu-warning-key")).toHaveText("Wilayah merah muda: hujan di setengah kecamatan atau lebih", {
      useInnerText: true,
    });
    await expect(page.locator("[data-peringatan-cuaca]")).toContainText("Hujan Lebat dan Petir");
  });

  test("tema halaman peta ikut tema situs, juga pada malam hari", async ({ page }) => {
    // Sampai 29 Des 2026 halaman ini gelap sendiri setelah pukul 18.00 WIB.
    await tiruSumber(page);
    await page.clock.setFixedTime(new Date("2026-12-29T14:00:00Z"));
    for (const tema of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: tema });
      for (const h of ["/cuaca/hujan", "/cuaca/gelombang", "/cctv"]) {
        await page.goto(h);
        await expect(page.locator("html"), h).toHaveAttribute("data-theme", tema);
        await expect(page.locator("#isi"), h).toBeVisible();
        await expect(page.locator("html"), h).toHaveAttribute("data-theme", tema);
      }
    }
  });

  test("tema gelap: legenda menyebut merah tua, bukan merah muda", async ({ page }) => {
    // Pemilik 17 Nov 2026: "kalau di mode gelap masa pakai pink". Bidangnya merah tua, legendanya ikut.
    await tiruSumber(page, { echo: ECHO_HUJAN });
    await page.addInitScript(() => localStorage.setItem("bch-theme", "dark"));
    await page.goto("/cuaca/hujan");
    await petaSiap(page);
    await bukaPanel(page);
    const kunci = page.locator(".cu-warning-key");
    await expect(kunci).toHaveText("Wilayah merah tua: hujan di setengah kecamatan atau lebih", { useInnerText: true });
    await expect(kunci.locator(".cu-kunci-terang")).toBeHidden();
    // Kotak contohnya memakai merah tua yang sama dengan bidang di peta (WARNA_HUJAN.dark).
    await expect(kunci.locator("i")).toHaveCSS("background-color", "rgba(168, 28, 38, 0.5)");
  });

  test("peringatan di luar Batam tidak memberi label pada wilayah Batam", async ({ page }) => {
    await tiruSumber(page);
    await tiruPeringatan(page, [PERINGATAN_LUAR]);
    await page.goto("/cuaca/hujan");
    await expect(page.locator(".answer")).toBeVisible();
    await expect(page.locator("[data-peringatan-cuaca]")).toHaveCount(0);
  });
});

// Regresi overlay iPhone: tidak bergantung pada Element.requestFullscreen.
for (const width of [390, 1280]) {
  for (const theme of ["light", "dark"]) {
    for (const route of ["hujan", "gelombang"]) {
      test("layar penuh " + route + " " + width + " " + theme, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await tiruSumber(page);
        await page.goto("/cuaca/" + route);
        await page.evaluate((value) => document.documentElement.setAttribute("data-theme", value), theme);
        const open = page.getByRole("button", { name: "Layar Penuh", exact: true });
        await open.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveCSS("position", "fixed");
        await expect(dialog).toHaveCSS("height", "844px");
        await expect(page.locator("body")).toHaveCSS("position", "fixed");
        await expect(dialog.getByRole("slider").first()).toBeVisible();
        if (route === "hujan") {
          const opacity = dialog.getByRole("slider", { name: "Ketebalan Warna Radar" });
          await opacity.focus();
          await page.keyboard.press("Home");
          for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
          await expect(opacity).toHaveAttribute("aria-valuetext", "45%");
          expect(await page.evaluate(() => localStorage.getItem("bch-ll-opacity"))).toBe("0.45");
        }
        const { violations } = await new AxeBuilder({ page }).exclude(".maplibregl-canvas").analyze();
        expect(violations).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await expect(open).toBeFocused();
        await open.click();
        await page.getByRole("button", { name: "Tutup", exact: true }).click();
        await expect(open).toBeFocused();
      });
    }
  }
}
