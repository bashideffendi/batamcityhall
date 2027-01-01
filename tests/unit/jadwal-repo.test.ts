import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { GET as rss } from "@/app/rss.xml/route";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { TULISAN } from "@/features/jurnal/data";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { repoTayang } from "@/lib/jadwal-repo";
import { proxy } from "@/proxy";

afterEach(() => vi.useRealTimers());

describe("jadwal tayang isi repo", () => {
  it("tayang tepat pada waktunya, dan tanpa waktu mulai pukul 00.00 WIB", () => {
    const daftar = [{ tanggal: "2027-01-07", waktu: "2027-01-07T09:00:00+07:00" }, { tanggal: "2027-01-07" }];
    const jumlah = (iso: string) => repoTayang(daftar, new Date(iso)).length;
    expect(jumlah("2027-01-06T23:59:59+07:00")).toBe(0);
    expect(jumlah("2027-01-07T00:00:00+07:00")).toBe(1);
    expect(jumlah("2027-01-07T08:59:59+07:00")).toBe(1);
    expect(jumlah("2027-01-07T09:00:00+07:00")).toBe(2);
  });

  const DIJADWALKAN = TULISAN.filter((t) => t.waktu);
  it("waktunya cocok dengan tanggalnya, dan infografik di dalamnya tayang bersamaan", () => {
    const waktu = new Map(INFOGRAFIK_REPO.map((i) => [i.slug, i.waktu]));
    for (const x of [...DIJADWALKAN, ...INFOGRAFIK_REPO.filter((i) => i.waktu)]) expect(x.waktu, x.slug).toBe(`${x.tanggal}T09:00:00+07:00`);
    for (const t of DIJADWALKAN) for (const b of t.dok?.content ?? []) if (b.type === "infografik") expect(waktu.get(b.attrs.slug), t.slug).toBe(t.waktu);
  });

  it("tidak bocor ke daftar, sitemap, atau RSS sebelum waktunya, lalu muncul di semuanya", async () => {
    vi.useFakeTimers();
    for (const t of DIJADWALKAN) {
      // Tidak semua tulisan punya infografik.
      const slugGrafik = t.dok?.content.flatMap((b) => (b.type === "infografik" ? [b.attrs.slug] : []))[0];
      const tampak = async (geser: number) => {
        vi.setSystemTime(Date.parse(t.waktu!) + geser);
        const [tulisan, grafik, peta, umpan] = await Promise.all([semuaTulisan(), semuaInfografik(), sitemap(), rss().then((r) => r.text())]);
        const url = peta.map((p) => p.url).join("\n");
        return [
          tulisan.some((x) => x.slug === t.slug),
          url.includes(`/jurnal/${t.slug}`),
          umpan.includes(`/jurnal/${t.slug}`),
          ...(slugGrafik ? [grafik.some((x) => x.slug === slugGrafik), url.includes(`/infografik/${slugGrafik}`)] : []),
        ];
      };
      expect(new Set(await tampak(-1000)), t.slug).toEqual(new Set([false]));
      expect(new Set(await tampak(0)), t.slug).toEqual(new Set([true]));
    }
  }, 60_000);

  it("alamatnya dijawab proxy sebelum waktunya, supaya halaman kosong tidak tersimpan", async () => {
    vi.useFakeTimers();
    const t = DIJADWALKAN[0];
    const dialihkan = async (alamat: string) => (await proxy(new NextRequest(`https://barelang.co${alamat}`))).headers.has("x-middleware-rewrite");
    for (const [geser, hasil] of [[-1000, true], [0, false]] as const) {
      vi.setSystemTime(Date.parse(t.waktu!) + geser);
      expect(await dialihkan(`/jurnal/${t.slug}`)).toBe(hasil);
      expect(await dialihkan(`/jurnal/${t.slug}/opengraph-image`)).toBe(hasil);
      expect(await dialihkan("/jurnal/resep-roti-kirai")).toBe(false);
    }
  });
});
