import Link from "next/link";
import IkonKomik from "@/components/site/IkonKomik";

export type Ubin = {
  ikon: string;
  label: string;
  nilai: string;
  ket?: string;
  href?: string;
};

/** Angka penting dalam ubin bergambar: gambar, nama, angka besar, keterangan pendek. */
export default function UbinAngka({ isi }: { isi: Ubin[] }) {
  return (
    <ul className="pc-ubin">
      {isi.map((u) => {
        const dalam = (
          <>
            <IkonKomik nama={u.ikon} ukuran={64} />
            <span className="nama">{u.label}</span>
            <b>{u.nilai}</b>
            {u.ket && <span className="ket">{u.ket}</span>}
          </>
        );
        return (
          <li key={u.label}>
            {u.href ? (
              <Link href={u.href} prefetch={false}>
                {dalam}
              </Link>
            ) : (
              <div>{dalam}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
