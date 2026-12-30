import { notFound } from "next/navigation";
import { connection } from "next/server";
import { bacaJuga } from "@/features/jurnal/data";
import TulisanLengkap from "@/features/jurnal/TulisanLengkap";
import TahanTautan from "@/features/konten/admin/TahanTautan";
import { semuaInfografik, semuaTulisan, tulisanDariIsi } from "@/features/konten/baca";
import { kapanWib } from "@/features/konten/jurnal";
import { ambilKonten } from "@/features/konten/store";
import { aksesAdmin } from "@/features/tukang/admin-auth";
import GerbangAdmin from "@/features/tukang/admin/GerbangAdmin";

/** Halaman tulisan yang sebenarnya, berisi draf atau satu versi lama. Dibuka di dalam bingkai pratinjau dashboard. */
export default async function PratinjauTulisan({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ versi?: string | string[] }>;
}) {
  await connection();
  const akses = await aksesAdmin();
  if (akses !== "masuk") return <GerbangAdmin akses={akses} />;
  const [{ id }, { versi }] = await Promise.all([params, searchParams]);
  const store = await ambilKonten();
  const b = await store?.satuJurnal(id);
  const isi = versi === undefined ? b?.kerja : (await store?.versiJurnal(id))?.find((v) => v.id === versi)?.isi;
  if (!b || !isi) notFound();

  const t = tulisanDariIsi({ ...isi, judul: isi.judul || "Belum Ada Judul" }, b.terbit_pada ?? kapanWib(new Date()), b.diperbarui);
  const [semua, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  return (
    <>
      <TahanTautan />
      <TulisanLengkap t={t} bacaan={bacaJuga(t, semua, infografik)} infografik={infografik} />
    </>
  );
}
