import { expect, test } from "@playwright/test";

// PEDOMAN butir 42. Semua dibaca dari HTML server, karena itu yang pertama kali dilihat mesin pencari.
const JUDUL: [string, string][] = [
  ["/cuaca/hujan", "Radar Hujan Batam Hari Ini · Barelang.co"],
  ["/cuaca/gelombang", "Tinggi Gelombang Laut Batam Hari Ini · Barelang.co"],
  ["/cctv", "CCTV Batam: 28 Kamera Lalu Lintas · Barelang.co"],
  ["/jalan/trans-batam", "Rute Trans Batam: Koridor, Halte, dan Tarif · Barelang.co"],
  ["/jalan/feri", "Jadwal Feri Batam ke Singapura dan Johor · Barelang.co"],
  ["/makan", "Tempat Makan di Batam · Barelang.co"],
  ["/makan/hidangan/seafood", "Seafood · Tempat Makan Batam · Barelang.co"],
  ["/info/direktori/kesehatan/apotek", "Apotek di Batam · Barelang.co"],
];

const isi = (html: string, pola: RegExp) => html.match(pola)?.[1] ?? null;

for (const [alamat, judul] of JUDUL) {
  test(`${alamat} berjudul, beralamat utama, dan ber-h1 dari server`, async ({ request }) => {
    const html = await (await request.get(`${alamat}?asal=bagikan`)).text();
    expect(isi(html, /<title>(.*?)<\/title>/)).toBe(judul);
    expect(new URL(isi(html, /<link rel="canonical" href="([^"]+)"/) ?? "http://tidak.ada/").pathname).toBe(alamat);
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  });
}

test("beranda punya satu h1 bernama kota dan alamat utamanya tanpa kueri", async ({ request }) => {
  const html = await (await request.get("/?tempat=x")).text();
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  expect((isi(html, /<h1[^>]*>(.*?)<\/h1>/s) ?? "").replace(/<!-- -->/g, "")).toContain("Informasi Kota Batam");
  const utama = new URL(isi(html, /<link rel="canonical" href="([^"]+)"/) ?? "http://tidak.ada/x");
  expect(utama.pathname + utama.search).toBe("/");
});

test("halaman peta sudah berisi sebelum petanya dimuat", async ({ request }) => {
  const teks = async (a: string) => (await (await request.get(a)).text()).replace(/<script[\s\S]*?<\/script>/g, "");
  const [cctv, hujan, ombak] = await Promise.all(["/cctv", "/cuaca/hujan", "/cuaca/gelombang"].map(teks));
  expect(cctv).toContain("Simpang Kuda");
  expect(cctv).toContain("Pelabuhan Punggur");
  expect(hujan).toContain("Lubuk Baja");
  expect(hujan).toContain("Belakang Padang");
  expect(ombak).toContain("Berisiko bagi kapal feri");
});

test("sitemap hanya memuat halaman yang kuat", async ({ request }) => {
  const peta = await (await request.get("/sitemap.xml")).text();
  const alamat = [...peta.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(alamat.length).toBeLessThan(4000);
  expect(alamat.filter((a) => a.startsWith("/info/tempat/gm-"))).toEqual([]);
  expect(alamat).not.toContain("/makan/simpanan");
  for (const a of ["/cuaca/hujan", "/cctv", "/info/direktori/kesehatan/apotek", "/cerita/kampung-tua/kt-nongsa-pantai"]) expect(alamat).toContain(a);
});

test("tempat dari data terbuka tetap bisa dibuka tetapi tidak diindeks", async ({ request }) => {
  const r = await request.get("/info/tempat/gm-c39354550a");
  expect(r.status()).toBe(200);
  expect(await r.text()).toMatch(/<meta name="robots" content="noindex, follow"/);
});

test("Things to Do menandai acaranya", async ({ request }) => {
  const html = await (await request.get("/things-to-do")).text();
  const blok = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const acara = blok.flatMap((b) => b["@graph"] ?? [b]).filter((x) => x["@type"] === "Event");
  expect(acara.length).toBeGreaterThan(0);
  for (const a of acara) {
    expect(a.startDate).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(a.location.address.addressLocality).toBe("Batam");
  }
});
