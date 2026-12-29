import { ambilKonten } from "@/features/konten/store";

/** Berkas unggahan dari penyimpanan yang tidak punya alamat publik sendiri (mode contoh). Namanya acak dan tidak pernah dipakai ulang. */
export async function GET(_req: Request, { params }: { params: Promise<{ nama: string[] }> }) {
  const nama = (await params).nama.join("/");
  const berkas = await (await ambilKonten())?.berkas(nama);
  if (!berkas) return new Response("Tidak ditemukan", { status: 404 });
  return new Response(new Uint8Array(berkas.isi), {
    headers: { "Content-Type": berkas.tipe, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
