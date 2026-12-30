import type { Infografik } from "./data";

/** Isi infografik sebagai teks, untuk pembaca layar dan layar kecil. */
export default function IsiInfografik({ i, id }: { i: Infografik; id?: string }) {
  return <p id={id}>{i.gambar.deskripsi}</p>;
}
