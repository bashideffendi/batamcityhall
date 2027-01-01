import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Isi beranda: peta Batam, tulisan utama, Hari Ini dengan peta radar, Terbaru, Konser, satu bagian per rubrik, Infografik,
// Jelajahi Batam, Makan Sekarang, Kata Hari Ini, Agenda Mendatang, Cari Tempat, dan Seri Sejarah. Semua /api/* ditiru supaya tidak memanggil MSS,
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
  test("judul dengan kata sangat panjang tidak melebarkan halaman di ponsel kecil", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    const lebih = await page.evaluate(() => {
      document.querySelector(".mx-judul-utama")!.textContent = `Judul ${"panjang".repeat(12)}`;
      return document.documentElement.scrollWidth - document.documentElement.clientWidth;
    });
    expect(lebih).toBeLessThanOrEqual(0);
  });

  test("H1 memuat nama situs, tulisan Jurnal terbaru menaut ke tulisannya", async ({ page }) => {
    await page.goto("/");
    const utama = page.locator(".mx-utama");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Barelang.co");
    await expect(utama.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(utama.locator("a").first()).toHaveAttribute("href", /^\/jurnal\/[a-z0-9-]+$/);
    await expect(utama.locator(".bch-data").first()).toContainText("Redaksi Barelang.co");
  });

  test("tulisan utama tidak terpotong walau judul dan ringkasannya panjang", async ({ page }, info) => {
    await page.goto("/");
    for (const [w, h] of info.project.name === "hp" ? [[320, 640], [360, 740], [390, 844], [600, 900]] : [[768, 1024], [1024, 768], [1366, 640], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const panjang of [false, true]) {
        const lebih = await page.evaluate((panjang) => {
          const kotak = document.querySelector(".mx-slaid > a")!;
          if (panjang) {
            kotak.querySelector(".mx-judul-utama")!.textContent = "Luas Batam Dibandingkan Singapura, Tergantung Batam yang Mana yang Dimaksud Orang";
            kotak.querySelector(".mx-ringkas")!.textContent = "Kalimat ringkasan yang panjang. ".repeat(7);
          }
          const [a, t] = [kotak, kotak.querySelector(".teks")!].map((e) => e.getBoundingClientRect());
          return Math.max(a.top - t.top, t.bottom - a.bottom);
        }, panjang);
        expect(lebih, `${w}x${h} ${panjang ? "panjang" : "asli"}`).toBeLessThanOrEqual(1);
      }
    }
  });

  test("tulisan utama berganti sendiri, berhenti begitu pembaca memilih, dan tingginya tetap", async ({ page }, info) => {
    await page.goto("/");
    const kartu = page.getByRole("region", { name: "Tulisan Pilihan" });
    const judul = kartu.locator("a[data-kini] h2");
    const n = await kartu.locator(".mx-slaid > a").count();
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(5);
    // Tema berselang-seling: satu rubrik paling banyak satu tulisan, dan tidak ada yang terulang di Terbaru.
    const rubrik = await kartu.locator(".bch-label").allTextContents();
    expect(new Set(rubrik).size).toBe(n);
    const alamat = await kartu.locator(".mx-slaid > a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    for (const h of alamat) await expect(page.locator(`.mx-terbaru a[href="${h}"]`)).toHaveCount(0);

    const pertama = (await judul.textContent())!;
    const tinggi = (await kartu.boundingBox())!.height;
    await kartu.scrollIntoViewIfNeeded();
    await expect(judul).not.toHaveText(pertama, { timeout: 15_000 });
    // Sesudah memudar, pembaca layar hanya menemukan satu judul.
    await expect(kartu.getByRole("heading", { level: 2 })).toHaveCount(1);
    expect(Math.abs((await kartu.boundingBox())!.height - tinggi)).toBeLessThanOrEqual(1);

    // Tombolnya cukup besar untuk jari, dan memilih sendiri menghentikan pergantian.
    for (const b of await kartu.getByRole("button").all()) {
      const k = (await b.boundingBox())!;
      expect(Math.min(k.width, k.height)).toBeGreaterThanOrEqual(44);
    }
    await kartu.getByRole("button", { name: "Tulisan Sebelumnya" }).click();
    await expect(judul).toHaveText(pertama);
    await expect(kartu.getByRole("button", { name: "Putar Otomatis" })).toBeVisible();
    await expect(kartu.locator(".bilah b[data-jalan]")).toHaveCount(0);
    await kartu.getByRole("button", { name: "Tulisan Berikutnya" }).click();
    await expect(judul).not.toHaveText(pertama);
    const tujuan = await kartu.locator("a[data-kini]").getAttribute("href");
    if (info.project.name !== "hp") {
      await judul.click();
      await expect(page).toHaveURL(new RegExp(`${tujuan}$`));
    }
  });

  test("tulisan utama diam bila pengunjung meminta gerak dikurangi, dan tetap bisa digeser", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const kartu = page.getByRole("region", { name: "Tulisan Pilihan" });
    await expect(kartu.getByRole("button", { name: "Tulisan Berikutnya" })).toBeVisible();
    await expect(kartu.getByRole("button", { name: /Jeda|Putar/ })).toHaveCount(0);
    await expect(kartu.locator(".bilah b[data-jalan]")).toHaveCount(0);
    const judul = kartu.locator("a[data-kini] h2");
    const pertama = (await judul.textContent())!;
    const geser = (dari: number, ke: number) =>
      kartu.locator(".mx-slaid").evaluate((el, [dari, ke]) => {
        const sentuh = (x: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 200 });
        el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [sentuh(dari)], changedTouches: [sentuh(dari)] }));
        el.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [sentuh(ke)] }));
      }, [dari, ke]);
    await expect(async () => {
      await geser(300, 100);
      await expect(judul).not.toHaveText(pertama, { timeout: 500 });
    }).toPass();
    await geser(100, 110);
    await expect(judul).not.toHaveText(pertama);
  });

  test("gambar tulisan utama tampil utuh dan tidak ikut tinggi jendela", async ({ page }, info) => {
    await page.goto("/");
    const ukur = () =>
      page.evaluate(() => {
        const [k, g, l] = [".mx-slaid > a", ".mx-utama .bch-grafis", ".mx-utama .bch-label"].map((s) => document.querySelector(s)!.getBoundingClientRect());
        return { tinggi: k.height, lebar: k.width, gambar: g.height, bersih: (l.top - k.top) / g.height };
      });
    // Zoom peramban hanya mengubah lebar dan tinggi jendela dalam px CSS.
    for (const w of info.project.name === "hp" ? [320, 360, 390, 430, 600] : [768, 1024, 1160, 1450, 1936, 2904]) {
      const hasil = [];
      for (const h of [560, 910, 1820]) {
        await page.setViewportSize({ width: w, height: h });
        hasil.push(await ukur());
      }
      for (const u of hasil) {
        expect(Math.abs(u.tinggi - hasil[0].tinggi), `lebar ${w}: tinggi kartu`).toBeLessThanOrEqual(1);
        expect(Math.abs(u.lebar / u.gambar - 1.5), `lebar ${w}: gambar 3:2`).toBeLessThan(0.02);
        expect(u.tinggi, `lebar ${w}: gambar muat di kartu`).toBeGreaterThanOrEqual(u.gambar - 1);
        // Paling tidak separuh atas gambar bersih dari teks.
        expect(u.bersih, `lebar ${w}: gambar di atas label`).toBeGreaterThanOrEqual(0.5);
      }
    }
  });

  test("urutan bagian sesuai rancangan, dan judul tulisan utama hanya sekali", async ({ page }) => {
    await page.goto("/");
    const judul = (await page.locator(".mx .mx-label, .mx .br-modul > h2").allTextContents()).map((t) => t.replace(/(Pukul|Lihat|Semua|Selengkapnya).*$/, "").trim());
    // Terbaru, bagian per rubrik, Infografik, dan Agenda Mendatang hanya ada bila isinya cukup.
    const bersyarat = ["Terbaru", "Konser", "Berita", "Liputan", "Infografik", "Opini", "Agenda Mendatang"];
    expect(judul.filter((j) => !bersyarat.includes(j))).toEqual([
      "Hari Ini di Batam",
      "Jelajahi Batam",
      "Makan Sekarang",
      "Kata Hari Ini",
      "Cari Tempat di Batam",
      "Seri Sejarah Batam",
    ]);
    // Kerangka Hari Ini diganti isinya begitu datanya datang, jadi ukurannya dibaca ulang bila tepat di saat itu.
    await expect(async () => {
      const y = async (sel: string) => (await page.locator(sel).boundingBox({ timeout: 1000 }))?.y ?? -1;
      expect(await y(".mx-utama")).toBeLessThanOrEqual(await y(".br-ringkas"));
    }).toPass({ timeout: 5000 });
    const utama = (await page.getByRole("heading", { level: 1 }).textContent()) ?? "-";
    await expect(page.locator("main").getByText(utama, { exact: true })).toHaveCount(1);
  });

  test("konser di beranda membuka rinciannya di Things to Do, dan tidak terulang di Agenda Mendatang", async ({ page }) => {
    await page.goto("/");
    const baris = modul(page, "mx-konser").locator("li a");
    test.skip((await baris.count()) === 0, "tidak ada konser mendatang");
    expect(await baris.count()).toBeLessThanOrEqual(4);
    const nama = (await baris.locator("b").allTextContents()).map((t) => t.trim());
    for (const n of nama) await expect(page.locator("main").getByText(n, { exact: true })).toHaveCount(1);
    // Seluruh barisnya bisa diketuk, termasuk tanggalnya.
    for (const k of await baris.evaluateAll((a) => a.map((x) => x.getBoundingClientRect().height))) expect(k).toBeGreaterThanOrEqual(44);
    await baris.first().locator("[data-tanggal]").click();
    await expect(page).toHaveURL(/\/things-to-do#konser-/);
    const tujuan = page.locator(`[id="${new URL(page.url()).hash.slice(1)}"]`);
    await expect(tujuan).toContainText(nama[0]);
    await expect(tujuan).toBeInViewport();
  });

  test("tulisan utama dan peta radar Hari Ini berdampingan", async ({ page }, info) => {
    test.skip(info.project.name === "hp", "di ponsel satu kolom, petanya ada di Radar Hujan");
    await page.goto("/");
    const radar = page.locator(".br-ringkas [data-peta-hari-ini]");
    await expect(radar).toBeVisible();
    // Tanpa pelabuhan dan rute feri (pemilik, 30 Des 2026). Jam feri terakhir tetap ada di baris angkanya.
    await expect(radar).not.toContainText(/feri|Batam Centre|Harbour Bay|Nongsapura/i);
    await expect(page.locator('.br-ringkas [data-baris="feri"]')).toBeVisible();
    // Radar masih setinggi tulisan utama dan infografik di sebelahnya, tidak turun ke bawah halaman.
    expect((await radar.boundingBox())?.y ?? 9999).toBeLessThan(900);
    const [utama, hari] = [await page.locator(".mx-utama").boundingBox(), await page.locator(".br-ringkas").boundingBox()];
    expect(Math.abs((utama?.y ?? 0) - (hari?.y ?? 99))).toBeLessThanOrEqual(2);
    expect(hari?.x ?? 0).toBeGreaterThanOrEqual((utama?.x ?? 0) + (utama?.width ?? 9999));
    // Petanya mengisi sisa tinggi kolom, jadi tidak ada ruang kosong di bawahnya (pemilik, 30 Des 2026).
    for (const w of [1024, 1280, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      await expect(async () => {
        const bawah = async (sel: string) => {
          const k = await page.locator(sel).boundingBox({ timeout: 1000 });
          return (k?.y ?? 0) + (k?.height ?? 0);
        };
        expect(Math.abs((await bawah(".mx-terbaru")) - (await bawah(".br-ringkas .br-angka"))), `lebar ${w}`).toBeLessThanOrEqual(2);
      }).toPass({ timeout: 5000 });
    }
  });

  test("Infografik tampil empat sebaris atau tidak sama sekali, dan gambarnya tidak dipotong", async ({ page }) => {
    await page.goto("/");
    const bagian = modul(page, "mx-infografik");
    if (!(await bagian.count())) return;
    const kartu = bagian.locator("a.ig-kartu");
    await expect(kartu).toHaveCount(4);
    await expect(kartu.first()).toHaveAttribute("href", /^\/infografik\/[a-z0-9-]+$/);
    await expect(kartu.first().locator(".ig-kartu-judul")).toBeVisible();
    // Posternya utuh: bandingan tampilannya sama dengan ukuran berkasnya.
    for (const g of await kartu.locator("img").all()) {
      const beda = await g.evaluate((e: HTMLImageElement) => {
        const { width, height } = e.getBoundingClientRect();
        return Math.abs(height / width / (Number(e.getAttribute("height")) / Number(e.getAttribute("width"))) - 1);
      });
      expect(beda).toBeLessThan(0.01);
    }
    await expect(bagian.getByRole("link", { name: "Selengkapnya tentang Infografik" })).toHaveAttribute("href", "/infografik");
  });

  test("tidak ada teks di bawah 12 px, dan paling banyak sembilan ukuran huruf", async ({ page }) => {
    await pada(page, "2026-11-09", "14:00");
    await page.goto("/");
    await expect(modul(page, "br-kata").locator("[data-kata]")).toBeVisible();
    const ukuran = await page.evaluate(() => {
      const isi = new Map<number, string>();
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const teks = w.currentNode.textContent?.trim();
        const e = w.currentNode.parentElement;
        if (!teks || !e || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !e.checkVisibility({ visibilityProperty: true })) continue;
        const k = e.getBoundingClientRect();
        const f = Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10;
        if (k.width < 2 || k.height < 2) continue;
        isi.set(f, teks.slice(0, 30));
      }
      return [...isi].sort((a, b) => a[0] - b[0]);
    });
    expect(ukuran.filter(([f]) => f < 12)).toEqual([]);
    expect(ukuran.length, JSON.stringify(ukuran)).toBeLessThanOrEqual(9);
  });

  test("Makan Sekarang: hanya tempat yang sedang buka menurut jam WIB", async ({ page }) => {
    await pada(page, "2026-11-09", "12:30");
    await page.goto("/");
    const kartu = modul(page, "mx-makan").locator("li");
    await expect(kartu).toHaveCount(3);
    for (const t of await kartu.allInnerTexts()) expect(t).toMatch(/Buka (sampai \d{2}\.\d{2} WIB|24 jam)/);
    await expect(kartu.first().getByRole("link")).toHaveAttribute("href", /^\/makan\/tempat\/[a-z0-9-]+$/);
    const siang = await kartu.locator(".judul").allInnerTexts();
    // Besoknya tempatnya berganti.
    await pada(page, "2026-11-10", "12:30");
    await page.reload();
    await expect(kartu).toHaveCount(3);
    expect(await kartu.locator(".judul").allInnerTexts()).not.toEqual(siang);
    await expect(modul(page, "mx-makan").getByRole("link", { name: /^Lihat \d+ Tempat/ })).toHaveAttribute("href", "/makan");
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
    await expect(bab.first()).toContainText("Umur Batam Dihitung dari Surat untuk Raja Isa");
    await expect(bab.locator(".tahun")).toHaveText(["1829", "1896/1901", "1969", "1973", "1979"]);
    // Gambar tiap bab berbeda, termuat, dan tampil utuh 3:2.
    await bab.first().scrollIntoViewIfNeeded();
    for (const img of await bab.locator("img").all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
      const k = (await img.boundingBox())!;
      expect(k.width / k.height).toBeCloseTo(1.5, 1);
    }
    expect(new Set(await bab.locator("img").evaluateAll((a) => a.map((x) => x.getAttribute("src")))).size).toBe(5);
    // Tiap kartu menuju babnya sendiri, dan bab itu ada di halaman sejarah.
    const href = await bab.locator("a").evaluateAll((a) => a.map((x) => x.getAttribute("href") ?? ""));
    expect(new Set(href).size).toBe(5);
    await page.goto(href[3]);
    await expect(page.locator(`[id="${href[3].split("#")[1]}"]`)).toBeInViewport();
  });

  test("Hari Ini di Batam ringkas: empat angka, peta hanya di layar lebar", async ({ page }, info) => {
    await pada(page, "2026-11-09", "14:00");
    await page.goto("/");
    const kini = page.locator(".br-pertama.br-ringkas");
    await expect(kini.getByRole("heading", { level: 2, name: /Hari Ini di Batam/ })).toBeVisible();
    await expect(kini.locator("[data-peta-hari-ini]")).toHaveCount(info.project.name === "hp" ? 0 : 1);
    await expect(kini.locator("dl > div:visible")).toHaveCount(4);
    await expect(kini.locator('[data-baris="feri"]')).toBeVisible();
    // Layar lebar: hujan menjadi kalimat di atas peta, dan tempatnya di kotak angka diisi angin.
    await expect(kini.locator('[data-baris="hujan"]')).toHaveCount(1);
    await expect(kini.locator('dl [data-baris="hujan"]')).toHaveCount(info.project.name === "hp" ? 1 : 0);
    await expect(kini.locator('dl [data-baris="angin"]')).toHaveCount(info.project.name === "hp" ? 0 : 1);
  });

  test("data yang gagal disebut belum ada, bukan memuat terus", async ({ page }) => {
    await page.route("**/api/perairan", (r) => r.fulfill({ status: 503, json: {} }));
    await page.goto("/");
    const baris = page.locator('.br-ringkas [data-baris="gelombang"]');
    await expect(baris).toHaveAttribute("data-keadaan", "gagal");
    await expect(baris).toContainText("Belum ada");
    await expect(baris).toContainText("Data belum dapat dimuat");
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
      ["Terbaru", "/jurnal"],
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
      const { violations } = await new AxeBuilder({ page }).include("main").analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
