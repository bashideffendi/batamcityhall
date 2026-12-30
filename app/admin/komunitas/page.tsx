import { connection } from "next/server";
import AdminKomunitas from "@/features/konten/admin/AdminKomunitas";
import { ambilKonten } from "@/features/konten/store";
import { aksesAdmin } from "@/features/tukang/admin-auth";
import GerbangAdmin from "@/features/tukang/admin/GerbangAdmin";
import NavAdmin from "@/features/tukang/admin/NavAdmin";

export default async function KomunitasAdmin() {
  await connection();
  const akses = await aksesAdmin();
  if (akses !== "masuk") return <GerbangAdmin akses={akses} />;
  const store = await ambilKonten();
  const baris = (await store?.komunitas(true)) ?? [];

  return (
    <div className="bch-page bch-tk-halaman" data-admin-masuk>
      <h1 className="m-0">Komunitas</h1>
      <NavAdmin />
      <AdminKomunitas baris={baris} />
    </div>
  );
}
