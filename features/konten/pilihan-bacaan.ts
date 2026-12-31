// Yang bisa dipilih redaksi saat menulis: halaman untuk Baca Juga dan infografik untuk disisipkan. Hanya di server.
import { TULISAN } from "@/features/jurnal/data";
import { KAMPUNG } from "@/features/kampung-tua/data";
import { TOKOH } from "@/features/nama-jalan/data";
import { BABAK } from "@/features/sejarah/babak";
import type { KelompokBacaan } from "./admin/EditorJurnal";
import type { PilihanInfografik } from "./admin/SimpulInfografik";
import { semuaInfografik, tulisanTerbit } from "./baca";

const urutJudul = (a: { judul: string }, b: { judul: string }) => a.judul.localeCompare(b.judul, "id");

/** Hanya tulisan yang sudah terbit. `kecuali` adalah alamat tulisan yang sedang disunting. */
export async function pilihanBacaan(
  kecuali: string | undefined,
): Promise<{ bacaan: KelompokBacaan[]; infografik: PilihanInfografik[]; slugRepo: string[] }> {
  const [tulisan, infografik] = await Promise.all([tulisanTerbit(), semuaInfografik()]);
  const bacaan: KelompokBacaan[] = [
    { nama: "Tulisan", isi: tulisan.filter((t) => t.slug !== kecuali).map((t) => ({ judul: t.judul, href: `/jurnal/${t.slug}`, jenis: t.rubrik })) },
    { nama: "Infografik", isi: infografik.map((i) => ({ judul: i.judul, href: `/infografik/${i.slug}`, jenis: "Infografik" })) },
    { nama: "Seri Sejarah", isi: BABAK.map((b) => ({ judul: b.judul, href: `/cerita/sejarah#${b.id}`, jenis: "Seri Sejarah" })) },
    { nama: "Kampung Tua", isi: KAMPUNG.map((k) => ({ judul: k.nama, href: `/cerita/kampung-tua/${k.id}`, jenis: "Kampung Tua" })).sort(urutJudul) },
    { nama: "Nama Jalan", isi: TOKOH.map((t) => ({ judul: t.nama, href: `/cerita/nama-jalan/${t.id}`, jenis: "Nama Jalan" })).sort(urutJudul) },
  ];
  return {
    bacaan: bacaan.filter((k) => k.isi.length),
    infografik: infografik.map((i) => ({ slug: i.slug, judul: i.judul, gambar: i.gambar && { src: i.gambar.src, w: i.gambar.w, h: i.gambar.h } })),
    slugRepo: TULISAN.map((t) => t.slug),
  };
}
