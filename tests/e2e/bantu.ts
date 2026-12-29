import { randomInt } from "node:crypto";
import { test as dasar, type Page } from "@playwright/test";

// Masuk admin di server uji. Server mode contoh memakai ADMIN_MODE_CONTOH. Server dengan DATABASE_URL memakai akun
// yang dibuat `npm run admin`: beri email dan kata sandinya lewat E2E_ADMIN_EMAIL dan E2E_ADMIN_SANDI.
// Server itu harus dibangun dengan DATABASE_URL juga, karena formulir warga dibuka atau ditutup saat build.
const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "";
export const SANDI = (EMAIL ? process.env.E2E_ADMIN_SANDI : process.env.ADMIN_MODE_CONTOH) ?? "";
export const BUTUH_SANDI = "Butuh ADMIN_MODE_CONTOH, atau E2E_ADMIN_EMAIL dan E2E_ADMIN_SANDI";
export const ISI_MASUK = EMAIL ? { email: EMAIL, kata_sandi: SANDI } : { kata_sandi: SANDI };

/** Dengan basis data, batas lajunya sama ketatnya dengan situs yang tayang. Tiap tes berperan sebagai pembaca lain. */
export const test = dasar.extend({
  extraHTTPHeaders: async ({ extraHTTPHeaders }, pakai) => {
    await pakai(
      EMAIL
        ? { ...extraHTTPHeaders, "x-real-ip": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` }
        : extraHTTPHeaders,
    );
  },
});

/** Mengisi formulir masuk di halaman admin yang sedang terbuka. */
export async function masukLewatForm(page: Page) {
  if (EMAIL) await page.getByLabel("Surel").fill(EMAIL);
  await page.getByLabel("Kata sandi").fill(SANDI);
  await page.getByRole("button", { name: "Masuk" }).click();
}
