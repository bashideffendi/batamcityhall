import daftar from "@/data/komunitas/daftar.json";
import type { BarisKomunitas } from "@/features/konten/store";

/**
 * Daftar bawaan halaman Komunitas. Begitu ada basis data, isinya dipindahkan ke sana sekali (lib/basisdata-skema.ts) dan
 * yang berlaku hanya yang diatur di dashboard. Yang masuk daftar dipilih pemilik; logonya foto profil Instagram mereka.
 */
export const KOMUNITAS_REPO: BarisKomunitas[] = daftar;
