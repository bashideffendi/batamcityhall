import { NextResponse, type NextRequest } from "next/server";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { TULISAN } from "@/features/jurnal/data";
import { alamatDari, buatBatasLaju, kunciIp } from "@/features/tukang/batas-laju";
import { robotGoogle } from "@/lib/robot";

// Direktori berisi belasan ribu halaman. Batasnya longgar karena satu alamat bisa dipakai banyak pengguna seluler:
// orang yang membaca tidak akan sampai ke sini, penyalin seluruh direktori butuh berjam-jam.
const MENIT = 5;
const batas = buatBatasLaju(300, MENIT * 60_000);
const SENDIRI = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

// Tulisan dan infografik yang dijadwalkan (lib/jadwal-repo.ts). Yang membuka alamatnya sebelum waktunya dijawab di sini,
// tanpa menyentuh halamannya. Kalau halamannya sendiri yang menjawab, "tidak ditemukan" tersimpan dan masih tersaji ke
// pembaca pertama sesudah tulisannya tayang.
const waktuTerjadwal = (bagian: string, daftar: { slug: string; waktu?: string }[]) =>
  daftar.flatMap((x) => (x.waktu ? [[`${bagian}/${x.slug}`, Date.parse(x.waktu)] as const] : []));
const TERJADWAL = new Map([...waktuTerjadwal("jurnal", TULISAN), ...waktuTerjadwal("infografik", INFOGRAFIK_REPO)]);

export async function proxy(req: NextRequest) {
  const [, bagian, slug] = req.nextUrl.pathname.split("/");
  if (bagian !== "info")
    return (TERJADWAL.get(`${bagian}/${slug}`) ?? 0) > Date.now() ? NextResponse.rewrite(new URL("/belum-ada", req.url)) : NextResponse.next();

  const ip = alamatDari(req);
  // Alamat yang tidak terbaca tidak dihitung, karena semua pembaca akan berbagi satu hitungan. Alamat komputer sendiri
  // hanya muncul saat tes. pin.json dan indeks.json dipakai peta dan kotak cari.
  if (!ip || SENDIRI.has(ip) || req.nextUrl.pathname.endsWith(".json")) return NextResponse.next();
  if (batas(kunciIp(ip)) || (await robotGoogle(ip, req.headers.get("user-agent") ?? ""))) return NextResponse.next();
  return new NextResponse(`Terlalu banyak halaman dibuka dari jaringan ini. Coba lagi ${MENIT} menit lagi.`, {
    status: 429,
    headers: { "Retry-After": String(MENIT * 60), "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// Halaman direktori: hanya halamannya. Gambar bagikan dan halaman yang baru disiapkan peramban (prefetch) tidak dihitung. Next.js membaca
// nilai ini saat build, jadi harus ditulis langsung, tanpa variabel.
export const config = {
  matcher: [
    "/jurnal/:slug+",
    "/infografik/:slug+",
    { source: "/info/tempat/:id", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] },
    { source: "/info/kecamatan/:slug", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] },
    { source: "/info/direktori/:path*", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] },
  ],
};
