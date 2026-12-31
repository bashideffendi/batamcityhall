import { semuaTulisan } from "@/features/konten/baca";
import { BarisTulisan } from "./DaftarTulisan";

/** Tulisan yang menautkan halaman ini di Baca Juga-nya, supaya pembaca bisa berjalan dua arah. Kosong: tidak tampil. */
export default async function BacaanHalaman({ href, maks = 3 }: { href: string; maks?: number }) {
  const tulisan = (await semuaTulisan()).filter((t) => t.terkait?.some((b) => b.href === href)).slice(0, maks);
  if (!tulisan.length) return null;
  return (
    <section className="jd-bacaan" aria-labelledby="bacaan-halaman">
      <h2 id="bacaan-halaman" className="bch-judul-seksi">
        Bacaan
      </h2>
      <ul>
        {tulisan.map((t) => (
          <li key={t.slug}>
            <BarisTulisan t={t} />
          </li>
        ))}
      </ul>
    </section>
  );
}
