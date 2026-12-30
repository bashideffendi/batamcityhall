import { Fragment } from "react";
import Link from "next/link";
import { grafLd, remahLd, type Jejak } from "@/lib/data-terstruktur";
import JsonLd from "./JsonLd";

/** Jejak halaman bertingkat, sekaligus BreadcrumbList untuk mesin pencari. `tampil` dipakai bila halaman ini perlu
 *  ditulis lain dari namanya (rubrik tulisan) atau tidak ditulis sama sekali (null) karena judulnya tepat di bawah. */
export default function Remah({
  jejak,
  kini,
  tampil = kini,
  diMenu = false,
}: {
  jejak: Required<Jejak>[];
  kini: string;
  tampil?: string | null;
  /** Halaman ini sudah menyala di submenu: jejaknya cukup untuk mesin pencari. */
  diMenu?: boolean;
}) {
  const data = <JsonLd data={grafLd(remahLd([...jejak, { nama: kini }]))} />;
  if (diMenu) return data;
  return (
    <nav className="bch-remah" aria-label="Lokasi Halaman">
      {data}
      {jejak.map((j, i) => (
        <Fragment key={j.href}>
          {i > 0 && " / "}
          <Link href={j.href} prefetch={false}>
            {j.nama}
          </Link>
        </Fragment>
      ))}
      {tampil && (
        <>
          {" / "}
          <span aria-current="page">{tampil}</span>
        </>
      )}
    </nav>
  );
}
