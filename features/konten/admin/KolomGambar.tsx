"use client";

import { useId } from "react";
import type { GambarTulisan } from "@/features/jurnal/dok";
import { KolomTeks } from "./Bersama";

/** Tiga isian yang menempel pada tiap gambar: gambar utama dan gambar di dalam isi. */
export default function KolomGambar({ g, ubah }: { g: GambarTulisan; ubah: (k: Partial<GambarTulisan>) => void }) {
  const id = useId();
  return (
    <div className="jr-gambar-isian">
      <KolomTeks nama={`${id}-alt`} label="Teks Alternatif" petunjuk="Apa yang terlihat di gambar, untuk pembaca layar" maks={300} nilai={g.alt} ubah={(alt) => ubah({ alt })} />
      <KolomTeks nama={`${id}-ket`} label="Keterangan" petunjuk="Tampil di bawah gambar, boleh kosong" maks={400} nilai={g.ket} ubah={(ket) => ubah({ ket })} />
      <KolomTeks nama={`${id}-kredit`} label="Kredit" petunjuk="Misalnya Foto: Redaksi, atau Ilustrasi dibuat dengan AI" maks={160} nilai={g.kredit} ubah={(kredit) => ubah({ kredit })} />
    </div>
  );
}
