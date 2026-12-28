import type { Metadata } from "next";
import { SITE_NAME } from "./site";

/** openGraph satu halaman menimpa seluruh openGraph induknya, termasuk nama situs dan gambarnya. Fungsi ini mengisinya
 *  lagi. `gambar: false` untuk halaman yang punya opengraph-image sendiri. */
export const bagikan = (judul: string, keterangan: string, gambar = true): Metadata["openGraph"] => ({
  type: "website",
  locale: "id_ID",
  siteName: SITE_NAME,
  title: judul,
  description: keterangan,
  ...(gambar ? { images: [{ url: "/opengraph-image", width: 1200, height: 630 }] } : {}),
});
