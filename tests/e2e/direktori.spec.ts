import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import tempat from "../../data/places.json" with { type: "json" };
import stats from "../../data/places_stats.json" with { type: "json" };
import koreksi from "../../data/koreksi-tempat-google.json" with { type: "json" };
import terbuka from "../../data/tempat-google.json" with { type: "json" };

// Statistik hanya menghitung data kurasi; tempat dari data Google Maps pemilik ditambahkan (11 Nov 2026).
// Kategori yang keliru sudah dikoreksi, dan kantor yang tercatat dua kali dihitung sekali (1 Jan 2027).
const KOREKSI = new Map((koreksi as { id: string; kategori?: string; ganda?: string }[]).map((k) => [k.id, k]));
const TERBUKA = (terbuka.tempat as { id: string; kategori: string; kecamatan: string }[])
  .filter((t) => !KOREKSI.get(t.id)?.ganda)
  .map((t) => ({ ...t, kategori: KOREKSI.get(t.id)?.kategori ?? t.kategori }));
const TOTAL = stats.total_tempat + TERBUKA.length;
const PER = (k: string) => (stats.per_kategori as Record<string, number>)[k] + TERBUKA.filter((t) => t.kategori === k).length;
const PER_KEC = (k: string) =>
  (stats.per_kecamatan as Record<string, number>)[k] + TERBUKA.filter((t) => t.kecamatan === k).length;

// Tes tidak boleh memanggil MSS atau BMKG. Stempel frame radar memakai waktu Singapura.
const SEKARANG_TS = () => {
  const d = new Date(Date.now() + 8 * 3600 * 1000 - 5 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
};

async function tiruApi(page: Page, hujanDi: string | null = null) {
  const ts = SEKARANG_TS();
  const kec = hujanDi
    ? [{ code: "21.71.99", name: hujanDi, kab: "Batam", land: 50, rain: 30, ringan: 30, sedang: 0, lebat: 0 }]
    : [];
  await page.route("**/api/frames", (r) =>
    r.fulfill({
      json: {
        frames: [{ ts, url: "", time: "12.00", date: "Selasa, 29 Desember" }],
        echo: hujanDi
          ? { near: true, within: true, ringan: 30, sedang: 0, lebat: 0, maxLevel: "ringan", kec, lastTs: ts }
          : null,
      },
    }),
  );
  await page.route("**/api/berita", (r) => r.fulfill({ status: 503, json: {} }));
  await page.route("**/api/radar-citra/**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/api/ofs-frame", (r) => r.fulfill({ json: { frames: [], nowIndex: 0 } }));
  await page.route("**/api/perairan", (r) => r.fulfill({ json: { warns: [] } }));
  await page.route("**/api/gempa", (r) => r.fulfill({ json: { status: "ok", diambil: "", gempa: [] } }));
  await page.route("**/api/peringatan-cuaca**", (r) =>
    r.fulfill({ json: { status: "ok", diambil: "", peringatan: [] } }),
  );
  await page.route("**/api/conditions", (r) => r.fulfill({ json: {} }));
  await page.route("**/api/prakiraan", (r) => r.fulfill({ status: 503, json: {} }));
}

test.beforeEach(async ({ page }) => {
  await tiruApi(page);
});

test.describe("beranda dan menu", () => {
  test("Layanan Warga terbuka dan menuju Direktori", async ({ page }) => {
    await page.goto("/info");
    await expect(page.getByRole("heading", { level: 1, name: "Layanan Warga" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Nomor Darurat" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/loket/i);
    await expect(page.getByRole("heading", { level: 2, name: "Menurut Kecamatan" })).toBeVisible();
    await expect(page.locator('a[href="/info/warga-baru"]')).toHaveCount(0);
    await page.locator('#isi a[href="/info/direktori"]').first().click();
    await expect(page).toHaveURL(/\/info\/direktori$/);
  });

  test("alamat pendek /darurat dialihkan", async ({ page }) => {
    await page.goto("/darurat");
    await expect(page).toHaveURL(/\/info\/darurat$/);
  });
});

test.describe("direktori", () => {
  test("jumlah total dan per kategori cocok dengan statistik", async ({ page }) => {
    await page.goto("/info/direktori");
    await expect(page.locator(".bch-lede")).toContainText(`Sebanyak ${TOTAL.toLocaleString("id-ID")} tempat di Batam tercatat, tanpa bayaran untuk masuk daftar.`);
    await expect(page.locator("[data-kategori]")).toHaveCount(21);
    await expect(page.locator('[data-kategori="kesehatan"]').locator("xpath=following-sibling::*[contains(@class,'jumlah')]")).toHaveText(PER("kesehatan").toLocaleString("id-ID"));
    // Dua kategori data digabung menjadi satu kategori tampilan.
    await expect(page.locator('[data-kategori="pemerintahan"]').locator("xpath=following-sibling::*[contains(@class,'jumlah')]")).toHaveText(
      (PER("pemerintahan") + PER("layanan_publik")).toLocaleString("id-ID"),
    );
    await expect(page.locator('[data-kategori="layanan_publik"]')).toHaveCount(0);
    await expect(page.locator('[data-kategori="pemerintahan"]')).toHaveText("Kantor dan Layanan Publik");
    await expect(page.locator("[data-jumlah]")).toHaveAttribute("data-jumlah", String(TOTAL));
  });

  test("pencarian menemukan tempat dan tersimpan di URL", async ({ page }) => {
    await page.goto("/info/direktori");
    await expect(page.locator("[data-jumlah]")).toHaveAttribute("data-jumlah", String(TOTAL));
    await page.getByLabel("Cari nama tempat, jenis, atau kecamatan").fill("mal pelayanan");
    await expect(page.getByRole("link", { name: "Mal Pelayanan Publik Kota Batam" })).toBeVisible();
    await expect(page).toHaveURL(/q=mal/);
    await page.reload();
    await expect(page.getByLabel("Cari Nama Tempat, Jenis, atau Kecamatan")).toHaveValue("mal pelayanan");
    await expect(page.getByRole("link", { name: "Mal Pelayanan Publik Kota Batam" })).toBeVisible();
  });

  test("saringan: kategori, kecamatan, buka sekarang, dan hapus saringan", async ({ page }) => {
    await page.goto("/info/direktori?kategori=kesehatan");
    await expect(page.locator("[data-jumlah]")).toHaveAttribute("data-jumlah", String(PER("kesehatan")));
    // Daftar kategori disembunyikan selama saringan aktif.
    await expect(page.locator("[data-kategori-grid]")).toHaveCount(0);
    await page.getByRole("button", { name: "Hapus Saringan" }).click();
    await expect(page.locator("[data-jumlah]")).toHaveAttribute("data-jumlah", String(TOTAL));
    await expect(page.locator("[data-kategori-grid]")).toBeVisible();
    await expect(page.getByLabel("Buka Sekarang")).toBeVisible();
    for (const lama of ["Subkategori", "Kelurahan", "Status data", "Lokasi di peta"]) {
      await expect(page.getByLabel(lama)).toHaveCount(0);
    }
    await page.locator('label:has-text("Kecamatan") select').first().selectOption("Galang");
    await expect(page.locator("[data-jumlah]")).toHaveAttribute(
      "data-jumlah",
      String(PER_KEC("Galang")),
    );
  });

  test("pencarian kosong memakai kalimat pedoman", async ({ page }) => {
    await page.goto("/info/direktori?q=zzzzzzzzzz");
    await expect(page.getByText(/Tidak ada hasil untuk .zzzzzzzzzz./)).toBeVisible();
  });

  test("halaman kategori: remah roti, judul, lede, dan saringan", async ({ page }) => {
    await page.goto("/info/direktori/keamanan-darurat");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Darurat dan Keamanan");
    await expect(page.locator(".bch-remah").first()).toHaveText("Layanan Warga / Direktori / Darurat dan Keamanan");
    await expect(page.locator(".bch-kicker")).toHaveCount(0);
    await expect(page.locator(".bch-lede")).toHaveText(
      `Polisi, pemadam kebakaran, dan SAR di Batam. Ada ${PER("keamanan_darurat")} tempat.`,
    );
    const saring = page.getByRole("navigation", { name: "Jenis" });
    await expect(saring.getByRole("link").first()).toContainText("Semua");
    await expect(page.getByLabel("Kecamatan")).toBeVisible();
  });

  test("daftar panjang dibuka bertahap", async ({ page }) => {
    await page.goto("/info/direktori/kesehatan");
    const baris = page.locator("#isi article.bch-baris");
    await expect(baris).toHaveCount(24);
    await page.getByRole("button", { name: /^Tampilkan 48 Tempat Lagi$/ }).click();
    await expect(baris).toHaveCount(72);
    // Daftar pendek tampil semua.
    await page.goto("/info/direktori/landmark");
    await expect(baris).toHaveCount(PER("landmark"));
    await expect(page.getByRole("button", { name: /^Tampilkan/ })).toHaveCount(0);
  });

  test("kategori gabungan: slug lama dialihkan", async ({ page }) => {
    await page.goto("/info/direktori/layanan-publik");
    await expect(page).toHaveURL(/\/info\/direktori\/pemerintahan$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kantor dan Layanan Publik");
    await page.goto("/info/direktori/layanan-publik/bpjs-kes");
    await expect(page).toHaveURL(/\/info\/direktori\/pemerintahan\/bpjs$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("BPJS");
  });

  test("alamat jenis lama dialihkan ke jenis gabungannya", async ({ page }) => {
    for (const [lama, baru] of [
      ["kesehatan/dokter-anak", "kesehatan/dokter"],
      ["kesehatan/dokter-gigi", "kesehatan/klinik-gigi"],
      ["jasa/kontraktor-hvac", "jasa/servis-elektronik"],
      ["jasa/warnet", "jasa"],
    ]) {
      await page.goto(`/info/direktori/${lama}`);
      expect(new URL(page.url()).pathname, lama).toBe(`/info/direktori/${baru}`);
    }
    expect((await page.goto("/info/direktori/jasa/tidak-ada"))?.status()).toBe(404);
  });

  test("pengalihan mengirim satu alamat tujuan sejak dibuka pertama kali", async ({ request }) => {
    for (const a of [
      "direktori/jasa/warnet",
      "direktori/jasa/kontraktor-hvac",
      "direktori/kesehatan/rs-tipe-b",
      "direktori/layanan-publik",
      "direktori/layanan-publik/bpjs-kes",
      "tempat/gm-d79fb9cb2c",
      "tempat/gm-6f6089e7f4",
    ]) {
      const r = await request.get(`/info/${a}`, { maxRedirects: 0 });
      expect(r.status(), a).toBe(308);
      expect(r.headersArray().filter((h) => h.name.toLowerCase() === "location"), a).toHaveLength(1);
    }
  });

  test("jenis usaha sedikit, jelas, dan tidak ada alamat di antaranya", async ({ page }) => {
    await page.goto("/info/direktori/jasa");
    const nama = await page.getByRole("navigation", { name: "Jenis" }).locator("a .nama").allInnerTexts();
    const semua = await page.getByRole("navigation", { name: "Jenis" }).locator("a .nama").evaluateAll((e) => e.map((x) => x.textContent ?? ""));
    expect(semua.length).toBeLessThanOrEqual(17);
    expect(semua).toContain("Bengkel dan Cuci Kendaraan");
    for (const n of [...nama, ...semua]) expect(n).not.toMatch(/\d|blok|komp/i);
  });

  test("cari, kecamatan, dan jenis bekerja bersama, dan bisa dibagikan lewat alamatnya", async ({ page }) => {
    await page.goto("/info/direktori/jasa");
    const jumlah = page.locator("[data-jumlah-kategori]");
    const angka = async () => Number(await jumlah.getAttribute("data-jumlah-kategori"));
    await expect(page.getByRole("button", { name: /^Tampilkan/ })).toBeEnabled();
    const semua = await angka();
    await page.getByLabel("Kecamatan").selectOption("Nongsa");
    await expect(page).toHaveURL(/\?kecamatan=Nongsa$/);
    await expect.poll(angka).toBeLessThan(semua);
    const nongsa = await angka();
    await page.getByRole("navigation", { name: "Jenis" }).getByRole("link", { name: /^Bengkel/ }).click();
    await expect(page).toHaveURL(/\/jasa\/bengkel\?kecamatan=Nongsa$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bengkel dan Cuci Kendaraan");
    await expect.poll(angka).toBeLessThan(nongsa);
    await expect(page.locator("#isi article.bch-baris .meta").first()).toContainText("Nongsa");

    await page.getByLabel("Cari di Jasa").fill("zzzzzz");
    await expect(page.getByText("Tidak ada yang cocok.")).toBeVisible();
    await page.getByRole("button", { name: "Hapus Saringan" }).click();
    await expect(page).toHaveURL(/\/jasa\/bengkel$/);
    await expect.poll(angka).toBeGreaterThan(nongsa);

    await page.goto("/info/direktori/jasa?q=ahass&kecamatan=Batam+Kota");
    await expect(page.getByLabel("Cari di Jasa")).toHaveValue("ahass");
    await expect(page.locator("#isi article.bch-baris h3").first()).toContainText(/ahass/i);
    await expect.poll(angka).toBeLessThan(40);
  });

  test("ponsel: jenis diringkas, dan peta baru dimuat saat dipilih", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/info/direktori/jasa");
    const jenis = page.getByRole("navigation", { name: "Jenis" });
    await expect(jenis.getByRole("link").filter({ visible: true })).toHaveCount(5);
    await jenis.getByRole("button", { name: /Jenis Lain$/ }).click();
    await expect(jenis.getByRole("link").filter({ visible: true })).toHaveCount(17);
    await expect(page.locator(".maplibregl-canvas")).toHaveCount(0);
    await page.getByRole("button", { name: "Peta", exact: true }).click();
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    await expect(page.locator("#isi article.bch-baris").first()).toBeHidden();
    await page.getByRole("button", { name: "Daftar", exact: true }).click();
    await expect(page.locator("#isi article.bch-baris").first()).toBeVisible();
  });

  test("kantor yang dulu tercatat dua kali menuju satu halaman", async ({ page }) => {
    await page.goto("/info/tempat/gm-6f6089e7f4");
    await expect(page).toHaveURL(/\/info\/tempat\/pkm-batuaji$/);
  });

  test("angka pembanding tampil tanpa sumber", async ({ page }) => {
    await page.goto("/info/direktori/kesehatan");
    await expect(page.locator(".bch-kelengkapan")).toContainText("831");
    await expect(page.locator(".bch-kelengkapan")).not.toContainText("Sumber");
  });

  test("nama dari OpenStreetMap yang belum ada di direktori ditulis terpisah, tanpa tautan", async ({ page }) => {
    await page.goto("/info/direktori/kesehatan/klinik");
    const osm = page.locator("[data-daftar-osm]");
    await expect(osm).toContainText("OpenStreetMap");
    await expect(osm).toContainText("di luar hitungan direktori");
    expect(await osm.locator("li").count()).toBeGreaterThan(3);
    await expect(osm.locator("a")).toHaveCount(0);
  });

  test("kartu dan daftar bebas catatan kerja", async ({ page }) => {
    for (const h of ["/info/direktori/kesehatan", "/info/direktori/pertanahan-hukum", "/info/direktori/pemerintahan"]) {
      await page.goto(h);
      await expect(page.locator("main")).not.toContainText(
        /Belum dicek ulang|Lokasi belum diisi|Perlu cek ulang|\bBeta\b|Sumber angka|Kecamatan belum diketahui/i,
      );
    }
  });

  test("kategori dan tempat yang tidak ada 404", async ({ page }) => {
    expect((await page.goto("/info/direktori/tidak-ada"))?.status()).toBe(404);
    expect((await page.goto("/info/tempat/tidak-ada"))?.status()).toBe(404);
  });

  test("kuliner tidak menampilkan rating", async ({ page }) => {
    await page.goto("/info/direktori/kuliner");
    const teks = await page.locator("main").innerText();
    expect(teks).not.toMatch(/rating|ulasan|\d[.,]\d\s*★/i);
  });
});

test.describe("kartu tempat", () => {
  test("kartu lengkap dengan koordinat terverifikasi", async ({ page }) => {
    await page.goto("/info/tempat/mpp-batam");
    const kartu = page.locator("#isi .bch-page");
    await expect(kartu.getByRole("heading", { level: 1 })).toHaveText("Mal Pelayanan Publik Kota Batam");
    await expect(kartu).not.toContainText(/dicek|sumber/i);
    await expect(page.locator("main")).not.toContainText("Sumber");
    await expect(page.getByRole("link", { name: "Petunjuk Arah" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Bagikan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Laporkan data yang salah" })).toHaveAttribute(
      "href",
      "/koreksi?tempat=mpp-batam",
    );
  });

  test("tempat tanpa koordinat: tanpa tombol peta dan tanpa teks pengganti", async ({ page }) => {
    await page.goto("/info/tempat/ppat-yulianti");
    await expect(page.locator("main")).not.toContainText(/menebak|Lokasi belum diisi/);
    await expect(page.getByRole("link", { name: "Lihat di Peta" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Petunjuk Arah" })).toBeVisible();
  });

  test("PPAT tanpa label Beta, dengan satu kalimat pengingat", async ({ page }) => {
    await page.goto("/info/tempat/ppat-yulianti");
    await expect(page.locator("main")).not.toContainText("Beta");
    await expect(page.getByText("Pastikan status praktiknya sebelum memakai jasanya.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Cek status" })).toHaveCount(0);
  });

  test("tempat yang hanya punya nama tidak punya halaman, cukup baris di daftar", async ({ page }) => {
    await page.goto("/info/tempat/pura-sekupang");
    await expect(page).toHaveURL(/\/info\/direktori\?q=Pura/);
    const baris = page.locator("#isi li").filter({ hasText: "Pura Sekupang" });
    await expect(baris).toBeVisible();
    await expect(baris.getByRole("link")).toHaveCount(0);
  });

  test("kampung tua hanya kartu minimal", async ({ page }) => {
    await page.goto("/info/direktori/kampung-tua");
    const href = await page.locator("#isi article.bch-baris a[href^='/info/tempat/']").first().getAttribute("href");
    await page.goto(href as string);
    const teks = await page.locator("#isi .bch-page").innerText();
    expect(teks).toContain("tanpa batas, luas, dan status lahan");
    expect(page.url()).toContain("/info/tempat/");
  });

  test("gambar OG tiap tempat ada", async ({ page, request }) => {
    await page.goto("/info/tempat/mpp-batam");
    const url = await page.locator('meta[property="og:image"]').getAttribute("content");
    const res = await request.get(new URL(url as string).pathname);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/jpeg");
  });

  test("hujan di kecamatan muncul hanya kalau radar melihat hujan", async ({ page }) => {
    await page.goto("/info/tempat/mpp-batam");
    await expect(page.locator("[data-hujan-kecamatan]")).toHaveCount(0);
    await page.unrouteAll();
    await tiruApi(page, "Batam Kota");
    await page.goto("/info/tempat/mpp-batam");
    await expect(page.locator("[data-hujan-kecamatan]")).toContainText("Hujan ringan di Kecamatan Batam Kota.");
    await expect(page.locator("[data-hujan-kecamatan]")).toContainText("Perkiraan radar");
    await expect(page.locator("[data-hujan-kecamatan]")).not.toContainText("MSS");
  });
});

test.describe("panduan", () => {
  test("nomor darurat sesuai pedoman, tanpa catatan dan tanpa peta", async ({ page }) => {
    await page.goto("/info/darurat");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nomor Darurat");
    await expect(page.locator(".bch-lede")).toHaveText("Dalam keadaan darurat, hubungi 112.");
    for (const n of ["112", "110", "113", "115", "119"]) {
      await expect(page.locator(".bch-nomor", { hasText: new RegExp(`^${n}$`) })).toHaveAttribute("href", `tel:${n}`);
    }
    await expect(page.locator(".bch-nomor-daftar h2")).toHaveText([
      "Panggilan Darurat",
      "Polisi",
      "Pemadam Kebakaran",
      "SAR",
      "Ambulans",
    ]);
    await expect(page.getByRole("heading", { name: "Pos Pemadam Kebakaran" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Layanan Pengaduan" })).toBeVisible();
    await expect(page.locator("[data-tabel-pengaduan] thead th")).toHaveText(["Layanan", "Telepon"]);
    await expect(page.locator("main")).not.toContainText(/bukan situs resmi|BMKG|belum kami verifikasi|damkarbatam/);
    await expect(page.locator('main a[href*=".go.id"]')).toHaveCount(0);
    await expect(page.locator(".peta")).toHaveCount(0);
  });

  test("urusan tanah: delapan baris, lima langkah, bebas catatan kerja dan tautan situs pemerintah", async ({ page }) => {
    await page.goto("/info/urusan-tanah");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Urusan Tanah dan Rumah");
    await expect(page.getByRole("heading", { name: "Keperluan yang Paling Sering Diurus" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Urutan Jual Beli Rumah" })).toBeVisible();
    await expect(page.locator("[data-tabel-tanah] tbody tr")).toHaveCount(8);
    await expect(page.locator("[data-tabel-tanah] thead th")).toHaveText(["Keperluan", "Tempat Mengurus", "Catatan"]);
    await expect(page.locator("[data-langkah-jual-beli] li")).toHaveCount(5);
    await expect(page.locator("[data-catatan-hukum]")).toHaveText("Halaman ini adalah panduan umum, bukan nasihat hukum.");
    await expect(page.locator("main")).not.toContainText(/riset|Beta|go\.id|wajib dicek/);
    await expect(page.locator('main a[href*=".go.id"]')).toHaveCount(0);
  });

  test("bantuan hukum: urutan bagian sesuai pedoman, tanpa Beta", async ({ page }) => {
    await page.goto("/info/bantuan-hukum");
    const judul = await page.locator("main h2").allTextContents();
    expect(judul.slice(0, 4)).toEqual([
      "Pos Bantuan Hukum di Pengadilan",
      "Lembaga Bantuan Hukum",
      "Organisasi Advokat",
      "PPAT dan Notaris",
    ]);
    await expect(page.locator("#profesi")).toContainText(
      "Daftar ini belum lengkap. Pastikan status praktiknya sebelum memakai jasanya.",
    );
    await expect(page.locator("#profesi article.bch-baris").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/Beta|Cek status|go\.id|belum kami cek/);
    await expect(page.locator("[data-catatan-hukum]")).toHaveText("Halaman ini adalah panduan umum, bukan nasihat hukum.");
  });

  test("jasa dokumen: judul dan lede sesuai pedoman", async ({ page }) => {
    await page.goto("/info/jasa-dokumen");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jasa Dokumen dan Usaha");
    await expect(page.locator(".bch-lede")).toHaveText(
      "Cari konsultan pajak, penilai properti, dan layanan izin usaha di Batam.",
    );
    await expect(page.locator("main")).not.toContainText(/go\.id|riset|belum memverifikasi/);
  });

  test("halaman kecamatan: lede sesuai pedoman, bagian kosong disembunyikan", async ({ page }) => {
    await page.goto("/info/kecamatan/batam-kota");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kecamatan Batam Kota");
    await expect(page.locator(".bch-lede")).toHaveText(
      `Ada ${PER_KEC("Batam Kota")} tempat tercatat.`,
    );
    await expect(page.locator("main")).not.toContainText("Belum ada data");
  });

  test("kecamatan pulau menjelaskan soal PPAT", async ({ page }) => {
    await page.goto("/info/kecamatan/galang");
    await expect(page.getByText("PPAT terdekat ada di Batam Kota atau Lubuk Baja")).toBeVisible();
    await page.goto("/info/kecamatan/batam-kota");
    await expect(page.getByText("PPAT terdekat")).toHaveCount(0);
  });

  test("privasi dan syarat tanpa label draf", async ({ page }) => {
    // PEDOMAN: label "draf" tidak ditampilkan di halaman publik.
    for (const h of ["/privasi", "/syarat"]) {
      await page.goto(h);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("main")).not.toContainText(/Draf, belum ditinjau/);
    }
  });
});

test.describe("pin di peta beranda", () => {
  const pinTampil = async (page: Page) => Number(await page.locator(".br-tempat").getAttribute("data-pin-tampil"));
  // Peta beranda terbuka sendiri saat pembaca mendekatinya (pemilik, 30 Des 2026). ?tempat= langsung membukanya.
  const tungguPin = async (page: Page) => {
    if (!page.url().includes("tempat=")) await page.locator(".mx-tempat").scrollIntoViewIfNeeded();
    await expect(page.locator(".br-tempat")).toHaveAttribute("data-pin-tampil", /^\d+$/, { timeout: 30_000 });
  };

  const catatUnduhanPeta = (page: Page) => {
    const berat: string[] = [];
    page.on("request", (r) => {
      if (/\/info\/direktori\/pin\.json|\/tiles\/|\/glyphs\//.test(r.url())) berat.push(r.url());
    });
    return berat;
  };

  test("peta dan pin tidak diunduh di puncak beranda, lalu terbuka sendiri saat digulir mendekat", async ({ page }) => {
    const berat = catatUnduhanPeta(page);
    await page.goto("/");
    await page.waitForTimeout(1500);
    expect(berat).toEqual([]);
    await expect(page.getByRole("button", { name: "Tampilkan Peta Tempat" })).toHaveCount(0);
    await tungguPin(page);
    expect(berat.some((u) => u.includes("pin.json"))).toBe(true);
  });

  test("peramban hemat data: peta menunggu tombol, walau halaman digulir sampai bawah", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true }));
    const berat = catatUnduhanPeta(page);
    await page.goto("/");
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    expect(berat).toEqual([]);
    await page.getByRole("button", { name: "Tampilkan Peta Tempat" }).click();
    await tungguPin(page);
    expect(berat.some((u) => u.includes("pin.json"))).toBe(true);
  });

  test("daftar jenis tempat: hapus semua, pilih satu, buka rinciannya, pilih semua", async ({ page }, info) => {
    await page.goto("/");
    await tungguPin(page);
    const semua = await pinTampil(page);
    expect(semua).toBeGreaterThan(0);
    const ponsel = info.project.name === "hp";
    const buka = page.getByRole("button", { name: /^Jenis Tempat/ });
    if (ponsel) {
      await expect(buka).toContainText("Semua");
      await buka.click();
    }
    const daftar = page.getByRole("group", { name: "Jenis tempat" });
    await daftar.getByRole("button", { name: "Hapus Semua" }).click();
    await expect.poll(() => pinTampil(page)).toBe(0);
    await expect(page.locator(".br-keadaan")).toHaveText("Belum ada jenis tempat yang dipilih");

    const ibadah = daftar.getByRole("checkbox", { name: /^Ibadah/ });
    await ibadah.check();
    await expect.poll(() => pinTampil(page)).toBeGreaterThan(0);
    const sekelompok = await pinTampil(page);
    expect(sekelompok).toBeLessThan(semua);

    await daftar.getByRole("button", { name: "Rincian Ibadah" }).click();
    await daftar.getByRole("checkbox", { name: /^Gereja/ }).uncheck();
    await expect.poll(() => pinTampil(page)).toBeLessThan(sekelompok);
    await expect(ibadah).toHaveJSProperty("indeterminate", true);

    await daftar.getByRole("button", { name: "Pilih Semua" }).click();
    await expect.poll(() => pinTampil(page)).toBe(semua);
    if (ponsel) {
      await daftar.getByRole("button", { name: "Selesai" }).click();
      await expect(daftar).toBeHidden();
    }
  });

  test("yang dihapus sendiri tetap kosong setelah lapisan hujan dimatikan", async ({ page }, info) => {
    await page.goto("/");
    await tungguPin(page);
    if (info.project.name === "hp") await page.getByRole("button", { name: /^Jenis Tempat/ }).click();
    await page.getByRole("button", { name: "Hapus Semua" }).click();
    const hujan = page.getByRole("button", { name: "Radar Hujan" });
    await hujan.click();
    await hujan.click();
    await expect(hujan).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => pinTampil(page)).toBe(0);
  });

  test("yang tidak ada di peta bisa dicari di seluruh situs", async ({ page }) => {
    await page.goto("/");
    await tungguPin(page);
    await page.getByLabel("Cari tempat atau kecamatan").fill("potong rambut");
    await page.getByRole("link", { name: "Cari “potong rambut” di seluruh situs" }).click();
    await expect(page).toHaveURL(/\/cari\?q=potong/);
    await expect(page.locator(".bch-cari-hasil")).toContainText("Salon dan Pangkas Rambut");
  });

  test("hujan, gelombang, dan CCTV: titik tempat menyingkir, lalu kembali", async ({ page }) => {
    await page.goto("/");
    await tungguPin(page);
    const semua = await pinTampil(page);
    for (const nama of ["Radar Hujan", "Tinggi Gelombang", "Kamera CCTV"]) {
      const tombol = page.getByRole("button", { name: nama });
      await expect(tombol).toHaveAttribute("aria-pressed", "false");
      await tombol.click();
      await expect(tombol).toHaveAttribute("aria-pressed", "true");
      await expect.poll(() => pinTampil(page)).toBe(0);
      await tombol.click();
      await expect.poll(() => pinTampil(page)).toBe(semua);
    }
  });

  test("pilihan satelit memuat citra dan menulis kreditnya; peta biasa tidak memintanya", async ({ page }) => {
    const citra: string[] = [];
    await page.route("https://tiles.maps.eox.at/**", (r) => {
      citra.push(r.request().url());
      return r.abort();
    });
    await page.goto("/");
    await tungguPin(page);
    const pilihan = page.getByRole("group", { name: "Pilihan peta" });
    await expect(pilihan.getByRole("button", { name: "Peta", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(citra).toEqual([]);
    await pilihan.getByRole("button", { name: "Satelit dan Nama" }).click();
    await expect.poll(() => citra.length).toBeGreaterThan(0);
    await expect(page.getByRole("link", { name: /EOxCloudless/ })).toBeVisible();
    await pilihan.getByRole("button", { name: "Peta", exact: true }).click();
    await expect(page.getByRole("link", { name: /EOxCloudless/ })).toHaveCount(0);
  });

  test("layar penuh menutupi halaman, Esc mengembalikannya", async ({ page }) => {
    await page.goto("/");
    await tungguPin(page);
    await page.getByRole("button", { name: "Layar penuh" }).click();
    const kotak = await page.locator(".br-tempat").boundingBox();
    const layar = page.viewportSize()!;
    expect(kotak).toMatchObject({ x: 0, y: 0, height: layar.height });
    await page.keyboard.press("Escape");
    await expect(page.locator(".br-tempat[data-penuh]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Layar penuh" })).toBeVisible();
  });

  test("tautan ?tempat= membuka kartu, tutup menghapus parameter", async ({ page }) => {
    await page.goto("/?tempat=masjid-agung-raja-hamidah");
    await tungguPin(page);
    const kartu = page.getByRole("complementary", { name: /Kartu/ });
    await expect(kartu).toBeVisible();
    await expect(kartu.getByRole("link", { name: "Buka Kartu Lengkap" })).toHaveAttribute(
      "href",
      "/info/tempat/masjid-agung-raja-hamidah",
    );
    await page.getByRole("button", { name: "Tutup kartu" }).click();
    await expect(kartu).toHaveCount(0);
    expect(page.url()).not.toContain("tempat=");
  });

  test("?tempat= tanpa koordinat tidak membuka apa pun", async ({ page }) => {
    await page.goto("/?tempat=ppat-yulianti");
    await tungguPin(page);
    await expect(page.getByRole("complementary", { name: /Kartu/ })).toHaveCount(0);
  });

  test("cari tempat membuka kartunya", async ({ page }) => {
    await page.goto("/");
    await tungguPin(page);
    const cari = page.getByLabel("Cari tempat atau kecamatan");
    const kartu = page.getByRole("complementary", { name: /Kartu Masjid Agung Raja Hamidah/ });
    await cari.fill("masjid agung raja");
    await page.getByRole("button", { name: /Masjid Agung Raja Hamidah/ }).click();
    await expect(kartu).toBeVisible();
    await expect(kartu.getByRole("link", { name: "Petunjuk Arah" })).toHaveAttribute("href", /google\.com\/maps\/dir/);
    // Enter memilih hasil teratas dan kartunya tidak ikut tertutup.
    await page.getByRole("button", { name: "Tutup kartu" }).click();
    await cari.fill("masjid agung raja");
    await cari.press("Enter");
    await expect(kartu).toBeVisible();
    expect(page.url()).toContain("tempat=masjid-agung-raja-hamidah");
  });

  test("di sekitar saya: di luar Batam dikatakan terus terang", async ({ page, context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: -6.2, longitude: 106.8 });
    await page.goto("/");
    await tungguPin(page);
    await page.getByRole("button", { name: "Di Sekitar Saya" }).click();
    await expect(page.locator(".br-pesan")).toContainText("di luar peta Batam");
    await context.setGeolocation({ latitude: 1.13, longitude: 104.05 });
    await page.getByRole("button", { name: "Di Sekitar Saya" }).click();
    await expect(page.locator(".br-pesan")).toContainText("tidak dikirim ke mana pun");
  });

  test("ada jalan ke daftar direktori lewat papan ketik", async ({ page }) => {
    // Sejak beranda media (9 Des 2026) jalannya lewat ubin Layanan Warga di Jelajahi Batam, lalu daftar kategori di /info.
    await page.goto("/");
    const layanan = page.locator('section[aria-labelledby="mx-jelajahi"] a[href="/info"]');
    await layanan.focus();
    await expect(layanan).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/info$/);
    await expect(page.locator('#isi a[href^="/info/direktori/"]').first()).toBeVisible();
  });
});

test.describe("widget silang", () => {
  test("Makan menampilkan hujan di kecamatannya", async ({ page }) => {
    const p = (tempat as { id: string; kategori: string; kecamatan: string | null }[]).find(
      (x) => x.kategori === "kuliner" && x.kecamatan,
    );
    await page.unrouteAll();
    await tiruApi(page, p?.kecamatan as string);
    await page.goto(`/makan/tempat/${p?.id}`);
    await expect(page.locator("[data-hujan-kecamatan]")).toContainText(`di Kecamatan ${p?.kecamatan}`);
  });
});

test.describe("aksesibilitas", () => {
  for (const tema of ["light", "dark"] as const) {
    for (const h of [
      "/info",
      "/info/direktori",
      "/info/direktori/pertanahan-hukum",
      "/info/direktori/jasa",
      "/info/direktori/kesehatan/klinik-gigi",
      "/info/tempat/mpp-batam",
      "/info/kecamatan/galang",
      "/info/darurat",
      "/info/urusan-tanah",
      "/info/bantuan-hukum",
      "/info/jasa-dokumen",
      "/info/warga-baru",
      "/koreksi",
      "/privasi",
    ]) {
      test(`${h} (${tema}) tanpa pelanggaran axe`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: tema });
        await page.goto(h);
        await expect(page.locator("main")).toBeVisible();
        const hasil = await new AxeBuilder({ page }).analyze();
        expect(hasil.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
      });
    }
  }

  test("tidak ada scroll horizontal di HP", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const h of ["/info/direktori", "/info/direktori/jasa", "/info/direktori/kesehatan", "/info/urusan-tanah", "/info/darurat", "/info/tempat/mpp-batam"]) {
      await page.goto(h);
      const lebih = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(lebih, h).toBeLessThanOrEqual(0);
    }
  });
});
