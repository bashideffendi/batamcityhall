import daftar from "@/data/agenda/daftar.json";
import type { BarisAgenda } from "@/features/konten/store";

/**
 * Daftar bawaan Things to Do: acara yang sudah bertanggal dan acara sepanjang tahun. Begitu ada basis data, isinya
 * dipindahkan ke sana sekali (lib/basisdata-skema.ts) dan yang berlaku hanya yang diatur di dashboard.
 */
export const AGENDA_REPO: BarisAgenda[] = daftar;
