import { notFound } from "next/navigation";
import { connection } from "next/server";
import EditorJurnal from "@/features/konten/admin/EditorJurnal";
import { keadaan } from "@/features/konten/alur-jurnal";
import { kapanWib } from "@/features/konten/jurnal";
import { pilihanBacaan } from "@/features/konten/pilihan-bacaan";
import { ambilKonten } from "@/features/konten/store";
import { aksesAdmin } from "@/features/tukang/admin-auth";
import GerbangAdmin from "@/features/tukang/admin/GerbangAdmin";

export default async function UbahTulisan({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const akses = await aksesAdmin();
  if (akses !== "masuk") return <GerbangAdmin akses={akses} />;
  const b = await (await ambilKonten())?.satuJurnal((await params).id);
  if (!b) notFound();
  const kini = new Date();

  return (
    <div className="bch-page bch-tk-halaman" data-admin-masuk>
      <EditorJurnal isiAwal={b.kerja} keadaanAwal={keadaan(b, kini)} waktuAwal={kapanWib(kini)} {...await pilihanBacaan(b.tayang?.slug)} />
    </div>
  );
}
