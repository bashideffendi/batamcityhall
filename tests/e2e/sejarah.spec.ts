import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import fakta from "../../data/budaya/fakta_infografis.json" with { type: "json" };
import garis from "../../data/sejarah/garis_waktu.json" with { type: "json" };
import perubahan from "../../data/sejarah/perubahan_fisik.json" with { type: "json" };
import arsip from "../../data/sejarah/sumber_arsip.json" with { type: "json" };

// Halaman Loket 05 tidak memanggil API. Peta memakai tile lokal.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, json: {} }));
});

async function aturTema(page: Page, tema: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("bch-theme", t), tema);
}

const tanpaGeserSamping = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe("landing", () => {
  test("menaut ke enam sub-halaman, tulisannya ada di rubrik Asal-Usul, Batam Dulu disembunyikan", async ({ page }) => {
    await page.goto("/cerita");
    await expect(page.locator("main")).not.toContainText(/LOKET/i);
    await expect(page.getByRole("heading", { level: 1, name: "Tentang Batam" })).toBeVisible();
    for (const h of ["sejarah", "kampung-tua", "nama-jalan", "budaya", "kamus", "angka"]) {
      await expect(page.locator(`main a[href="/cerita/${h}"]`)).toHaveCount(1);
    }
    await expect(page.locator('main a[href^="/jurnal/"]')).toHaveCount(0);
    // Kalender dan Komunitas pindah ke bagian sendiri.
    for (const h of ["/cerita/kalender", "/cerita/komunitas"]) {
      await expect(page.locator(`main a[href="${h}"]`)).toHaveCount(0);
    }
    await expect(page.locator('main a[href="/cerita/dulu"]')).toHaveCount(0);
    // Alamat lama rubriknya tetap bisa dibuka.
    await page.goto("/asal-usul");
    await expect(page).toHaveURL(/\/liputan\/asal-usul$/);
    await expect(page.getByRole("heading", { level: 1, name: "Asal-Usul" })).toBeVisible();
    await expect(page.locator('main a[href="/jurnal/nongsa-dan-mandat-1829"]')).toHaveCount(1);
  });
});

/** Bagian lengkapnya terlipat, jadi dibuka dulu. */
async function bukaSejarah(page: Page) {
  await page.goto("/cerita/sejarah");
  await page
    .locator(".bk-lipatan details")
    .evaluateAll((d) => d.forEach((x) => ((x as HTMLDetailsElement).open = true)));
}

test.describe("sejarah", () => {
  test("delapan babak bergambar, lalu selingan penduduk, Rempang, dan bagian lipat yang tertutup", async ({ page }) => {
    await page.goto("/cerita/sejarah");
    await expect(page.getByRole("heading", { level: 1, name: "Sejarah Batam" })).toBeVisible();
    await expect(page.locator("[data-babak]")).toHaveCount(8);
    await expect(page.locator("[data-babak] figure figcaption")).toHaveCount(8);
    // Tiap butir jejak menuju babaknya.
    const tuju = await page.locator(".bk-jejak a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    expect(tuju).toEqual(await page.locator("[data-babak]").evaluateAll((s) => s.map((x) => `#${x.id}`)));
    await expect(page.locator(".bk-selingan svg[role=img]:visible")).toHaveCount(1);
    await expect(page.locator("#rempang-2023")).toContainText("Sampai Oktober 2026");
    await expect(page.locator(".bk-lain .bk-baca")).toHaveCount(6);
    await expect(page.locator(".bk-lipatan details")).toHaveCount(7);
    await expect(page.locator(".bk-lipatan details[open]")).toHaveCount(0);
  });

  test("gambar babak termuat dan labelnya tidak keluar dari petanya", async ({ page }) => {
    await page.goto("/cerita/sejarah");
    for (const babak of await page.locator("[data-babak]").all()) await babak.scrollIntoViewIfNeeded();
    await expect(async () => {
      const rusak = await page
        .locator(".bk-papan img")
        .evaluateAll((g) => g.filter((i) => !(i as HTMLImageElement).naturalWidth).length);
      expect(rusak).toBe(0);
    }).toPass({ timeout: 10_000 });
    const keluar = await page.locator(".bk-label").evaluateAll((l) =>
      l.flatMap((x) => {
        const a = x.getBoundingClientRect();
        const b = x.parentElement!.getBoundingClientRect();
        return a.left < b.left || a.right > b.right || a.top < b.top || a.bottom > b.bottom ? [x.textContent] : [];
      }),
    );
    expect(keluar).toEqual([]);
  });

  test("nama pulau di peta jembatan tidak menyentuh jalan, jembatan, dan tepi bingkai", async ({ page }) => {
    await page.goto("/cerita/sejarah");
    await page.locator("#jembatan .bk-papan").scrollIntoViewIfNeeded();
    const kena = await page.locator("#jembatan .bk-peta").evaluateAll(async (peta) => {
      const hasil: string[] = [];
      for (const p of peta) {
        const img = new Image();
        await new Promise((selesai, gagal) => {
          img.onload = selesai;
          img.onerror = gagal;
          img.src = p.querySelector("img")!.src;
        });
        const k = p.getBoundingClientRect();
        const c = document.createElement("canvas");
        c.width = Math.round(k.width);
        c.height = Math.round(k.height);
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, c.width, c.height);
        for (const l of p.querySelectorAll(".bk-label")) {
          const r = l.getBoundingClientRect();
          const [x, y] = [r.left - k.left, r.top - k.top];
          if (x < 6 || y < 4 || x + r.width > k.width - 6 || y + r.height > k.height - 4)
            hasil.push(`${l.textContent}: tepi`);
          const d = g.getImageData(x - 2, y + 2, r.width + 4, r.height - 4).data;
          for (let i = 0; i < d.length; i += 4) {
            const putih = d[i] > 250 && d[i + 1] > 250 && d[i + 2] > 250;
            const jembatan = Math.abs(d[i] - 242) < 6 && Math.abs(d[i + 1] - 104) < 6 && Math.abs(d[i + 2] - 74) < 6;
            if (putih || jembatan) {
              hasil.push(`${l.textContent}: ${putih ? "jalan" : "jembatan"}`);
              break;
            }
          }
        }
      }
      return hasil;
    });
    expect(kena).toEqual([]);
  });

  test("tautan bertanda pagar membuka bagian lipatnya", async ({ page }) => {
    for (const [hash, bagian] of [
      ["penduduk", "penduduk"],
      ["gw-015", "garis-waktu"],
    ]) {
      await page.goto(`/cerita/sejarah#${hash}`);
      await expect(page.locator(`#${bagian}`)).toHaveAttribute("open", "");
      await expect(page.locator(`#${hash}`)).toBeInViewport();
      await expect(page.locator(".bk-lipatan details[open]")).toHaveCount(1);
      await page.goto("about:blank");
    }
    // Dari halaman lain di situs ini, tanpa memuat ulang.
    await page.goto("/cerita/angka");
    await page.locator('main a[href="/cerita/sejarah#penduduk"]').first().click();
    await expect(page).toHaveURL(/\/cerita\/sejarah#penduduk$/);
    await expect(page.locator("#penduduk")).toHaveAttribute("open", "");
    await expect(page.locator("#penduduk")).toBeInViewport();
  });

  test("semua item garis waktu tampil", async ({ page }) => {
    await bukaSejarah(page);
    await expect(page.locator("[data-gw]")).toHaveCount(garis.length);
    for (const e of garis) await expect(page.locator(`[data-gw="${e.id}"]`)).toHaveCount(1);
  });

  test("filter status bekerja dan bisa dibatalkan", async ({ page }) => {
    await bukaSejarah(page);
    await page.locator('[data-filter-status="belum_terverifikasi"]').click();
    await expect(page.locator("[data-gw]")).toHaveCount(5);
    await expect(page.locator('[data-filter-status="belum_terverifikasi"]')).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Tampilkan semua" }).click();
    await expect(page.locator("[data-gw]")).toHaveCount(garis.length);
  });

  test("filter kategori bekerja", async ({ page }) => {
    await bukaSejarah(page);
    await page.getByLabel("Kategori").selectOption("kartografi");
    await expect(page.locator('[data-gw="gw-009"]')).toBeVisible();
    await expect(page.locator('[data-gw="gw-007"]')).toHaveCount(0);
  });

  test("Rempang bertanggal, beratribusi, tanpa luas", async ({ page }) => {
    await bukaSejarah(page);
    const r = page.locator('[data-gw="gw-t16"]');
    await expect(r.locator("time")).toHaveAttribute("datetime", "2023-08-28");
    await expect(r).toContainText("Terakhir diperbarui");
    const teks = await page.locator("main").innerText();
    expect(teks).not.toMatch(/8\.142|7\.572|17\.000 ha/);
  });

  test("label cerita rakyat dan catatan penyusun", async ({ page }) => {
    await bukaSejarah(page);
    await expect(page.locator('[data-versi-nama] [data-status="cerita_rakyat"]')).toHaveCount(5);
    const teks = await page.locator("main").innerText();
    expect(teks).not.toMatch(/Jangan tampilkan|Sajikan|task_id|Disalin|zaman batu/i);
    expect(teks).not.toMatch(/Sumber:|Rincian status|Baca sumbernya|Campuran/);
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0);
  });

  test("grafik penduduk memakai SVG dan semua titik ada di tabel", async ({ page }) => {
    await bukaSejarah(page);
    await expect(page.locator("[data-tabel-penduduk] tbody tr")).toHaveCount(12);
    await expect(page.locator("[data-tabel-wisman] tbody tr")).toHaveCount(7);
    await expect(page.locator(".sj-grafik:visible").first()).toBeVisible();
    expect(await page.locator("main").innerText()).not.toContain("1,79 juta");
  });
});

test.describe("Batam Dulu", () => {
  test("slider mengubah keadaan kartu", async ({ page }) => {
    await page.goto("/cerita/dulu");
    await expect(page.locator("[data-pf]")).toHaveCount(perubahan.length);
    const barelang = page.locator('[data-pf="pf-10"]');
    await expect(barelang).toHaveAttribute("data-keadaan", "dalam");

    const slider = page.getByLabel("Geser tahun");
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(page.locator("[data-tahun]")).toHaveAttribute("data-tahun", "1847");
    await expect(barelang).toHaveAttribute("data-keadaan", "sebelum");
    await expect(barelang.locator("[data-sj-keadaan]")).toContainText("Belum sampai rentang ini");

    await page.keyboard.press("End");
    await expect(page.locator("[data-tahun]")).toHaveAttribute("data-tahun", "2026");
    await expect(barelang).toHaveAttribute("data-keadaan", "sesudah");
  });

  test("saringan tahun berjalan menyisakan yang berlangsung", async ({ page }) => {
    await page.goto("/cerita/dulu");
    await page.getByLabel("Hanya yang berlangsung di tahun ini").check();
    await page.getByLabel("Geser tahun").focus();
    await page.keyboard.press("End");
    await expect(page.locator("[data-pf]")).toHaveCount(0);
    await page.keyboard.press("Home");
    await expect(page.locator("[data-pf]")).toHaveCount(1);
    await expect(page.locator('[data-pf="pf-14"]')).toBeVisible();
  });

  test("tidak ada foto, formulir tertutup jujur, arsip lengkap", async ({ page }) => {
    await page.goto("/cerita/dulu");
    await expect(page.locator("main img")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Belum ada foto lama");
    // Formulir hanya menerima keterangan foto, bukan berkas foto, baik saat terbuka maupun tertutup.
    // Mode formulir mengikuti server: tanpa basis data di produksi, formulir tampil tertutup dan tidak bisa diisi.
    if ((await page.locator("[data-form-tutup]").count()) > 0) {
      await expect(page.getByRole("button", { name: "Belum bisa dikirim" })).toBeDisabled();
      await expect(page.getByLabel("Judul atau isi foto")).toBeDisabled();
    } else {
      await expect(page.getByRole("button", { name: "Kirim keterangan foto" })).toBeVisible();
    }
    await expect(page.locator('main input[type="file"]')).toHaveCount(0);
    await expect(page.locator("[data-sa]")).toHaveCount(arsip.length);
  });

  test("peta hanya untuk yang berkoordinat", async ({ page }) => {
    await page.goto("/cerita/dulu");
    await expect(page.locator(".sj-peta[data-titik]")).toHaveAttribute("data-titik", "5");
    await expect(page.locator(".sj-peta canvas")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-pf="pf-04"]').getByRole("button", { name: "Tunjukkan di peta" })).toHaveCount(0);
    await expect(page.locator('[data-pf="pf-09"]').getByRole("button", { name: "Tunjukkan di peta" })).toBeVisible();
  });
});

test.describe("Angka", () => {
  test("semua fakta berangka dan linimasa tampil dengan tahun, tanpa tautan sumber", async ({ page }) => {
    await page.goto("/cerita/angka");
    await expect(page.getByRole("heading", { level: 1, name: "Batam dalam Angka" })).toBeVisible();
    await expect(page.locator("[data-fi]")).toHaveCount(fakta.angka.length - 2);
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0);
    await expect(page.locator("[data-linimasa] li")).toHaveCount(fakta.linimasa_sejarah.length);
    await expect(page.locator("[data-ide] > li")).toHaveCount(fakta.ide_infografis.length);
    await expect(page.locator('[data-fi="fi-023"]')).toHaveCount(0);
    await expect(page.locator('[data-fi="fi-001"]')).toContainText("Tidak kami pakai");
    await expect(page.locator('[data-resmi="jumlah_kecamatan"]')).toContainText("12");
    const teks = await page.locator("main").innerText();
    expect(teks).not.toMatch(/⚠|✅|⌛|di laporan|Perda 2\/2004|Belum dinilai|Dikutip sekunder/);
  });
});

for (const tema of ["light", "dark"] as const) {
  for (const url of ["/cerita", "/cerita/sejarah", "/cerita/dulu", "/cerita/angka"]) {
    test(`axe ${url} tema ${tema}`, async ({ page }) => {
      await aturTema(page, tema);
      if (url === "/cerita/sejarah") await bukaSejarah(page);
      else await page.goto(url);
      await expect(page.locator("main")).toBeVisible();
      if (url.endsWith("/dulu")) await expect(page.locator(".sj-peta canvas")).toBeVisible({ timeout: 30_000 });
      await expect(page.locator("html")).toHaveAttribute("data-theme", tema);
      const hasil = await new AxeBuilder({ page }).exclude(".maplibregl-canvas").analyze();
      expect(hasil.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    });
  }
}

for (const url of ["/cerita", "/cerita/sejarah", "/cerita/dulu", "/cerita/angka"]) {
  test(`tanpa geser samping di 360 px: ${url}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 760 });
    if (url === "/cerita/sejarah") await bukaSejarah(page);
    else await page.goto(url);
    expect(await tanpaGeserSamping(page)).toBe(true);
  });
}
