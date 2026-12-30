import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it, vi } from "vitest";
import { robotGoogle } from "@/lib/robot";
import { config, proxy } from "@/proxy";

const UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const galat = (code: string) => () => Promise.reject(Object.assign(new Error(code), { code }));
const dns = (nama: string[], alamat: string[]) => ({ reverse: async () => nama, resolve4: async () => alamat, resolve6: async () => alamat }) as never;

describe("robot Google", () => {
  it("diterima bila DNS dua arahnya cocok, juga untuk IPv6", async () => {
    expect(await robotGoogle("66.249.66.1", UA, dns(["crawl-66-249-66-1.googlebot.com"], ["66.249.66.1"]))).toBe(true);
    expect(await robotGoogle("2001:4860:4801:10::1", UA, dns(["crawl.googlebot.com"], ["2001:4860:4801:0010:0:0:0:1"]))).toBe(true);
  });

  it("nama di User-Agent saja tidak cukup", async () => {
    expect(await robotGoogle("198.51.100.1", UA, dns(["pelanggan.contoh.invalid"], ["198.51.100.1"]))).toBe(false);
    // Nama baliknya dipalsukan, tetapi alamat aslinya lain atau tidak ada.
    expect(await robotGoogle("198.51.100.2", UA, dns(["crawl.googlebot.com"], ["66.249.66.1"]))).toBe(false);
    expect(await robotGoogle("198.51.100.3", UA, { reverse: async () => ["palsu.googlebot.com"], resolve4: galat("ENOTFOUND"), resolve6: galat("ENOTFOUND") } as never)).toBe(false);
    // Server sewaan di Google Cloud, akhiran mirip, dan alamat tanpa nama.
    expect(await robotGoogle("198.51.100.4", UA, dns(["4.100.51.198.bc.googleusercontent.com"], ["198.51.100.4"]))).toBe(false);
    expect(await robotGoogle("198.51.100.5", UA, dns(["jahatgooglebot.com", "googlebot.com.contoh.invalid"], ["198.51.100.5"]))).toBe(false);
    expect(await robotGoogle("198.51.100.6", UA, { reverse: galat("ENOTFOUND") } as never)).toBe(false);
  });

  it("dibiarkan lewat bila DNS-nya yang gagal, dan peramban biasa tidak pernah diperiksa", async () => {
    expect(await robotGoogle("66.249.66.9", UA, { reverse: galat("ETIMEOUT") } as never)).toBe(true);
    const reverse = vi.fn();
    expect(await robotGoogle("198.51.100.7", "Mozilla/5.0 Chrome/140", { reverse } as never)).toBe(false);
    expect(reverse).not.toHaveBeenCalled();
  });
});

describe("batas kecepatan direktori", () => {
  const buka = (jalur: string, h: Record<string, string>) => proxy(new NextRequest(`https://contoh.invalid${jalur}`, { headers: h }));

  it("300 halaman per 5 menit, lalu 429 dengan Retry-After; alamat lain tidak ikut kena", async () => {
    for (let i = 0; i < 300; i++) expect((await buka(`/info/tempat/t${i}`, { "x-real-ip": "192.0.2.10" })).status).toBe(200);
    const r = await buka("/info/kecamatan/nongsa", { "x-real-ip": "192.0.2.10" });
    expect([r.status, r.headers.get("retry-after")]).toEqual([429, "300"]);
    expect(await r.text()).toBe("Terlalu banyak halaman dibuka dari jaringan ini. Coba lagi 5 menit lagi.");
    expect((await buka("/info/direktori/pin.json", { "x-real-ip": "192.0.2.10" })).status).toBe(200);
    expect((await buka("/info/tempat/t1", { "x-real-ip": "192.0.2.11" })).status).toBe(200);
  });

  it("alamat yang tidak terbaca tidak pernah dibatasi", async () => {
    for (let i = 0; i < 400; i++) expect((await buka("/info/tempat/t1", {})).status).toBe(200);
  });

  it("hanya halaman direktori, tanpa gambar bagikan dan prefetch", () => {
    const kena = (url: string, headers?: Record<string, string>) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url, headers });
    for (const u of ["/info/tempat/pub-bpbd", "/info/direktori", "/info/direktori/kesehatan", "/info/direktori/kesehatan/apotek", "/info/kecamatan/nongsa"]) expect(kena(u), u).toBe(true);
    for (const u of ["/", "/info", "/info/darurat", "/info/tempat/pub-bpbd/opengraph-image", "/api/menu", "/komunitas/jjs_kepri.webp", "/_next/static/a.js"]) expect(kena(u), u).toBe(false);
    expect(kena("/info/tempat/pub-bpbd", { "next-router-prefetch": "1" })).toBe(false);
    expect(kena("/info/tempat/pub-bpbd", { purpose: "prefetch" })).toBe(false);
  });
});

describe("robots.txt", () => {
  const isi = async (pratinjau: string) => {
    vi.resetModules();
    vi.stubEnv("SITE_PRATINJAU", pratinjau);
    try {
      return (await import("@/app/robots")).default();
    } finally {
      vi.unstubAllEnvs();
    }
  };

  it("mesin pencari boleh, robot pelatih AI tidak, dan /api/ tertutup", async () => {
    const r = await isi("");
    const [umum, ai] = r.rules as { userAgent: string | string[]; allow?: string; disallow?: string; other?: object }[];
    expect(umum).toEqual({ userAgent: "*", allow: "/", disallow: "/api/", other: { "Content-Signal": "search=yes, ai-train=no" } });
    expect(ai.disallow).toBe("/");
    expect(ai.userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Applebot-Extended"]));
    for (const n of ["Googlebot", "bingbot", "Applebot", "facebookexternalhit", "WhatsApp", "OAI-SearchBot"]) expect(ai.userAgent).not.toContain(n);
  });

  it("situs pratinjau tetap tertutup untuk semua", async () => {
    expect(await isi("1")).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});
