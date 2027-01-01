import Link from "next/link";
import { semuaTulisan } from "@/features/konten/baca";

/** Tautan ke tulisan tentang orang atau tempat di kartunya. Kosong selama tulisannya belum waktunya tayang. */
export default async function BacaTulisan({ slug }: { slug?: string }) {
  const t = slug && (await semuaTulisan()).find((x) => x.slug === slug);
  if (!t) return null;
  return (
    <p className="ks-baca" data-baca-tulisan={t.slug}>
      <Link href={`/jurnal/${t.slug}`} prefetch={false}>
        {t.judul}
      </Link>
    </p>
  );
}
