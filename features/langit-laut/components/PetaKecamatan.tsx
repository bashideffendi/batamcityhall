import ringkas from "@/features/langit-laut/lib/kecamatan-batam-ringkas.json";

/** Peta kecil 12 kecamatan Batam. Yang disebut `kena` diwarnai penuh. Selalu hiasan: namanya tertulis di sebelahnya. */
export default function PetaKecamatan({ kena }: { kena: string[] }) {
  const semua = kena.includes("Kota Batam");
  return (
    <svg className="pc-peta" viewBox={`0 0 ${ringkas.lebar} ${ringkas.tinggi}`} aria-hidden="true" focusable="false">
      {ringkas.kecamatan.map((k) => (
        <path key={k.code} d={k.d} data-kena={semua || kena.includes(k.nama) || undefined} />
      ))}
    </svg>
  );
}
