import { describe, expect, it } from "vitest";
import { JUMLAH_UTAMA, pilihUtama } from "@/features/hari-ini/pilih-utama";
import type { Tulisan } from "@/features/jurnal/data";

const t = (slug: string, rubrik: string, tanggal: string) => ({ slug, rubrik, tanggal }) as Tulisan;
const slug = (x: Tulisan[]) => x.map((y) => y.slug);

describe("tulisan utama beranda", () => {
  it("yang terbaru dari tiap rubrik, urutannya tetap", () => {
    const isi = [t("b1", "Berita", "2027-01-01"), t("b2", "Berita", "2026-12-31"), t("k1", "Kuliner", "2026-12-30"), t("k2", "Kuliner", "2026-12-30"), t("s1", "Sejarah", "2026-12-29")];
    expect(slug(pilihUtama(isi, "2027-01-01"))).toEqual(["b1", "k1", "s1"]);
  });

  it("berita yang lewat seminggu tidak dipajang, cerita tetap", () => {
    const isi = [t("b1", "Berita", "2027-01-01"), t("s1", "Sejarah", "2026-10-01")];
    expect(slug(pilihUtama(isi, "2027-01-08"))).toEqual(["b1", "s1"]);
    expect(slug(pilihUtama(isi, "2027-01-09"))).toEqual(["s1"]);
  });

  it("paling banyak lima, dan tidak pernah kosong selama ada tulisan", () => {
    const banyak = ["A", "B", "C", "D", "E", "F", "G"].map((r) => t(r, r, "2027-01-01"));
    expect(pilihUtama(banyak, "2027-01-01")).toHaveLength(JUMLAH_UTAMA);
    expect(slug(pilihUtama([t("b1", "Berita", "2026-01-01")], "2027-01-01"))).toEqual(["b1"]);
    expect(pilihUtama([], "2027-01-01")).toEqual([]);
  });
});
