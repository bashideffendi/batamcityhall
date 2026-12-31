import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cariDi, halamanSitus, menuCocok } from "@/features/cari/cocok";
import { placeSchema, statsSchema } from "@/lib/data/schema";
import { KATA_TUGAS_EN, kaidahJudul } from "@/lib/judul";
import { LIPUTAN } from "@/lib/rubrik";
import { BAGIAN, bagianDiAlamat, MENU, MENU_INFO, MENU_RUBRIK, menuDiAlamat, submenuDi } from "@/lib/site";

const baca = (p: string): unknown => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));

describe("menu", () => {
  it("info kota di baris atas, rubrik di sebelah logo (pemilik, 30 Des 2026)", () => {
    expect(MENU_INFO.map((m) => m.nama)).toEqual([
      "Cuaca",
      "CCTV",
      "Transportasi",
      "Tempat Makan",
      "Things to Do",
      "Komunitas",
      "Layanan Warga",
      "Sejarah Batam",
      "Kampung Tua",
      "Nama Jalan",
      "Budaya Melayu",
    ]);
    expect(MENU_RUBRIK.map((m) => m.nama)).toEqual(["Berita", "Liputan", "Opini", "Infografik", "Dataset"]);
    expect(MENU_RUBRIK.find((m) => m.id === "liputan")?.isi.map((s) => s.label)).toEqual([
      "Semua Liputan",
      "Batam Arus Bawah",
      "Sejarah",
      "Asal-Usul",
      "Ekonomi & Bisnis",
      "Teknologi",
      "Otomotif",
      "Olahraga",
      "Kuliner",
      "Seni & Budaya",
      "Musik & Film",
    ]);
  });

  it("semua halaman bagian ada di menu, masing-masing sekali, kecuali Tentang Batam, Kamus, dan Tulisan Terbaru", () => {
    const bagian = BAGIAN.flatMap((b) => [b.href, ...b.isi.map((s) => s.href)]);
    const menu = MENU.flatMap((m) => m.isi.map((s) => s.href));
    expect(new Set(menu).size).toBe(menu.length);
    expect([...new Set(bagian)].filter((h) => !menu.includes(h)).sort()).toEqual(["/cerita", "/cerita/kamus", "/jurnal"]);
  });

  it("setiap alamat di menu punya halaman", () => {
    for (const s of MENU.flatMap((m) => m.isi)) {
      const ruas = s.href.split("/").filter(Boolean);
      // Semua rubrik Liputan memakai satu berkas.
      if (ruas[0] === "liputan" && ruas[1]) ruas[1] = LIPUTAN.some((r) => r.id === ruas[1]) ? "[rubrik]" : ruas[1];
      expect(existsSync(join(process.cwd(), "app", ...ruas, "page.tsx")), s.href).toBe(true);
    }
  });

  it("alamat menunjuk kelompok dan butir yang benar", () => {
    const di = (p: string) => {
      const x = menuDiAlamat(p);
      return x && [x.menu.id, x.href];
    };
    expect(di("/cuaca/hujan")).toEqual(["cuaca", "/cuaca/hujan"]);
    expect(di("/jalan/feri/panduan")).toEqual(["transportasi", "/jalan/feri/panduan"]);
    expect(di("/makan/tempat/golden-prawn")).toEqual(["makanan", "/makan"]);
    expect(di("/kartu-pos")).toEqual(["kegiatan", "/kartu-pos"]);
    expect(di("/cerita/sejarah")).toEqual(["sejarah", "/cerita/sejarah"]);
    expect(di("/cerita/kampung-tua/nongsa-pantai")).toEqual(["kampung-tua", "/cerita/kampung-tua"]);
    expect(di("/cerita/kamus")).toBeUndefined();
    expect(di("/liputan/asal-usul")).toEqual(["liputan", "/liputan/asal-usul"]);
    expect(di("/cerita/angka")).toEqual(["infografik", "/cerita/angka"]);
    expect(di("/dataset/tema/penduduk")).toEqual(["dataset", "/dataset"]);
    expect(di("/berita")).toEqual(["berita", "/berita"]);
    expect(di("/liputan/kuliner")).toEqual(["liputan", "/liputan/kuliner"]);
    expect(di("/info/darurat")).toEqual(["layanan", "/info/darurat"]);
    expect(di("/makanan-lain")).toBeUndefined();
    expect(di("/")).toBeUndefined();
  });

  it("submenu hanya di menu yang punya lebih dari satu halaman", () => {
    for (const p of ["/berita", "/opini", "/cctv", "/komunitas", "/dataset", "/cerita/budaya", "/"]) expect(submenuDi(p), p).toBeUndefined();
    expect(submenuDi("/liputan/otomotif")?.isi.length).toBe(11);
  });

  it("urutan bagian sesuai keputusan pemilik", () => {
    // Urutan menurut keperluan pembaca (9 Nov 2026). Info Loker hanya ada saat formulir aktif, termasuk di tes.
    expect(BAGIAN.map((b) => b.nama)).toEqual([
      "Cuaca",
      "CCTV",
      "Transportasi",
      "Layanan Warga",
      "Tempat Makan",
      "Things to Do",
      "Berita",
      "Tulisan Terbaru",
      "Infografik",
      "Dataset",
      "Tentang Batam",
      "Komunitas",
      "Tukang Langganan",
      "Info Loker",
    ]);
  });

  it("setiap nama menu dan submenu memakai Title Case", () => {
    for (const b of BAGIAN) {
      // Things to Do nama berbahasa Inggris, jadi "to" kecil.
      expect(kaidahJudul(b.nama, b.id === "kegiatan" ? KATA_TUGAS_EN : undefined), b.nama).toBe(b.nama);
      for (const s of b.isi) expect(kaidahJudul(s.label), s.label).toBe(s.label);
    }
  });

  it("peta transportasi di ujung submenu, tidak di antara Trans Batam dan Feri", () => {
    const isi = BAGIAN.find((b) => b.id === "transportasi")?.isi.map((s) => s.label) ?? [];
    expect(isi.slice(0, 3)).toEqual(expect.arrayContaining(["Trans Batam", "Feri"]));
    expect(isi.indexOf("Feri") - isi.indexOf("Trans Batam")).toBe(1);
    expect(isi.at(-1)).toBe("Peta Transportasi");
  });

  it("alamat menunjuk bagian yang benar", () => {
    expect(bagianDiAlamat("/cuaca/hujan")?.id).toBe("cuaca");
    expect(bagianDiAlamat("/cctv")?.id).toBe("cctv");
    expect(bagianDiAlamat("/kartu-pos")?.id).toBe("kegiatan");
    expect(bagianDiAlamat("/jalan/feri/panduan")?.id).toBe("transportasi");
    expect(bagianDiAlamat("/makanan-lain")).toBeUndefined();
    expect(bagianDiAlamat("/")).toBeUndefined();
  });
});

describe("pencarian situs", () => {
  const halaman = halamanSitus(BAGIAN);

  it("menemukan halaman dan tidak peka huruf besar", () => {
    expect(cariDi(halaman, "TRANS BATAM", (h) => [h.nama, h.bagian])[0].href).toBe("/jalan/trans-batam");
    expect(cariDi(halaman, "nomor darurat", (h) => [h.nama, h.bagian])[0].href).toBe("/info/darurat");
  });

  it("semua kata harus ada, dan nama yang diawali kata itu lebih dulu", () => {
    const d = [{ n: "Masjid Raya" }, { n: "Raya Bakso" }, { n: "Bakso" }];
    expect(cariDi(d, "raya", (x) => [x.n]).map((x) => x.n)).toEqual(["Raya Bakso", "Masjid Raya"]);
    expect(cariDi(d, "bakso raya", (x) => [x.n]).map((x) => x.n)).toEqual(["Raya Bakso"]);
    expect(cariDi(d, "   ", (x) => [x.n])).toEqual([]);
  });

  it("ejaan mi dan mie, sop dan sup, dianggap sama", () => {
    const d = [{ n: "Kedai Mi Lendir" }, { n: "Mie Tarempa Asli" }, { n: "Ayam Minang" }, { n: "Sop Ikan Aliang" }];
    const cari = (q: string) => cariDi(d, q, (x) => [x.n]).map((x) => x.n);
    expect(cari("mie lendir")).toEqual(["Kedai Mi Lendir"]);
    expect(cari("mi lendir")).toEqual(["Kedai Mi Lendir"]);
    expect(cari("mi tarempa")).toEqual(["Mie Tarempa Asli"]);
    expect(cari("sup ikan")).toEqual(["Sop Ikan Aliang"]);
    // "mi" yang diikuti kata lain adalah kata utuh. Kata yang masih diketik tetap boleh separuh.
    expect(cari("mi ayam")).toEqual([]);
    expect(cari("ayam mi")).toEqual(["Ayam Minang"]);
  });

  it("kata harus mengawali sebuah kata: nasi bukan Internasional", () => {
    const d = [{ n: "Bandara Internasional" }, { n: "Nasi Padang Sederhana" }, { n: "Warung Nasi" }, { n: "RM (Nasi) Kapau" }];
    const cari = (q: string) => cariDi(d, q, (x) => [x.n]).map((x) => x.n);
    expect(cari("nasi")).toEqual(["Nasi Padang Sederhana", "Warung Nasi", "RM (Nasi) Kapau"]);
    expect(cari("inter")).toEqual(["Bandara Internasional"]);
    // Tanda baca di kata yang dicari tidak merusak pencarian.
    expect(cari("(nasi")).toEqual(["RM (Nasi) Kapau"]);
    expect(cari("a.b*")).toEqual([]);
  });

  it("baris hasil menyebut menu yang membuatnya ditemukan", () => {
    const menu = ["Mi Lendir", "Nasi Kari", "Kopi Tarik"];
    expect(menuCocok("mie lendir", "Kedai Kopi Harum Manis", menu)).toBe("Mi Lendir");
    expect(menuCocok("nasi kari lubuk baja", "Kedai Kopi Harum Manis", menu)).toBe("Nasi Kari");
    // Nama yang sudah memuat katanya tidak perlu penjelasan.
    expect(menuCocok("kopi", "Kedai Kopi Harum Manis", menu)).toBeUndefined();
    expect(menuCocok("apotek", "Apotek Sehat")).toBeUndefined();
  });
});

describe("data tempat", () => {
  const places = placeSchema.array().parse(baca("data/places.json"));
  const stats = statsSchema.parse(baca("data/places_stats.json")) as {
    total_tempat: number;
    per_status_koordinat: Record<string, number>;
  };

  it("jumlah cocok dengan statistik", () => {
    expect(places.length).toBe(stats.total_tempat);
  });

  it("status koordinat cocok dengan statistik", () => {
    const hitung: Record<string, number> = {};
    for (const p of places) hitung[p.status_koordinat] = (hitung[p.status_koordinat] ?? 0) + 1;
    expect(hitung).toEqual(stats.per_status_koordinat);
  });

  it("tempat tanpa koordinat berstatus perlu_diisi_user, tidak ada koordinat tebakan", () => {
    const tanpa = places.filter((p) => p.lat == null || p.lng == null);
    expect(tanpa.every((p) => p.status_koordinat === "perlu_diisi_user")).toBe(true);
  });

  it("tidak ada kolom pajak di data hotel", () => {
    const kepala = readFileSync(join(process.cwd(), "data/akomodasi/hotel.csv"), "utf8").split("\n")[0].toLowerCase();
    expect(kepala).not.toMatch(/npwpd|\bnop\b|sspd|sptpd|pajak/);
  });
});

describe("kaidah judul", () => {
  it("Title Case, kata tugas tetap kecil, kapital yang ada tidak diubah", () => {
    expect(kaidahJudul("Martabak dan Prata")).toBe("Martabak dan Prata");
    expect(kaidahJudul("Oleh-Oleh dan Kue")).toBe("Oleh-Oleh dan Kue");
    expect(kaidahJudul("Dim Sum dan Masakan Tionghoa")).toBe("Dim Sum dan Masakan Tionghoa");
    expect(kaidahJudul("Udang mentega/sereal")).toBe("Udang Mentega/Sereal");
    expect(kaidahJudul("Telaga Punggur—Tanjung Uban (kapal cepat)")).toBe("Telaga Punggur—Tanjung Uban (Kapal Cepat)");
    expect(kaidahJudul("Hari Jadi ke-196")).toBe("Hari Jadi ke-196");
    expect(kaidahJudul("Tour de Batam (UCI)")).toBe("Tour de Batam (UCI)");
    expect(kaidahJudul("di atas laut")).toBe("Di Atas Laut");
    expect(kaidahJudul("Seafood and gonggong", KATA_TUGAS_EN)).toBe("Seafood and Gonggong");
  });
});
