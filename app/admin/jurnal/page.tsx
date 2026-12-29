import { connection } from "next/server";
import AdminJurnal from "@/features/konten/admin/AdminJurnal";
import { ringkas } from "@/features/konten/alur-jurnal";
import { ambilKonten } from "@/features/konten/store";
import { aksesAdmin } from "@/features/tukang/admin-auth";
import GerbangAdmin from "@/features/tukang/admin/GerbangAdmin";
import NavAdmin from "@/features/tukang/admin/NavAdmin";

export default async function JurnalAdmin() {
  await connection();
  const akses = await aksesAdmin();
  if (akses !== "masuk") return <GerbangAdmin akses={akses} />;
  const kini = new Date();
  const baris = ((await (await ambilKonten())?.jurnal()) ?? [])
    .map((b) => ringkas(b, kini))
    .sort((a, b) => b.diubah.localeCompare(a.diubah));

  return (
    <div className="bch-page bch-tk-halaman" data-admin-masuk>
      <h1 className="m-0">Jurnal</h1>
      <NavAdmin />
      <AdminJurnal baris={baris} />
    </div>
  );
}
