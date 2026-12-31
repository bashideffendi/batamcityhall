import { describe, expect, it } from "vitest";
import { adalahTerbuka, layakDicari, punyaHalaman, TEMPAT } from "@/features/direktori/data";
import { acara } from "@/lib/data-terstruktur";
import { diBatam } from "@/lib/judul";

describe("judul untuk mesin pencari", () => {
  it("menyebut Batam sekali saja", () => {
    expect(diBatam("Apotek")).toBe("Apotek di Batam");
    expect(diBatam("Khas Batam")).toBe("Khas Batam");
    expect(diBatam("Halte Trans Batam")).toBe("Halte Trans Batam");
  });
});

describe("tempat yang didaftarkan ke mesin pencari", () => {
  const dicari = TEMPAT.filter(layakDicari);
  it("hanya data kurasi yang punya halaman", () => {
    expect(dicari.length).toBeGreaterThan(500);
    expect(dicari.some(adalahTerbuka)).toBe(false);
    expect(dicari.every(punyaHalaman)).toBe(true);
  });
  it("kartu kampung tua tidak bersaing dengan halaman lengkapnya", () => {
    expect(dicari.some((p) => p.kategori === "kampung_tua")).toBe(false);
  });
});

describe("data terstruktur acara", () => {
  const dasar = { id: "x", nama: "Konser Contoh", mulai: "2027-03-27", lokasi: "Gedung Contoh" };
  it("jam mulai ikut bila tertulis dalam WIB", () => {
    expect(acara({ ...dasar, jam: "16.00 WIB" }).startDate).toBe("2027-03-27T16:00:00+07:00");
    expect(acara({ ...dasar, jam: "05.00\u201409.00 WIB" }).startDate).toBe("2027-03-27T05:00:00+07:00");
  });
  it("tanpa jam yang jelas hanya tanggalnya, bukan jam karangan", () => {
    expect(acara(dasar).startDate).toBe("2027-03-27");
    expect(acara({ ...dasar, jam: "sore" }).startDate).toBe("2027-03-27");
  });
  it("acara batal ditandai batal dan tidak memuat yang tidak ada datanya", () => {
    const a = acara({ ...dasar, batal: true, penyelenggara: null });
    expect(a.eventStatus).toBe("https://schema.org/EventCancelled");
    expect(a).not.toHaveProperty("organizer");
    expect(a).not.toHaveProperty("offers");
  });
});
