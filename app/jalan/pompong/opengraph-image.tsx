import { kartuHalaman } from "@/lib/bagikan-halaman";
import { UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Pompong Antarpulau di Batam";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";

export default function Gambar() {
  return kartuHalaman("/jalan/pompong", "Transportasi", alt);
}
