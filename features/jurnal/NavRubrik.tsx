import Link from "next/link";
import type { Rubrik } from "./rubrik";

/** Deretan bagian di atas daftar. Tidak digambar selama belum ada rubrik yang cukup isinya. */
export default function NavRubrik({ rubrik, kini }: { rubrik: Rubrik[]; kini?: Rubrik["id"] }) {
  if (!rubrik.length) return null;
  return (
    <nav className="bch-saring-baris" aria-label="Rubrik Jurnal">
      <Link href="/jurnal" prefetch={false} className="bch-pil" aria-current={kini ? undefined : "page"}>
        Terbaru
      </Link>
      {rubrik.map((r) => (
        <Link
          key={r.id}
          href={`/jurnal/rubrik/${r.id}`}
          prefetch={false}
          className="bch-pil"
          aria-current={kini === r.id ? "page" : undefined}
        >
          {r.nama}
        </Link>
      ))}
      <Link href="/infografik" prefetch={false} className="bch-pil">
        Infografik
      </Link>
    </nav>
  );
}
