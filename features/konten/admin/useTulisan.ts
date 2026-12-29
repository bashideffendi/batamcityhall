"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { kirimJson, type JawabanKirim } from "@/features/tukang/Kolom";
import type { IsiJurnal, KeadaanJurnal } from "../jurnal";

export type KeadaanSimpan = "rapi" | "berubah" | "menyimpan" | "gagal" | "bentrok";
type Jawaban = JawabanKirim & { keadaan?: KeadaanJurnal; isi?: IsiJurnal; bentrok?: number };

const JEDA_MS = 2500;
const JEDA_ULANG_MS = 15_000;

/**
 * Isi tulisan, simpan otomatis, dan tindakan ke server. Semua kiriman mengantre satu per satu, jadi nomor revisinya
 * selalu berurutan dan menerbitkan selalu memakai isi terakhir.
 */
export function useTulisan(isiAwal: IsiJurnal, keadaanAwal: KeadaanJurnal | null) {
  const [isi, setIsi] = useState(isiAwal);
  const [keadaan, setKeadaan] = useState(keadaanAwal);
  const [simpan, setSimpan] = useState<KeadaanSimpan>("rapi");
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState<{ teks: string; nada: "ok" | "gagal" } | null>(null);
  const [sibuk, setSibuk] = useState(false);

  // Salinan terbaru untuk kiriman yang berjalan di luar render.
  const kini = useRef({ isi: isiAwal, keadaan: keadaanAwal, kotor: false, bentrok: 0 });
  const antrean = useRef<Promise<unknown>>(Promise.resolve());
  const pewaktu = useRef<ReturnType<typeof setTimeout> | null>(null);

  const antre = useCallback(<T,>(tugas: () => Promise<T>): Promise<T> => {
    const hasil = antrean.current.then(tugas);
    antrean.current = hasil.catch(() => undefined);
    return hasil;
  }, []);

  const terima = useCallback((k: KeadaanJurnal) => {
    kini.current.keadaan = k;
    setKeadaan(k);
  }, []);

  const jadwalkan = useRef<(ms: number) => void>(() => undefined);

  /** Benar bila tidak ada lagi yang belum tersimpan. Dipanggil hanya dari dalam antrean. */
  const kirimIsi = useCallback(async (): Promise<boolean> => {
    const k = kini.current;
    if (!k.kotor) return true;
    if (k.bentrok) return false;
    k.kotor = false;
    setSimpan("menyimpan");
    const j: Jawaban = await kirimJson("/api/admin/jurnal", {
      aksi: "simpan",
      id: k.keadaan?.id ?? null,
      revisi: k.keadaan?.revisi ?? null,
      isi: k.isi,
    });
    if (j.ok && j.keadaan) {
      // Alamat halaman ikut menunjuk tulisan ini, supaya muat ulang tidak membuka lembar kosong.
      if (!k.keadaan) window.history.replaceState(null, "", `/admin/jurnal/${j.keadaan.id}`);
      terima(j.keadaan);
      setGalat({});
      setPesan((p) => (p?.nada === "gagal" ? null : p));
      setSimpan(kini.current.kotor ? "berubah" : "rapi");
      return !kini.current.kotor;
    }
    k.kotor = true;
    setGalat(j.galat ?? {});
    setPesan({ teks: j.pesan ?? "Gagal disimpan.", nada: "gagal" });
    if (j.bentrok) {
      k.bentrok = j.bentrok;
      setSimpan("bentrok");
    } else {
      setSimpan("gagal");
      // Isian yang salah menunggu dibetulkan. Gangguan jaringan dicoba lagi sendiri.
      if (!j.galat) jadwalkan.current(JEDA_ULANG_MS);
    }
    return false;
  }, [terima]);

  /** Menyimpan tanpa menunggu jeda. `beres` salah bila masih ada yang belum tersimpan. */
  const simpanSekarang = useCallback(() => {
    if (pewaktu.current) clearTimeout(pewaktu.current);
    pewaktu.current = null;
    return antre(async () => ({ beres: await kirimIsi(), keadaan: kini.current.keadaan }));
  }, [antre, kirimIsi]);

  useEffect(() => {
    // Pewaktu yang sudah jalan tidak diulang, jadi mengetik terus-menerus tetap tersimpan berkala.
    jadwalkan.current = (ms) => {
      pewaktu.current ??= setTimeout(() => void simpanSekarang(), ms);
    };
  }, [simpanSekarang]);

  const ubah = useCallback((k: Partial<IsiJurnal>) => {
    // Editor juga melapor saat hanya merapikan susunannya sendiri, misalnya menambah baris kosong di akhir.
    const lama = kini.current.isi;
    if ((Object.keys(k) as (keyof IsiJurnal)[]).every((n) => JSON.stringify(k[n]) === JSON.stringify(lama[n]))) return;
    kini.current.isi = { ...lama, ...k };
    kini.current.kotor = true;
    setIsi(kini.current.isi);
    setSimpan((s) => (s === "bentrok" ? s : "berubah"));
    jadwalkan.current(JEDA_MS);
  }, []);

  /** Tindakan selain simpan. Perubahan yang belum tersimpan dikirim lebih dulu. */
  const lakukan = useCallback(
    async (aksi: Record<string, unknown>, berhasil: string): Promise<Jawaban | null> => {
      setSibuk(true);
      setPesan(null);
      const jawaban = await antre(async (): Promise<Jawaban | null> => {
        if (!(await kirimIsi())) return null;
        const k = kini.current.keadaan;
        if (!k) return { ok: false, pesan: "Tulis isinya dulu." };
        return kirimJson("/api/admin/jurnal", { ...aksi, id: k.id, revisi: k.revisi });
      });
      setSibuk(false);
      if (!jawaban) return null;
      setGalat(jawaban.galat ?? {});
      setPesan(jawaban.ok ? { teks: berhasil, nada: "ok" } : { teks: jawaban.pesan ?? "Gagal disimpan.", nada: "gagal" });
      if (jawaban.keadaan) terima(jawaban.keadaan);
      if (jawaban.isi) {
        kini.current.isi = jawaban.isi;
        setIsi(jawaban.isi);
      }
      if (jawaban.bentrok) {
        kini.current.bentrok = jawaban.bentrok;
        setSimpan("bentrok");
      }
      return jawaban;
    },
    [antre, kirimIsi, terima],
  );

  /** Tab lain menyimpan lebih dulu. Versinya tetap ada di riwayat, jadi yang di layar ini boleh menang. */
  const pakaiYangIni = useCallback(() => {
    const k = kini.current;
    if (k.keadaan) k.keadaan = { ...k.keadaan, revisi: k.bentrok };
    k.bentrok = 0;
    k.kotor = true;
    void simpanSekarang();
  }, [simpanSekarang]);

  useEffect(() => {
    const k = kini.current;
    const tahan = (e: BeforeUnloadEvent) => {
      if (k.kotor) e.preventDefault();
    };
    // Di ponsel, pindah aplikasi sering menutup tab tanpa peringatan.
    const sembunyi = () => {
      if (document.visibilityState === "hidden" && k.kotor) void simpanSekarang();
    };
    window.addEventListener("beforeunload", tahan);
    document.addEventListener("visibilitychange", sembunyi);
    return () => {
      window.removeEventListener("beforeunload", tahan);
      document.removeEventListener("visibilitychange", sembunyi);
      if (k.kotor) void simpanSekarang();
    };
  }, [simpanSekarang]);

  return { isi, ubah, keadaan, simpan, galat, pesan, sibuk, simpanSekarang, lakukan, pakaiYangIni };
}
