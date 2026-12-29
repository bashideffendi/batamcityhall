import { connection } from "next/server";
import EditorJurnal from "@/features/konten/admin/EditorJurnal";
import { isiKosong, kapanWib } from "@/features/konten/jurnal";
import { pilihanBacaan } from "@/features/konten/pilihan-bacaan";
import { aksesAdmin } from "@/features/tukang/admin-auth";
import GerbangAdmin from "@/features/tukang/admin/GerbangAdmin";

export default async function TulisanBaru() {
  await connection();
  const akses = await aksesAdmin();
  if (akses !== "masuk") return <GerbangAdmin akses={akses} />;

  return (
    <div className="bch-page bch-tk-halaman" data-admin-masuk>
      <EditorJurnal isiAwal={isiKosong("Redaksi Barelang.co")} keadaanAwal={null} waktuAwal={kapanWib(new Date())} {...await pilihanBacaan(undefined)} />
    </div>
  );
}
