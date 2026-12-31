import Link from "next/link";
import type { RingkasPeringatan } from "@/features/langit-laut/lib/peringatan-cuaca";
import { IconChevronRight, IconWarn } from "./icons";
import "../pita-peringatan.css";

/** Kotak Peringatan Dini BMKG: jenis bahaya, jam, dan tempatnya terpisah supaya terbaca sekali lirik. */
export function PitaPeringatan({ ringkas, polos }: { ringkas: RingkasPeringatan; polos?: boolean }) {
  return (
    <Link className="prg" href="/cuaca/peringatan" prefetch={false} data-polos={polos || undefined}>
      <span className="prg-atas">
        <IconWarn />
        <span>Peringatan Dini</span> <span className="prg-jam">{ringkas.waktu}</span>
      </span>{" "}
      <strong className="prg-bahaya">{ringkas.bahaya}</strong> <span className="prg-tempat">{ringkas.tempat}</span>{" "}
      {ringkas.lain > 0 && <span className="prg-lain">Ada {ringkas.lain} peringatan lain untuk Batam.</span>}
      <IconChevronRight />
    </Link>
  );
}
