"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Tautan di kepala situs. Halamannya baru disiapkan saat hendak disentuh atau ditunjuk. Prefetch bawaan Next.js
 * menyiapkan kelima menu di setiap halaman beserta gambar teratasnya: sekitar 300 KB yang biasanya tidak dilihat.
 */
export default function TautanMenu({ href, ...sisa }: Omit<ComponentProps<typeof Link>, "href" | "prefetch" | "onPointerEnter"> & { href: string }) {
  const router = useRouter();
  return <Link {...sisa} href={href} prefetch={false} onPointerEnter={() => router.prefetch(href)} />;
}
