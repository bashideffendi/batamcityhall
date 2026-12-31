"use client";

import { useSyncExternalStore } from "react";

const tahun = () => new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());
const SAAT_BUILD = tahun();
const langgan = () => () => {};

/** Tahun menurut peramban. Halaman statis menyimpan tahun saat build, jadi tanpa ini angkanya tertinggal sesudah Tahun Baru. */
export default function TahunIni() {
  return <span suppressHydrationWarning>{useSyncExternalStore(langgan, tahun, () => SAAT_BUILD)}</span>;
}
