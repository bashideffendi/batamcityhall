import { expect, type Page } from "@playwright/test";
import tulisanRepo from "../../data/jurnal/tulisan.json" with { type: "json" };
import { repoTayang } from "../../lib/jadwal-repo";
import { LIPUTAN } from "../../lib/rubrik";
import { BUTUH_SANDI, masukLewatForm, SANDI, test } from "./bantu";

// Tes untuk rombak situs, November 2026: menu, pencarian, Food Court, Jurnal, Kartu Pos,
// dan peta tanpa klaster. Alur admin Jurnal ada di jurnal-admin.spec.ts.
// Semua /api/* ditiru supaya tidak memanggil MSS, BMKG, atau feed berita.


test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => {
    const url = r.request().url();
    // Alur admin memakai API sendiri; selebihnya ditiru.
    if (/\/api\/(admin|konten|tukang|unggah|newsletter)/.test(url)) return r.fallback();
    if (url.includes("/api/frames")) return r.fulfill({ json: { frames: [], stale: true, echo: null } });
    if (url.includes("/api/ofs-frame"))
      return r.fulfill({ json: { baserun: "", frames: [], nowIndex: 0, fallback: true, source: "blind", ageH: 0, expired: false } });
    if (url.includes("/api/perairan")) return r.fulfill({ json: { warns: [] } });
    if (url.includes("/api/gempa")) return r.fulfill({ json: { status: "ok", diambil: "", gempa: [] } });
    if (url.includes("/api/peringatan-cuaca")) return r.fulfill({ json: { status: "ok", diambil: "", peringatan: [] } });
    if (url.includes("/api/radar-citra")) return r.fulfill({ status: 404, body: "" });
    if (url.includes("/api/berita")) return r.fulfill({ json: { item: [], sumber: [] } });
    return r.fulfill({ status: 503, json: {} });
  });
});

const INFO = ["Cuaca", "CCTV", "Transportasi", "Tempat Makan", "Things to Do", "Komunitas", "Layanan Warga", "Sejarah Batam", "Kampung Tua", "Nama Jalan", "Budaya Melayu"];
// Rubrik yang belum punya tulisan tidak tampil di menu (lib/rubrik.ts).
const TERISI = new Set(repoTayang(tulisanRepo as { rubrik: string; tanggal: string; waktu?: string }[], new Date()).map((t) => t.rubrik));
const RUBRIK = ["Berita", "Liputan", ...(TERISI.has("Opini") ? ["Opini"] : []), "Infografik", "Dataset"];
const LIPUTAN_TERISI = LIPUTAN.map((r) => r.nama).filter((n) => TERISI.has(n));
const teksBersih = (d: string[]) => d.map((t) => t.trim());

/** Poster di deretan infografik tampil utuh: bandingannya sama dengan berkasnya, dan yang sebaris sama tinggi. */
async function posterUtuh(page: Page) {
  const poster = page.locator(".ig-jajar img");
  const n = await poster.count();
  expect(n).toBeGreaterThan(3);
  const kotak = await poster.evaluateAll((el) =>
    (el as HTMLImageElement[]).map((e) => {
      const { top, width, height } = e.getBoundingClientRect();
      return { top: Math.round(top), height, beda: Math.abs(height / width / (Number(e.getAttribute("height")) / Number(e.getAttribute("width"))) - 1) };
    }),
  );
  for (const k of kotak) {
    expect(k.beda).toBeLessThan(0.01);
    for (const x of kotak) if (x.top === k.top) expect(Math.abs(x.height - k.height)).toBeLessThan(4);
  }
}

test.describe("menu", () => {
  test("info kota di baris paling atas, rubrik di bawahnya, tanpa burger dan tanpa Lainnya", async ({ page }, info_) => {
    for (const h of ["/", "/tentang"]) {
      await page.goto(h);
      const info = page.locator('nav[aria-label="Info Kota"]');
      expect((await info.boundingBox())?.y, h).toBe(0);
      expect(teksBersih(await info.locator(".bch-info-gulir a").allTextContents()), h).toEqual(INFO);
      // Di ponsel menunya di dasar layar dan diawali Beranda.
      const rubrik = page.locator('nav[aria-label="Rubrik"] .bch-menu-butir > a:visible');
      expect(teksBersih(await rubrik.allTextContents()), h).toEqual(info_.project.name === "hp" ? ["Beranda", ...RUBRIK] : RUBRIK);
      // Semua rubrik terlihat sekaligus, juga di ponsel, dan satu baris.
      for (const a of await rubrik.all()) await expect(a).toBeInViewport({ ratio: 1 });
      const kotak = await page.locator(".bch-info a, .bch-menu-butir > a:visible").evaluateAll((el) => el.map((e) => e.getBoundingClientRect().height));
      expect(Math.min(...kotak), h).toBeGreaterThanOrEqual(44);
      await expect(page.getByRole("button", { name: /Buka menu|Lainnya/ })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), h).toBeLessThanOrEqual(0);
    }
  });

  test("nomor darurat ada di Layanan Warga, tidak di baris paling atas dan tidak di kaki situs", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".bch-info").getByRole("link", { name: /darurat/i })).toHaveCount(0);
    await expect(page.locator("footer").getByText(/darurat/i)).toHaveCount(0);
    await expect(page.locator('footer a[href^="tel:"]')).toHaveCount(0);
    await page.goto("/info");
    const nomor = page.locator(".bch-darurat-besar a");
    expect(await nomor.evaluateAll((a) => a.map((x) => x.getAttribute("href")))).toEqual(["tel:112", "tel:110", "tel:113", "tel:115", "tel:119"]);
  });

  test("di ponsel menu rubrik menempel di dasar layar, lima kolom sama lebar, dan tidak menutupi kaki situs", async ({ page }) => {
    for (const w of [320, 360, 390, 430, 600]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto("/tentang");
      const ukur = (sel: string) =>
        page.locator(sel).evaluateAll((el) => {
          const k = el.map((e) => e.getBoundingClientRect());
          return { kiri: k[0].left, jarak: k.slice(1).map((r, i) => Math.round(r.left - k[i].right)), lebar: k.map((r) => r.width), dasar: k.map((r) => Math.round(r.bottom)) };
        });
      const [info, rubrik] = [await ukur(".bch-info-gulir a"), await ukur(".bch-menu-butir > a")];
      const merek = (await page.locator("header .bch-wordmark").boundingBox())!;
      expect(new Set(info.jarak).size, `${w}`).toBe(1);
      expect(info.kiri, `${w}`).toBe(merek.x);
      expect(rubrik.lebar.length, `${w}`).toBe(RUBRIK.length + 1);
      expect(Math.max(...rubrik.lebar) - Math.min(...rubrik.lebar), `${w}`).toBeLessThan(1);
      expect(rubrik.dasar, `${w}`).toEqual(rubrik.dasar.map(() => 800));
      // Nama menu utuh di kolomnya, juga di layar 320 px.
      expect(await page.locator(".bch-menu-butir > a").evaluateAll((el) => el.filter((e) => e.scrollWidth > e.clientWidth + 1).length), `${w}`).toBe(0);
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const hak = (await page.locator(".bch-footer").getByText("Barelang.co", { exact: false }).last().boundingBox())!;
    const menu = (await page.locator(".bch-menu").boundingBox())!;
    expect(hak.y + hak.height).toBeLessThanOrEqual(menu.y);
  });

  test("halaman tidak diam-diam mengunduh gambar halaman lain", async ({ page }) => {
    const gambar: string[] = [];
    page.on("request", (r) => r.resourceType() === "image" && gambar.push(new URL(r.url()).pathname));
    await page.goto("/kolofon");
    await page.waitForLoadState("networkidle");
    expect(gambar.filter((g) => g.startsWith("/grafis/"))).toEqual([]);
  });

  test("menu yang sedang dibuka ditandai, dan di ponsel digeser ke dalam layar", async ({ page }) => {
    for (const [h, sel, nama] of [
      ["/infografik", ".bch-menu-butir", "Infografik"],
      ["/liputan/olahraga", ".bch-menu-butir", "Liputan"],
      ["/cerita/sejarah", ".bch-info-gulir", "Sejarah Batam"],
      ["/cerita/budaya", ".bch-info-gulir", "Budaya Melayu"],
      ["/liputan/asal-usul", ".bch-menu-butir", "Liputan"],
      ["/dataset/tema/ekonomi", ".bch-menu-butir", "Dataset"],
    ]) {
      await page.goto(h);
      const aktif = page.locator(`${sel} > a[aria-current="page"]`);
      await expect(aktif, h).toHaveText(nama);
      await expect(aktif, h).toBeInViewport({ ratio: 0.9 });
    }
  });

  test("baris info kota dan menu rubrik tetap di layar saat halaman digulir", async ({ page }, info) => {
    for (const h of ["/", "/jurnal/nongsa-dan-mandat-1829"]) {
      await page.goto(h);
      await page.evaluate(() => window.scrollTo(0, 900));
      const hp = info.project.name === "hp";
      if (hp) {
        const layar = page.viewportSize()!.height;
        await expect.poll(() => page.locator(".bch-menu").evaluate((e) => Math.round(e.getBoundingClientRect().bottom)), h).toBe(layar);
      } else {
        await expect.poll(() => page.locator(".bch-kepala").evaluate((e) => Math.round(e.getBoundingClientRect().top)), h).toBe(44);
      }
      expect((await page.locator(".bch-info").boundingBox())?.y, h).toBe(0);
      await expect(page.locator(".bch-info").getByRole("link", { name: "Cuaca", exact: true })).toBeInViewport({ ratio: 1 });
      // --kepala-h dipakai bagian lain yang ikut menempel, jadi harus sama dengan tinggi sebenarnya.
      const [tinggi, token] = await page.evaluate((sel) => {
        const ukur = document.body.appendChild(document.createElement("div"));
        ukur.style.height = "var(--kepala-h)";
        return [document.querySelector(sel)!.getBoundingClientRect().bottom, ukur.getBoundingClientRect().height];
      }, hp ? ".bch-info" : ".bch-kepala");
      expect(Math.round(tinggi), h).toBe(Math.round(token));
    }
  });

  test("layar lebar: dropdown Liputan berisi rubrik yang punya tulisan, dan tulisan rubrik yang ditunjuk", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "di ponsel Liputan membuka halamannya");
    const kartu = { href: "/jurnal/tulisan-uji", judul: "Judul Uji Kuliner", gambar: "/grafis/kecil/cerita-nongsa.webp" };
    await page.route("**/api/menu", (r) => r.fulfill({ json: { kuliner: [kartu] } }));
    await page.goto("/");
    const tombol = page.getByRole("button", { name: "Isi Liputan" });
    await expect(tombol).toHaveAttribute("aria-expanded", "false");
    await tombol.click();
    const panel = page.locator(".bch-menu-panel");
    await expect(panel).toBeVisible();
    expect(LIPUTAN_TERISI.length).toBeGreaterThan(4);
    expect(teksBersih(await panel.locator(".rubrik a").allTextContents())).toEqual(LIPUTAN_TERISI);
    await expect(panel).toContainText("Belum ada tulisan.");
    await panel.getByRole("link", { name: "Kuliner" }).hover();
    await expect(panel.getByRole("link", { name: "Judul Uji Kuliner" })).toHaveAttribute("href", "/jurnal/tulisan-uji");
    // Esc menutup dan mengembalikan fokus; klik di luar juga menutup.
    await tombol.focus();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(tombol).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible();
    await page.mouse.click(20, 700);
    await expect(panel).toBeHidden();
    await tombol.click();
    await panel.getByRole("link", { name: "Teknologi" }).click();
    await expect(page).toHaveURL(/\/liputan\/teknologi$/);
    await expect(panel).toBeHidden();
  });

  test("ponsel: Liputan membuka halamannya, rubriknya jadi submenu", async ({ page }, info) => {
    test.skip(info.project.name !== "hp", "hanya layar sempit");
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Isi Liputan" })).toBeHidden();
    await page.locator(".bch-menu").getByRole("link", { name: "Liputan", exact: true }).click();
    await expect(page).toHaveURL(/\/liputan$/);
    await expect(page.locator(".bch-menu-panel:visible")).toHaveCount(0);
    await expect(page.locator('nav.bch-submenu[aria-label="Liputan"] a')).toHaveCount(LIPUTAN_TERISI.length + 1);
  });

  test("rubrik yang belum punya tulisan tetap terbuka, dengan keterangan dan tanpa indeks", async ({ page }) => {
    for (const h of ["/liputan/otomotif", "/opini"]) {
      await page.goto(h);
      await expect(page.locator(".jd-kosong"), h).toContainText("Belum ada tulisan di");
      await expect(page.locator('meta[name="robots"]'), h).toHaveAttribute("content", /noindex/);
    }
    expect((await page.request.get("/liputan/bukan-rubrik")).status()).toBe(404);
  });

  test("submenu berisi halaman di dalam menunya dan menandai yang dibuka", async ({ page }) => {
    await page.goto("/cuaca/gempa");
    const sub = page.locator('nav.bch-submenu[aria-label="Cuaca"]');
    expect(teksBersih(await sub.locator("a").allTextContents())).toEqual(["Sekarang", "Radar Hujan", "Tinggi Gelombang", "Peringatan Dini", "Kualitas Udara", "Gempa Terkini"]);
    await expect(sub.locator('[aria-current="page"]')).toHaveText("Gempa Terkini");
    await expect(sub.locator('[aria-current="page"]')).toBeInViewport();
    // Halaman tentang Batam berdiri sendiri, tanpa submenu. Kamus tidak masuk menu, tetapi pintunya ada di Budaya Melayu.
    for (const h of ["/cerita/nama-jalan", "/cerita/budaya"]) {
      await page.goto(h);
      await expect(page.locator("nav.bch-submenu"), h).toHaveCount(0);
    }
    await expect(page.locator('main a[href="/cerita/kamus"]')).toHaveCount(1);
  });

  test("di layar lebar submenu muat satu baris", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "di ponsel submenu digeser");
    for (const h of ["/cuaca/hujan", "/jalan/feri", "/info", "/liputan", "/makan"]) {
      await page.goto(h);
      expect(await page.locator(".bch-submenu-dalam").evaluate((e) => e.scrollWidth - e.clientWidth), h).toBeLessThanOrEqual(0);
    }
  });

  test("peta transportasi di ujung submenu, bukan di antara Trans Batam dan Feri", async ({ page }) => {
    await page.goto("/jalan/trans-batam");
    const sub = page.locator('nav.bch-submenu[aria-label="Transportasi"] a');
    expect(teksBersih(await sub.allTextContents())).toEqual(["Hari Ini", "Trans Batam", "Feri", "Pompong", "Panduan Menyeberang", "Peta Transportasi"]);
    await expect(sub.last()).toHaveAttribute("href", "/jalan/peta");
  });

  test("tidak ada istilah loket, nomor menu, atau bch-tab di beranda dan bagian utama", async ({ page }) => {
    for (const h of ["/", "/jalan", "/info", "/cerita", "/makan"]) {
      await page.goto(h);
      await expect(page.locator(".bch-tab")).toHaveCount(0);
      const teks = await page.locator("body").innerText();
      expect(teks, h).not.toMatch(/\bLoket 0\d\b|ISI LOKET|Loket ini memuat/i);
    }
  });

  test("layar lebar: nama situs, menu, satu ikon cari, dan tema dalam satu baris", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "di ponsel nama situs satu baris di atas menu");
    for (const [w, h] of [
      [1024, 768],
      [1366, 850],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/jurnal");
      const kepala = page.locator("header.bch-kepala");
      await expect(kepala.getByRole("link", { name: "Cari", exact: true })).toHaveCount(1);
      const kotak = await kepala.locator(".bch-wordmark, .bch-menu-butir:visible, .bch-nav-tools > *").evaluateAll((el) =>
        el.map((e) => {
          const k = e.getBoundingClientRect();
          return { tengah: k.top + k.height / 2, kiri: k.left, kanan: k.right };
        }),
      );
      const tengah = kotak.map((k) => k.tengah);
      expect(Math.max(...tengah) - Math.min(...tengah), `${w}`).toBeLessThanOrEqual(2);
      // Tidak ada bagian yang bertumpuk, dan semua info kota muat tanpa digeser.
      for (let i = 1; i < kotak.length; i++) expect(kotak[i].kiri, `${w}`).toBeGreaterThanOrEqual(kotak[i - 1].kanan - 1);
      expect(await page.locator(".bch-info-gulir").evaluate((e) => e.scrollWidth - e.clientWidth), `${w}`).toBeLessThanOrEqual(0);
      expect((await page.getByRole("heading", { level: 1 }).boundingBox())?.y ?? 999, `${w}`).toBeLessThanOrEqual(190);
    }
  });

  test("ikon cari di kepala menuju /cari", async ({ page }) => {
    await page.goto("/");
    await page.locator("header.bch-kepala").getByRole("link", { name: "Cari", exact: true }).click();
    await expect(page).toHaveURL(/\/cari$/);
    await expect(page.getByRole("searchbox", { name: "Cari di Barelang.co" })).toBeFocused();
  });
});

test.describe("kotak cari di beranda", () => {
  test("kotak cari ada di Jelajahi Batam dan membuka hasilnya", async ({ page }) => {
    await page.goto("/");
    const kotak = page.locator('section[aria-labelledby="mx-jelajahi"]').getByRole("searchbox", { name: "Cari tulisan, tempat, atau makanan" });
    await expect(kotak).toBeVisible();
    await kotak.fill("masjid agung");
    await kotak.press("Enter");
    await expect(page).toHaveURL(/\/cari\?q=masjid(\+|%20)agung$/);
    await expect(page.getByRole("searchbox", { name: "Cari di Barelang.co" })).toHaveValue("masjid agung");
    await expect(page.locator(".bch-cari-hasil")).toContainText(/Masjid Agung/, { timeout: 15_000 });
  });

  test("tombol Cari juga bekerja, dan tanpa JavaScript formulirnya menuju /cari", async ({ page, browser }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Cari tulisan, tempat, atau makanan" }).fill("feri");
    await page.locator(".mx-cari").getByRole("button", { name: "Cari" }).click();
    await expect(page).toHaveURL(/\/cari\?q=feri$/);
    const tanpaJs = await browser.newContext({ javaScriptEnabled: false });
    const p = await tanpaJs.newPage();
    await p.goto("/");
    await p.locator(".mx-cari input").fill("feri");
    await p.locator(".mx-cari button").click();
    await expect(p).toHaveURL(/\/cari\?q=feri$/);
    await tanpaJs.close();
  });
});

test.describe("pencarian /cari", () => {
  async function cari(page: Page, kata: string) {
    await page.goto("/cari");
    const kotak = page.getByRole("searchbox", { name: "Cari di Barelang.co" });
    // Indeks tempat dimuat setelah halaman terbuka; ketik ulang bila baru siap.
    await expect(page.locator(".bch-cari")).toBeVisible();
    await kotak.fill(kata);
    return page.locator(".bch-cari-hasil");
  }

  test('"igd" menemukan rumah sakit', async ({ page }) => {
    const hasil = await cari(page, "igd");
    await expect(hasil).toContainText(/Rumah Sakit|RSUD|RS /i, { timeout: 15_000 });
    await expect(hasil.locator("a").first()).toBeVisible();
  });

  test('"mie lendir" menemukan tempat makannya, dan barisnya menyebut menunya', async ({ page }) => {
    const hasil = await cari(page, "mie lendir");
    const baris = hasil.locator('a[href="/info/tempat/kedai-kopi-harum-manis"]');
    await expect(baris).toContainText("Mi Lendir", { timeout: 15_000 });
    // Ejaan yang satunya memberi daftar yang sama.
    const jumlah = await hasil.locator('section[aria-label="Tempat"] li').count();
    await page.getByRole("searchbox", { name: "Cari di Barelang.co" }).fill("mi lendir");
    await expect(hasil.locator('section[aria-label="Tempat"] li')).toHaveCount(jumlah);
  });

  test("Direktori juga mengenali nama masakan", async ({ page }) => {
    await page.goto("/info/direktori?q=mie+lendir");
    await expect(page.locator('#isi a[href="/info/tempat/kedai-kopi-harum-manis"]')).toBeVisible({ timeout: 15_000 });
  });

  test('"pujasera" menemukan Food Court', async ({ page }) => {
    const hasil = await cari(page, "pujasera");
    await expect(hasil.locator('a[href="/makan/food-court"]')).toBeVisible();
  });

  test('"food court" menemukan halamannya', async ({ page }) => {
    const hasil = await cari(page, "food court");
    await expect(hasil.locator('a[href="/makan/food-court"]')).toBeVisible();
  });

  test("tulisan, infografik, dan halaman di dalam bagian ikut ditemukan", async ({ page }) => {
    const ada: [kata: string, alamat: string][] = [
      ["haiku", "/jurnal/klub-haiku-rempang"],
      ["roti kirai", "/infografik/dari-adonan-encer-menjadi-roti-kirai"],
      ["koridor 7", "/jalan/trans-batam/k7"],
      ["jadwal feri", "/jalan/feri"],
      ["paspor", "/jalan/feri/panduan"],
    ];
    for (const [kata, alamat] of ada) {
      const hasil = await cari(page, kata);
      await expect(hasil.locator(`a[href="${alamat}"]`), kata).toBeVisible({ timeout: 15_000 });
    }
  });

  test('"nasi" tidak menemukan kata yang hanya memuatnya di tengah, dan sisa hasil bisa ditampilkan', async ({ page }) => {
    const hasil = await cari(page, "nasi");
    const tempat = hasil.locator('section[aria-label="Tempat"]');
    await expect(tempat.locator("li")).toHaveCount(30, { timeout: 15_000 });
    await tempat.getByRole("button", { name: "Tampilkan Lainnya" }).click();
    await expect.poll(() => tempat.locator("li").count()).toBeGreaterThan(30);
    expect((await tempat.locator("li").allTextContents()).filter((t) => /internasional/i.test(t) && !/\bnasi/i.test(t))).toEqual([]);
  });

  test("tanpa kata, contoh pencarian tampil dan bisa ditekan", async ({ page }) => {
    await page.goto("/cari");
    await page.getByRole("button", { name: "Koridor 7" }).click();
    await expect(page).toHaveURL(/\/cari\?q=Koridor\+7$/);
    await expect(page.locator('.bch-cari-hasil a[href="/jalan/trans-batam/k7"]')).toBeVisible({ timeout: 15_000 });
  });

  test("kata yang tidak ada tidak menghasilkan tautan palsu", async ({ page }) => {
    const hasil = await cari(page, "zzqxkvw");
    await expect(hasil.locator("a")).toHaveCount(0);
  });
});

test.describe("Food Court", () => {
  test("12 baris, tiap baris punya Petunjuk Arah ke Google Maps, Lubuk Baja lebih dulu", async ({ page }) => {
    await page.goto("/makan/food-court");
    const baris = page.locator("[data-food-court]");
    await expect(baris).toHaveCount(12);
    for (const el of await baris.all()) {
      const tautan = el.getByRole("link", { name: "Petunjuk Arah" });
      await expect(tautan).toHaveCount(1);
      await expect(tautan).toHaveAttribute("href", /^https:\/\/(www\.)?google\.com\/maps|^https:\/\/maps\.google\.com|^https:\/\/maps\.app\.goo\.gl/);
      await expect(tautan).toHaveAttribute("rel", /noopener/);
    }
    const kelompok = await page.locator("h2.bch-judul-seksi").allTextContents();
    expect(kelompok[0]).toContain("Lubuk Baja");
  });

  test("windsor-foodcourt berlabel Alamat Perlu Dicek, tanpa rating", async ({ page }) => {
    await page.goto("/makan/food-court");
    await expect(page.locator('[data-food-court="windsor-foodcourt"]')).toContainText("Alamat Perlu Dicek");
    const teks = await page.locator("main").innerText();
    expect(teks).not.toMatch(/★|bintang|rating|ulasan/i);
    await expect(page.locator("main")).toContainText("Belum kami datangi satu per satu");
  });
});

test.describe("Jurnal", () => {
  test("tulisan punya judul, penulis, tanggal, dan paragraf rata kanan-kiri", async ({ page }) => {
    await page.goto("/jurnal/nongsa-dan-mandat-1829");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nongsa dan Mandat 18 Desember 1829");
    await expect(page.locator(".bch-tulisan-byline")).toContainText("Redaksi Barelang.co");
    const waktu = page.locator(".bch-tulisan-byline time");
    await expect(waktu.first()).toHaveAttribute("datetime", "2026-11-05");
    // Tulisan yang isinya ditulis ulang menyebut juga tanggal pembaruannya.
    await expect(waktu.nth(1)).toHaveAttribute("datetime", "2027-01-01");
    await expect(waktu.first()).toContainText("5 November 2026");
    const p = page.locator(".bch-tulisan-isi p");
    expect(await p.count()).toBeGreaterThan(1);
    expect(await p.evaluateAll((el) => [...new Set(el.map((e) => getComputedStyle(e).textAlign))])).toEqual(["justify"]);
    // Narasi, bukan poin-poin.
    await expect(page.locator(".bch-tulisan-isi li")).toHaveCount(0);
  });
});

test.describe("Kartu Pos", () => {
  test("enam desain dan tombol Cetak", async ({ page }) => {
    await page.goto("/kartu-pos");
    await expect(page.getByRole("heading", { level: 1, name: "Kartu Pos" })).toBeVisible();
    await expect(page.locator('input[name="desain"]')).toHaveCount(6);
    await expect(page.getByRole("button", { name: "Cetak" })).toBeVisible();
  });

  test("pesan tampil di pratinjau dan memilih desain berpindah pilihan", async ({ page }) => {
    await page.goto("/kartu-pos");
    await page.getByRole("textbox", { name: "Pesan" }).fill("Ombak tenang, feri jalan.");
    await expect(page.locator(".kp-pratinjau")).toContainText("Ombak tenang, feri jalan.");
    const kedua = page.locator('input[name="desain"]').nth(1);
    await kedua.check();
    await expect(kedua).toBeChecked();
  });
});

test.describe("beranda dan peta", () => {
  test("tidak ada klaster berangka, jenis tempat berupa daftar ke bawah", async ({ page }, info) => {
    await page.goto("/");
    await page.locator(".mx-tempat").scrollIntoViewIfNeeded();
    await expect(page.locator(".peta, .maplibregl-map").first()).toBeAttached({ timeout: 45_000 });
    await expect(page.locator('[class*="cluster"], [class*="klaster"]')).toHaveCount(0);
    if (info.project.name === "hp") await page.getByRole("button", { name: /^Jenis Tempat/ }).click();
    const jenis = page.getByRole("group", { name: "Jenis tempat" });
    await expect(jenis.getByRole("checkbox", { checked: true })).toHaveCount(8);
    const kotak = await jenis.getByRole("checkbox").evaluateAll((semua) => semua.map((el) => el.getBoundingClientRect()).map((k) => [k.x, k.y]));
    expect(new Set(kotak.map(([x]) => Math.round(x))).size).toBe(1);
    expect(kotak.every(([, y], i) => !i || y > kotak[i - 1][1])).toBe(true);
  });

  test("peta tidak memakai sumber atau lapisan klaster", async ({ page }) => {
    await page.goto("/");
    const berkas = await page.evaluate(() =>
      performance.getEntriesByType("resource").map((e) => e.name),
    );
    expect(berkas.filter((n) => /cluster|klaster/i.test(n))).toEqual([]);
  });
});

test.describe("tanpa luber horizontal", () => {
  for (const h of ["/cuaca/hujan", "/jalan/peta", "/cctv", "/makan/peta"]) {
    test(`${h} tidak meluber ke samping`, async ({ page }) => {
      await page.goto(h);
      await expect(page.locator("main")).toBeVisible();
      await page.waitForTimeout(1500);
      const { lebar, jendela } = await page.evaluate(() => ({
        lebar: document.documentElement.scrollWidth,
        jendela: window.innerWidth,
      }));
      expect(lebar, `scrollWidth ${lebar} > innerWidth ${jendela}`).toBeLessThanOrEqual(jendela);
    });
  }
});

test.describe("alamat lama dialihkan", () => {
  const PETA: [string, RegExp][] = [
    ["/cuaca/cctv", /\/cctv$/],
    ["/info/berita", /\/berita$/],
    ["/cerita/kalender", /\/things-to-do$/],
    ["/cerita/komunitas", /\/komunitas$/],
    ["/main/kartu-pos", /\/kartu-pos$/],
  ];
  for (const [dari, ke] of PETA) {
    test(`${dari} dialihkan`, async ({ page }) => {
      await page.goto(dari);
      await expect(page).toHaveURL(ke);
    });
  }

  test("/main, Vibe, dan Singapura atau Nagoya tidak ada lagi", async ({ request }) => {
    for (const h of ["/main/vibe", "/main/singapura-atau-nagoya"]) {
      const r = await request.get(h, { maxRedirects: 0 });
      expect([404, 307, 308], h).toContain(r.status());
      if (r.status() !== 404) {
        const t = await request.get(h);
        expect(t.url(), h).not.toMatch(/vibe|singapura/);
      }
    }
  });
});

test.describe("koreksi terakhir", () => {
  test("teks rata kanan-kiri hanya di isi tulisan, dan baris tulisan tidak lebih dari 66 karakter", async ({ page }) => {
    for (const h of ["/jurnal/nongsa-dan-mandat-1829", "/cerita/sejarah", "/tentang", "/"]) {
      await page.goto(h);
      const rata = await page.locator("body *").evaluateAll((el) => el.filter((e) => getComputedStyle(e).textAlign === "justify" && !e.closest(".bch-tulisan-isi > p, .bch-tulisan-isi > blockquote p")).length);
      expect(rata, h).toBe(0);
    }
    await page.goto("/jurnal/nongsa-dan-mandat-1829");
    const isi = await page.locator(".bch-tulisan-isi").evaluate((e) => {
      const c = document.createElement("span");
      c.style.cssText = "position:absolute;width:66ch";
      e.append(c);
      const lebar = [e.getBoundingClientRect().width, c.getBoundingClientRect().width];
      c.remove();
      return lebar;
    });
    expect(isi[0]).toBeLessThanOrEqual(isi[1] + 1);
  });

  test("judul peta Cuaca terlihat di layar pertama", async ({ page }) => {
    for (const alamat of ["/cuaca/hujan", "/cuaca/gelombang", "/cctv"]) {
      await page.goto(alamat);
      const bawah = await page.locator("h1").first().evaluate((e) => e.getBoundingClientRect().bottom);
      expect(bawah).toBeLessThanOrEqual(page.viewportSize()?.height ?? 0);
    }
  });

  test("peta dasar gagal: ada pesan, bukan kosong", async ({ page }) => {
    await page.route("**/tiles/batam.pmtiles", (r) => r.fulfill({ status: 404, body: "" }));
    await page.goto("/cuaca/hujan");
    await expect(page.locator(".ll-peta-gagal")).toBeVisible({ timeout: 20_000 });
  });

  test("alamat lama Cuaca dialihkan", async ({ page }) => {
    for (const [lama, baru] of [
      ["/langit-laut/gempa", "/cuaca/gempa"],
      ["/langit-laut/peringatan", "/cuaca/peringatan"],
    ]) {
      await page.goto(lama);
      await expect(page).toHaveURL(new RegExp(`${baru}$`));
    }
  });

  test("satu tombol Saring di setiap lebar", async ({ page }) => {
    await page.goto("/makan/peta");
    await expect(page.getByRole("button", { name: /^Saring/ })).toHaveCount(1);
  });

  test("food court dan tempat makan saling tertaut", async ({ page }) => {
    await page.goto("/makan/tempat/nomnom-seafood");
    await expect(page.locator("[data-food-court-tautan]")).toHaveAttribute("href", "/makan/food-court#168-food-court");
    await page.goto("/makan/food-court");
    await expect(page.locator('[data-food-court="168-food-court"] a[href="/makan/tempat/nomnom-seafood"]')).toHaveCount(1);
  });
});

test.describe("dashboard Info Loker dan Makanan", () => {
  test.skip(!SANDI, BUTUH_SANDI);

  test("lowongan dari dashboard tampil di Info Loker", async ({ page }, info) => {
    const posisi = `Operator Uji ${Date.now().toString(36)}${info.project.name}`;
    await page.goto("/admin/loker");
    await masukLewatForm(page);
    await page.getByLabel("Posisi").fill(posisi);
    await page.getByLabel("Perusahaan").fill("PT Contoh Uji");
    await page.getByLabel("Lokasi").fill("Muka Kuning");
    await page.getByLabel("Cara Melamar").fill("Kirim surat lamaran.");
    await page.getByRole("button", { name: "Simpan Lowongan" }).click();
    await expect(page.getByText("Lowongan tampil di Info Loker.")).toBeVisible({ timeout: 20_000 });
    // Halaman publik memakai ISR: muat pertama sesudah revalidasi boleh masih basi.
    await expect(async () => {
      await page.goto("/loker");
      await expect(page.locator("[data-loker]").filter({ hasText: posisi })).toHaveCount(1, { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
  });

  test("ubah tempat makan: kategori dan food court tersimpan, Terbitkan jujur saat belum tersambung", async ({ page }) => {
    await page.goto("/admin/makanan");
    await masukLewatForm(page);
    await page.getByLabel("Tempat", { exact: true }).selectOption("golden-prawn-933");
    await expect(page.getByLabel("Nama", { exact: true })).toHaveValue("Golden Prawn 933");
    await page.getByLabel("Food Court", { exact: true }).selectOption("a2-food-court");
    await page.getByLabel("AYCE").check();
    await page.getByRole("button", { name: "Simpan Data" }).click();
    await expect(page.getByText("Tersimpan. Tayang setelah Terbitkan Perubahan.")).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Terbitkan Perubahan" }).click();
    await expect(page.getByText(/belum tersambung ke Railway/)).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("Tempat", { exact: true }).selectOption("golden-prawn-933");
    await expect(page.getByLabel("Food Court", { exact: true })).toHaveValue("a2-food-court");
    await expect(page.getByLabel("AYCE")).toBeChecked();
  });

  test("food court baru dari dashboard bisa langsung dipilih tempat makan", async ({ page }, info) => {
    const nama = `Pujasera Uji ${Date.now().toString(36)} ${info.project.name}`;
    await page.goto("/admin/makanan");
    await masukLewatForm(page);

    const fc = page.getByRole("form", { name: "Tambah atau Ubah Food Court" });
    await fc.getByLabel("Daftar Food Court").selectOption("nagoya-food-court");
    await expect(fc.getByLabel("Nama", { exact: true })).toHaveValue("Nagoya Food Court");
    await expect(fc.getByLabel("Tautan Sumber")).toHaveValue(/batamgems\.com/);

    await fc.getByLabel("Daftar Food Court").selectOption("__baru");
    await fc.getByLabel("Nama", { exact: true }).fill(nama);
    await fc.getByLabel("Kecamatan", { exact: true }).selectOption("Sekupang");
    await fc.getByLabel("Alamat", { exact: true }).fill("Jl. Uji Coba");
    await fc.getByLabel("Keterangan", { exact: true }).fill("Food court uji otomatis.");
    // Tanpa tautan sumber ditolak: data tanpa asal tidak boleh masuk.
    await fc.getByRole("button", { name: "Simpan Food Court" }).click();
    await expect(fc.getByLabel("Tautan Sumber")).toHaveJSProperty("validity.valueMissing", true);
    await fc.getByLabel("Tautan Sumber").fill("https://example.com/pujasera-uji");
    await fc.getByRole("button", { name: "Simpan Food Court" }).click();
    await expect(fc.getByText("Tersimpan. Tayang setelah Terbitkan Perubahan.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("region", { name: "Perubahan Food Court" })).toContainText(nama);
    await expect(page.getByRole("button", { name: "Terbitkan Perubahan" })).toBeVisible();

    await page.getByLabel("Tempat", { exact: true }).selectOption("golden-prawn-933");
    await page.getByLabel("Food Court", { exact: true }).selectOption({ label: `${nama} (Baru)` });
    await page.getByRole("button", { name: "Simpan Data" }).click();
    await expect(page.getByText("Tersimpan. Tayang setelah Terbitkan Perubahan.").first()).toBeVisible({ timeout: 20_000 });
  });
});

test.describe("masukan 7 November", () => {
  test("isi tidak menempel di garis judul seksi", async ({ page }) => {
    for (const alamat of ["/", "/things-to-do", "/komunitas"]) {
      await page.goto(alamat);
      const jarak = await page.evaluate(() =>
        [...document.querySelectorAll("main .bch-judul-seksi + *, main .bch-judul-baris + *")]
          .filter((e) => e.getClientRects().length && getComputedStyle(e).borderTopWidth !== "0px")
          .map((e) => {
            const garis = e.getBoundingClientRect().top + parseFloat(getComputedStyle(e).borderTopWidth);
            // Isi pertama yang terlihat: teks atau kontrol, bukan kotak baris yang punya jarak di dalamnya.
            let atas = Infinity;
            const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
            for (let n = w.nextNode(); n; n = w.nextNode()) {
              if (n.nodeType === 3 && n.textContent?.trim()) {
                const rg = document.createRange();
                rg.selectNodeContents(n);
                for (const q of rg.getClientRects()) if (q.height) atas = Math.min(atas, q.top);
              } else if (n.nodeType === 1 && /^(INPUT|SELECT|BUTTON|IMG|svg)$/.test((n as Element).tagName) && (n as Element).getClientRects().length) {
                atas = Math.min(atas, (n as Element).getBoundingClientRect().top);
              }
            }
            return Number.isFinite(atas) ? atas - garis : 99;
          }),
      );
      expect(Math.min(...jarak), alamat).toBeGreaterThanOrEqual(6);
    }
  });

  test("Layanan Warga: tiap kategori Direktori punya logo", async ({ page }) => {
    await page.goto("/info");
    const baris = page.locator(".bch-kategori-ringkas li");
    const n = await baris.count();
    expect(n).toBeGreaterThan(5);
    await expect(page.locator(".bch-kategori-ringkas li a > span[aria-hidden='true'] svg")).toHaveCount(n);
  });

  test("newsletter di kaki situs mencatat email", async ({ page }) => {
    await page.goto("/tentang");
    const form = page.getByRole("form", { name: "Newsletter" });
    await expect(form.getByText("Alamat Email", { exact: true })).toBeVisible();
    await expect(form.getByLabel("Alamat Email")).toHaveAttribute("placeholder", "nama@contoh.com");
    await form.getByLabel("Email").fill(`warga.${Date.now()}@contoh.id`);
    await form.getByRole("button", { name: "Langganan" }).click();
    await expect(form.getByText("Terima kasih. Alamat email tercatat.")).toBeVisible({ timeout: 20_000 });
  });

  test("Infografik: kartu membuka tulisannya, posternya tampil utuh di tulisan dan di halamannya sendiri", async ({ page }) => {
    await page.goto("/infografik");
    await expect(page.getByRole("heading", { level: 1, name: "Infografik" })).toBeVisible();
    await posterUtuh(page);
    await page.getByRole("link", { name: /Dua Cerita di Balik Nama Teh Obeng/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dua Cerita di Balik Nama Teh Obeng di Batam");
    const utuh = async () => {
      const g = page.getByRole("img", { name: "Infografik: Empat Sebutan Teh, Tiga Isi Gelas" });
      await g.scrollIntoViewIfNeeded();
      const k = await g.evaluate((e: HTMLImageElement) => {
        const { x, right, width, height } = e.getBoundingClientRect();
        return { rasio: height / width, x, kanan: innerWidth - right, atribut: Number(e.getAttribute("height")) / Number(e.getAttribute("width")) };
      });
      expect(Math.abs(k.rasio - k.atribut)).toBeLessThan(0.02);
      expect(k.x).toBeGreaterThanOrEqual(-0.5);
      expect(k.kanan).toBeGreaterThanOrEqual(-0.5);
    };
    await utuh();
    await page.locator(".ig-sisipan").getByRole("link", { name: "Empat Sebutan Teh, Tiga Isi Gelas", exact: true }).click();
    await expect(page).toHaveURL(/\/infografik\/teh-teh-peng-teh-o-peng$/);
    await utuh();
    await expect(page.locator("#ig-isi-teks")).toContainText("Teh-o-peng: tanpa susu, pakai es.");
  });

  test("resep: bahan berupa daftar, langkahnya bernomor, dan asal takarannya disebut", async ({ page }) => {
    await page.goto("/jurnal/resep-roti-kirai");
    const isi = page.locator(".bch-tulisan-isi");
    await expect(isi.getByRole("heading", { level: 2 })).toHaveText(["Bahan", "Cara Membuat", "Yang Perlu Diperhatikan", "Asal Takarannya"]);
    await expect(isi.locator("ul > li")).toHaveCount(9);
    await expect(isi.locator("ol > li")).toHaveCount(7);
    await expect(isi).toContainText("Resep ini belum kami coba di dapur.");
    // Nomor langkahnya tidak terpotong tepi layar.
    expect((await isi.locator("ol > li").first().boundingBox())!.x).toBeGreaterThanOrEqual(20);
  });

  test("alamat infografik lama yang dihapus membuka halaman yang memuat datanya", async ({ page }) => {
    for (const [lama, baru] of [
      ["penduduk-batam-dari-1965", "/cerita/sejarah"],
      ["batam-sebagian-besar-laut", "/jurnal/luas-batam-singapura"],
      ["lima-nomor-darurat", "/info/darurat"],
      ["peta-rasa-batam", "/makan/hidangan"],
    ]) {
      await page.goto(`/infografik/${lama}`);
      expect(new URL(page.url()).pathname).toBe(baru);
    }
  });
});

test.describe("dashboard Infografik dan Newsletter", () => {
  test.skip(!SANDI, BUTUH_SANDI);

  test("infografik unggahan tampil di kisi dan punya teks alternatif", async ({ page }, info) => {
    const judul = `Infografik Uji ${Date.now().toString(36)} ${info.project.name}`;
    await page.goto("/admin/infografik");
    await masukLewatForm(page);
    const form = page.getByRole("form", { name: "Infografik Baru" });
    await form.getByLabel("Judul", { exact: true }).fill(judul);
    await form.getByLabel("Topik", { exact: true }).selectOption("Kota");
    await form.getByLabel("Asal Data", { exact: true }).fill("Dokumen Uji, 2026");
    await form.getByLabel("Ringkasan", { exact: true }).fill("Ringkasan uji otomatis.");
    await form.locator(".bch-adm-unggah input[type=file]").setInputFiles("public/grafis/sampul-komik/malam.webp");
    await expect(form.locator(".bch-adm-pratinjau")).toBeVisible({ timeout: 20_000 });
    await form.getByLabel("Isi dalam Teks", { exact: true }).fill("Teks alternatif uji: tiga batang dan satu lingkaran.");
    await form.getByLabel("Terbitkan").check();
    await form.getByRole("button", { name: "Simpan dan Terbitkan" }).click();
    await expect(page.getByText("Infografik terbit.")).toBeVisible({ timeout: 20_000 });
    // Halaman detail dibangun dari data terbaru. Daftar memakai cache 5 menit, dan dua simpanan bersamaan dari
    // proyek desktop dan ponsel bisa saling mendahului, jadi tes membuka halamannya langsung.
    await page.goto(`/infografik/${judul.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(judul);
    // Alt menyebut judulnya; isi lengkapnya tampil sebagai teks di bawah gambar dan terhubung lewat aria-describedby.
    await expect(page.locator(".ig-figur img")).toHaveAttribute("alt", `Infografik: ${judul}`);
    await expect(page.locator(".ig-figur img")).toHaveAttribute("aria-describedby", "ig-isi-teks");
    await expect(page.locator("#ig-isi-teks")).toHaveText("Teks alternatif uji: tiga batang dan satu lingkaran.");
  });

  test("pelanggan newsletter tampil di dashboard", async ({ page }, info) => {
    const email = `uji.${Date.now()}.${info.project.name}@contoh.id`;
    await page.goto("/kolofon");
    const form = page.getByRole("form", { name: "Newsletter" });
    await form.getByLabel("Email").fill(email);
    await form.getByRole("button", { name: "Langganan" }).click();
    await expect(form.getByText("Terima kasih. Alamat email tercatat.")).toBeVisible({ timeout: 20_000 });
    await page.goto("/admin/newsletter");
    await masukLewatForm(page);
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByRole("button", { name: "Unduh CSV" })).toBeVisible();
  });
});
