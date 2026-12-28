import { describe, expect, it } from "vitest";
import { KOREKSI_TOPIK, topikBerita } from "@/features/berita/tentukan-topik";
import { kelompokTopik, TOPIK, topikDikenal } from "@/features/berita/topik";

describe("topik berita dari judul", () => {
  // Judul contoh, disusun menyerupai judul media lokal.
  it.each([
    ["Belanja Pegawai Pemko Batam Turun Tahun Ini", "kota"],
    ["Ranperda Ketertiban Batam Perketat Parkir Liar", "kota"],
    ["Penumpang Pelabuhan Batam Centre Naik Saat Libur", "transportasi"],
    ["ASDP Tambah Trip Kapal Roro ke Tanjunguban", "transportasi"],
    ["Harga Cabai di Pasar Batam Melonjak", "ekonomi"],
    ["Investasi Kawasan Industri Bintan Bertambah", "ekonomi"],
    ["BMKG Ingatkan Banjir Rob di Pesisir Batam", "lingkungan"],
    ["Banjir Lumpur di Nongsa, BP Batam Evaluasi Drainase", "lingkungan"],
    ["Gudang di Sengkuang Batam Terbakar, Warga Panik", "peristiwa"],
    ["Polda Kepri Bongkar Sindikat Curanmor di Batam", "peristiwa"],
    ["Tari Kolosal Meriahkan Hari Jadi Batam", "budaya"],
    ["Klub Batam Juara Piala Wali Kota", "lain"],
    ["Batam dan Tahun yang Baru", "lain"],
  ])("%s → %s", (judul, topik) => expect(topikBerita(judul)).toBe(topik));

  it("huruf besar tidak berpengaruh, potongan kata tidak ikut cocok", () => {
    expect(topikBerita("BANJIR RENDAM BATAM")).toBe("lingkungan");
    // "tol" di "tolak", "bus" di "busana", dan "pasar" di "dasar"
    expect(topikBerita("Busana Tolak Dasar di Batam")).toBe("lain");
  });

  it("koreksi manual: tiap isinya tautan https ke topik yang ada", () => {
    for (const [tautan, topik] of Object.entries(KOREKSI_TOPIK)) {
      expect(tautan).toMatch(/^https:\/\//);
      expect(topikDikenal(topik), tautan).toBe(true);
    }
  });

  it("koreksi manual menang atas kata di judul", () => {
    KOREKSI_TOPIK["https://media.example/uji"] = "budaya";
    expect(topikBerita("Banjir Rendam Batam", "https://media.example/uji")).toBe("budaya");
    delete KOREKSI_TOPIK["https://media.example/uji"];
  });
});

describe("kelompokTopik", () => {
  const item = [{ topik: "peristiwa", n: 1 }, { topik: "kota", n: 2 }, { topik: "peristiwa", n: 3 }, { topik: "asing", n: 4 }, { n: 5 }];
  it("urutan tetap mengikuti TOPIK, isi tiap topik tidak diacak, topik kosong tidak ikut", () => {
    expect(kelompokTopik(item).map((t) => [t.id, t.item.map((i) => i.n)])).toEqual([
      ["kota", [2]],
      ["peristiwa", [1, 3]],
      ["lain", [4, 5]],
    ]);
  });
  it("urutan terbaru mengikuti judul pertama yang muncul", () => {
    expect(kelompokTopik(item, "terbaru").map((t) => t.id)).toEqual(["peristiwa", "kota", "lain"]);
  });
  it("id topik unik dan Topik Lain di akhir", () => {
    expect(new Set(TOPIK.map((t) => t.id)).size).toBe(TOPIK.length);
    expect(TOPIK.at(-1)?.id).toBe("lain");
  });
});
