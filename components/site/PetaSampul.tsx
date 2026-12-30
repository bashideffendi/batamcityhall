"use client";

import type OpenSeadragon from "openseadragon";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import {
  type Area,
  aturZoomTempat,
  cariTempat,
  type DataTempat,
  formatRating,
  gabungData,
  gabungNomor,
  type Grup,
  type Kanvas,
  type Kategori,
  muatRute,
  muatTempat,
  type Penanda,
  type Pilihan,
  pasangKanvas,
  pasangPenanda,
  pasangPilihan,
  type Tempat,
  type TempatPilihan,
  tautanGoogle,
  terbangKe,
  titikTampak,
  warnaDari,
  warnaKategori,
} from "@/components/site/lapisanTempat";
import { type Laut, pasangLaut } from "@/components/site/lautAnime";
import PanelTempat, { Bintang, type IsiPanel } from "@/components/site/PanelTempat";
import DeretTempat, { TEMPAT_PILIHAN } from "@/components/site/TempatPilihan";
import { PETA_SAMPUL } from "@/lib/peta-sampul";

// Peta isometrik interaktif di sampul beranda (purwarupa 9 Nov 2026, contoh dari pemilik: yadongxie.com/lab/san-francisco).
// - Layar dengan tetikus: peta di sampul langsung bisa digeser; gulir biasa tetap menggulir halaman, Ctrl/Cmd+gulir
//   memperbesar (mode kooperatif OpenSeadragon 6, seperti peta Google di dalam halaman).
// - Layar sentuh: sampul tetap gambar biasa supaya hemat kuota; peta baru dimuat saat Jelajahi Peta ditekan.
// - Jelajahi Peta: layar penuh dengan peta kecil di pojok; posisi disimpan di alamat (#x,y,zoom) supaya bisa dibagikan.
// - Tempat untuk Dilihat (pola miniWorld, 11 Des 2026): deretan kartu di bawah peta; kartu atau label tempat itu
//   menerbangkan kamera ke sana dan membuka panel info (#tempat=<id> di alamat). Semua penanda membuka panel yang sama.
// Gambar sampul (<img> di SampulBeranda) tetap tampil sampai ubin peta selesai digambar.

// Peta Barelang dari Cloudflare Pages (lib/peta-sampul.ts). Env NEXT_PUBLIC_SAMPUL_* menimpa tiap nilai untuk uji lokal,
// mis. ubin versi baru dari server lokal barelang-iso http://127.0.0.1:8765/<versi>/barelang.dzi. Ubin dari asal lain
// dimuat dengan CORS.
const DZI = process.env.NEXT_PUBLIC_SAMPUL_DZI || PETA_SAMPUL.dzi;
const LINTAS_ASAL = /^https?:\/\//.test(DZI);
const JUDUL = process.env.NEXT_PUBLIC_SAMPUL_JUDUL || PETA_SAMPUL.judul;
const NAMA_PETA = JUDUL;
/**
 * Bingkai sampul di peta besar, dalam piksel gambar "x0,y0,x1,y1" (kosong = seluruh gambar): area gambar sampul
 * (Harbour Bay dan Nagoya), supaya peta muncul tepat di tempat gambarnya.
 */
const BINGKAI = (process.env.NEXT_PUBLIC_SAMPUL_BINGKAI || PETA_SAMPUL.bingkai).split(",").map(Number);
const ADA_BINGKAI =
  BINGKAI.length === 4 && BINGKAI.every(Number.isFinite) && BINGKAI[2] > BINGKAI[0] && BINGKAI[3] > BINGKAI[1];
/** Warna laut peta: latar di luar tepi gambar saat Jelajahi diperkecil penuh, supaya laut tidak berhenti di tepi persegi. */
const LATAR = process.env.NEXT_PUBLIC_SAMPUL_LATAR || PETA_SAMPUL.latar;
/** Lapisan tempat di Jelajahi (direktori Google Maps pemilik). */
const POI = process.env.NEXT_PUBLIC_SAMPUL_POI || PETA_SAMPUL.poi;
/** Lapisan data kota (kecamatan, perumahan, rusunawa, taman, Kebun Raya, waduk, puncak bukit, kawasan industri, mode malam). */
const KOTA = process.env.NEXT_PUBLIC_SAMPUL_KOTA || PETA_SAMPUL.kota;
/** Sama dengan object-position gambar sampul (50% 50%), supaya peta muncul tepat di tempat gambarnya. */
const POSISI_X = 0.5;
const POSISI_Y = 0.5;
const POLA_HASH = /^#(\d+),(\d+),(\d*\.?\d+)$/;
const JUDUL_GRUP: Record<Grup, string> = { tempat: "Tempat", kota: "Data Kota", bus: "Trans Batam" };

const POLA_TEMPAT = /^#tempat=([a-z0-9-]+)$/;

type Keadaan = "diam" | "muat" | "siap" | "gagal";

type OSD = typeof OpenSeadragon;

/** minZoomLevel ada di Viewport OpenSeadragon tetapi belum ada di tipenya. */
const aturZoomMin = (v: OpenSeadragon.Viewer, z: number) => {
  (v.viewport as unknown as { minZoomLevel: number }).minZoomLevel = z;
};

const tenang = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.gerak === "tenang";
const pakaiTetikus = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export default function PetaSampul() {
  const wadah = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);
  const osdRef = useRef<OSD | null>(null);
  const tombolJelajah = useRef<HTMLButtonElement>(null);
  const tombolTutup = useRef<HTMLButtonElement>(null);
  const [keadaan, setKeadaan] = useState<Keadaan>("diam");
  const [jelajah, setJelajah] = useState(false);
  const jelajahRef = useRef(false);
  const tujuanAwal = useRef<{ x: number; y: number; z: number } | null>(null);
  const [dataTempat, setDataTempat] = useState<DataTempat | null>(null);
  const [tempatPilih, setTempatPilih] = useState<Tempat | null>(null);
  const [sembunyi, setSembunyi] = useState<Kategori[]>([]);
  const [hanyaRek, setHanyaRek] = useState(false);
  const [cari, setCari] = useState("");
  /** Panel saringan lapisan; tertutup saat dibuka supaya peta tidak tertutup deretan tombol (pemilik 11 Nov 2026). */
  const [panel, setPanel] = useState(false);
  const panelRef = useRef(false);
  const tombolLapisan = useRef<HTMLButtonElement>(null);
  const penanda = useRef<Penanda | null>(null);
  const kanvas = useRef<Kanvas | null>(null);
  /** Laut anime di peta utama dan peta kecil. */
  const laut = useRef<Laut[]>([]);
  const [lautUbin, setLautUbin] = useState(false);
  const sembunyiRef = useRef<Kategori[]>([]);
  const akar = useRef<HTMLDivElement>(null);
  /** Tempat untuk Dilihat yang sedang dibuka di panel (terpisah dari tempatPilih, penanda tempat biasa). */
  const [pilihan, setPilihan] = useState<TempatPilihan | null>(null);
  const pilihanRef = useRef<TempatPilihan | null>(null);
  const lapisPilihan = useRef<Pilihan | null>(null);
  const tempatAwalPilihan = useRef<TempatPilihan | null>(null);
  /** Gerak kamera yang menunggu panel dirender (ukuran panel menentukan area peta yang bebas). */
  const antre = useRef<{ titik: number[]; kotak: number[]; zoom?: number; bilaTertutup?: boolean } | null>(null);
  const [giliran, setGiliran] = useState(0);
  /** Elemen yang membuka panel; fokus kembali ke sana saat panel ditutup. */
  const pemicu = useRef<HTMLElement | null>(null);
  const adaPanel = useRef(false);

  /**
   * Bingkai seperti object-fit: contain di tengah (atas seluruh gambar, atau BINGKAI bila diisi): Batam, Rempang, dan
   * Galang selalu tampil utuh, di laptop maupun HP tegak; sisanya laut (pemilik 11 Nov 2026).
   */
  const bingkaiSampul = useCallback(() => {
    const v = viewerRef.current;
    const O = osdRef.current;
    const el = wadah.current;
    if (!v || !O || !el) return null;
    const ukuran = v.world.getItemAt(0)?.getContentSize();
    if (!ukuran) return null;
    // Koordinat viewport OpenSeadragon: lebar gambar = 1.
    const [x0, y0, x1, y1] = ADA_BINGKAI ? BINGKAI : [0, 0, ukuran.x, ukuran.y];
    const bx = x0 / ukuran.x;
    const by = y0 / ukuran.x;
    const bw = (x1 - x0) / ukuran.x;
    const bh = (y1 - y0) / ukuran.x;
    const rasio = el.clientHeight / Math.max(1, el.clientWidth);
    if (rasio < bh / bw) {
      const lebar = bh / rasio;
      return new O.Rect(bx + (bw - lebar) * POSISI_X, by, lebar, bh);
    }
    const tinggi = rasio * bw;
    return new O.Rect(bx, by + (bh - tinggi) * POSISI_Y, bw, tinggi);
  }, []);

  const tulisHash = useCallback(() => {
    const v = viewerRef.current;
    const O = osdRef.current;
    // Sebelum gambar terbuka koordinatnya belum ada (dulu menulis "#1,1,516" yang membuka peta kosong bila dimuat ulang).
    if (!v || !O || !jelajahRef.current || !v.world.getItemCount()) return;
    // Selama satu Tempat untuk Dilihat terbuka, alamatnya menunjuk tempat itu (bisa dibagikan), bukan posisi kamera.
    if (pilihanRef.current) {
      history.replaceState(null, "", `#tempat=${pilihanRef.current.id}`);
      return;
    }
    const pusat = v.viewport.viewportToImageCoordinates(v.viewport.getCenter(true));
    const zoom = v.viewport.viewportToImageZoom(v.viewport.getZoom(true));
    history.replaceState(null, "", `#${Math.round(pusat.x)},${Math.round(pusat.y)},${zoom.toFixed(4)}`);
  }, []);

  const ambilPemicu = () => {
    const el = document.activeElement;
    pemicu.current = el instanceof HTMLElement && el !== document.body ? el : null;
  };

  /** Kartu atau label Tempat untuk Dilihat: tandai, buka panel, lalu kamera terbang setelah panel dirender. */
  const pilihPilihan = useCallback(
    (t: TempatPilihan) => {
      ambilPemicu();
      pilihanRef.current = t;
      lapisPilihan.current?.tandai(t.id);
      setPanel(false);
      setTempatPilih(null);
      setPilihan(t);
      antre.current = { titik: t.px, kotak: t.kotak };
      setGiliran((g) => g + 1);
      tulisHash();
    },
    [tulisHash],
  );

  /** Penanda tempat biasa atau batas data kota: panel yang sama; kamera hanya bergeser bila titiknya tertutup panel. */
  const pilihPoi = useCallback(
    (t: Tempat) => {
      ambilPemicu();
      pilihanRef.current = null;
      lapisPilihan.current?.tandai(null);
      setPanel(false);
      setPilihan(null);
      setTempatPilih(t);
      antre.current = { titik: [t.x, t.y], kotak: [t.x, t.y, t.x, t.y], bilaTertutup: true };
      setGiliran((g) => g + 1);
      tulisHash();
    },
    [tulisHash],
  );

  const tutupPanel = useCallback(() => {
    pilihanRef.current = null;
    lapisPilihan.current?.tandai(null);
    setPilihan(null);
    setTempatPilih(null);
    tulisHash();
    const el = pemicu.current;
    pemicu.current = null;
    if (el?.isConnected && el.offsetParent !== null) el.focus();
  }, [tulisHash]);

  /** Tombol ✕, Selesai, dan Esc menutup pilihan lapisan saja; petanya tetap terbuka dan fokus kembali ke Lapisan. */
  const tutupLapisan = useCallback(() => {
    setPanel(false);
    tombolLapisan.current?.focus();
  }, []);

  /** Area peta yang tidak tertutup nama peta, panel info, dan deretan kartu (piksel elemen penampil). */
  const areaBebas = useCallback((): Area | null => {
    const el = wadah.current;
    const induk = akar.current;
    if (!el || !induk) return null;
    const r = el.getBoundingClientRect();
    const a = { x0: 0, y0: 0, x1: r.width, y1: r.height };
    const judul = induk.querySelector(".bch-peta-jelajah-judul")?.getBoundingClientRect();
    if (judul) a.y0 = judul.bottom - r.top + 8;
    const deret = induk.querySelector(".bch-tempat-deret")?.getBoundingClientRect();
    if (deret) a.y1 = Math.min(a.y1, deret.top - r.top - 8);
    const panel = induk.querySelector(".bch-tempat-panel")?.getBoundingClientRect();
    if (panel) {
      // Panel samping di layar lebar; lembar bawah di ponsel.
      if (panel.width < r.width * 0.6) a.x1 = Math.min(a.x1, panel.left - r.left - 12);
      else a.y1 = Math.min(a.y1, panel.top - r.top - 8);
    }
    return a;
  }, []);

  /** Tempat, data kota, dan garis rute Trans Batam. Penandanya hanya terlihat di Jelajahi, jadi datanya (sekitar 270 KB)
   *  baru diambil saat Jelajahi dibuka pertama kali. Yang gagal dimuat dilewati. */
  const lapisanDiminta = useRef(false);
  const muatLapisan = useCallback(() => {
    const O = osdRef.current;
    const v = viewerRef.current;
    if (!O || !v || lapisanDiminta.current) return;
    lapisanDiminta.current = true;
    const sumber = [POI, KOTA].filter((u): u is string => Boolean(u));
    const janji = [...sumber.map((u) => muatTempat(u)), muatRute()].map((j) => j.catch(() => null));
    void Promise.all(janji).then((hasil) => {
      const d = gabungData(hasil.filter((x): x is DataTempat => x !== null));
      if (!d || viewerRef.current !== v) return;
      // Yang mati saat dibuka (bawaan_sembunyi di data): rumah sakit, spa, darurat, dan semua data kota.
      sembunyiRef.current = d.bawaanSembunyi;
      penanda.current = pasangPenanda(O, v, d, pilihPoi, () => lapisPilihan.current?.rapikan() ?? []);
      // Klik peta saat pilihan lapisan terbuka hanya menutup pilihan itu, tidak membuka info wilayah di bawahnya.
      kanvas.current = pasangKanvas(O, v, d, () => sembunyiRef.current, (t) => {
        if (!panelRef.current) pilihPoi(t);
      });
      setSembunyi(d.bawaanSembunyi);
      setDataTempat(d);
    });
  }, [pilihPoi]);

  const buatPenampil = useCallback(async () => {
    if (viewerRef.current || !wadah.current) return;
    setKeadaan("muat");
    try {
      const O = (await import("openseadragon")).default;
      osdRef.current = O;
      O.setString("GestureHints.Scroll", "Tekan {0} sambil menggulir untuk memperbesar peta");
      O.setString("GestureHints.Touch", "Pakai dua jari untuk menggeser peta");
      const diam = tenang();
      // HP (layar sentuh): drawer WebGL dengan resolusi layar penuh (DPR 2-3) patah-patah dan mengunduh ubin terlalu
      // tajam. Diukur di HP tiruan (CPU 4x lebih lambat): WebGL ±5 bingkai/detik dan 12 MB, canvas dengan kepadatan
      // piksel 1,5 ±60 bingkai/detik dan 8 MB untuk tampilan jalan yang sama (pemilik 11 Nov 2026: "berat kali di hape").
      const hp = !pakaiTetikus();
      // pixelDensityRatio dibaca drawer saat mengukur kanvas; di tipe OpenSeadragon tertulis hanya-baca.
      if (hp) (O as unknown as { pixelDensityRatio: number }).pixelDensityRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      const v = O({
        element: wadah.current,
        tileSources: DZI,
        ...(hp ? { drawer: "canvas" } : {}),
        // Drawer WebGL menolak gambar lintas asal tanpa CORS.
        ...(LINTAS_ASAL ? { crossOriginPolicy: "Anonymous" as const } : {}),
        showNavigationControl: false,
        showNavigator: true,
        navigatorPosition: "BOTTOM_LEFT",
        navigatorSizeRatio: 0.16,
        navigatorAutoFade: false,
        visibilityRatio: 1,
        constrainDuringPan: true,
        maxZoomPixelRatio: 3,
        imageSmoothingEnabled: false,
        animationTime: diam ? 0 : 0.9,
        springStiffness: diam ? 100 : 6.5,
        tabIndex: -1,
        gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true, flickEnabled: !diam },
        gestureSettingsTouch: { pinchToZoom: true, dblClickToZoom: true, flickEnabled: !diam },
        // Mode kooperatif: halaman tetap bisa digulir saat peta di sampul (opsi OpenSeadragon 6, belum ada di tipe).
        ...({ cooperativeGestures: !jelajahRef.current } as object),
      } as OpenSeadragon.Options);
      viewerRef.current = v;
      v.addHandler("open", () => {
        const awal = tujuanAwal.current;
        const ukuran = v.world.getItemAt(0)?.getContentSize();
        if (awal && ukuran) {
          v.viewport.zoomTo(v.viewport.imageToViewportZoom(awal.z), undefined, true);
          v.viewport.panTo(v.viewport.imageToViewportCoordinates(new O.Point(awal.x, awal.y)), true);
        } else {
          const b = bingkaiSampul();
          if (b) v.viewport.fitBounds(b, true);
        }
        // Di sampul peta tidak bisa diperkecil melewati bingkainya; di Jelajahi bisa sampai seluruh peta terlihat.
        if (!jelajahRef.current) aturZoomMin(v, v.viewport.getZoom(true));
        v.world.getItemAt(0)?.addOnceHandler("fully-loaded-change", () => setKeadaan("siap"));
        if (wadah.current) aturZoomTempat(wadah.current, v.viewport.viewportToImageZoom(v.viewport.getZoom(true)));
        if (jelajahRef.current) tulisHash();
        if (!laut.current.length) {
          laut.current.push(pasangLaut(O, v, (bisa) => setLautUbin(!bisa)));
          const kecil = v.navigator as OpenSeadragon.Viewer | undefined;
          // Peta kecil hanya tampil di layar bertetikus.
          if (kecil && pakaiTetikus()) laut.current.push(pasangLaut(O, kecil));
        }
        lapisPilihan.current ??= pasangPilihan(O, v, TEMPAT_PILIHAN, pilihPilihan);
        // Kartu bisa diklik sebelum gambar peta terbuka: tandai pilihannya sekarang dan jalankan kamera yang tertunda.
        lapisPilihan.current.tandai(pilihanRef.current?.id ?? null);
        // Alamat #tempat=<id>: peta dibuka utuh, lalu terbang ke tempat itu.
        const awalPilihan = tempatAwalPilihan.current;
        tempatAwalPilihan.current = null;
        if (awalPilihan) pilihPilihan(awalPilihan);
        else if (antre.current) setGiliran((g) => g + 1);
        if (jelajahRef.current) muatLapisan();
      });
      v.addHandler("open-failed", () => setKeadaan("gagal"));
      // Pixel art: tajam saat diperbesar, halus saat diperkecil supaya tidak bergerigi.
      v.addHandler("zoom", () => {
        const z = v.viewport.viewportToImageZoom(v.viewport.getZoom(true));
        v.drawer.setImageSmoothingEnabled(z < 1);
        if (wadah.current) aturZoomTempat(wadah.current, z);
      });
      // Event "zoom" hanya sekali di awal animasi (mis. tombol +/-): tingkat penanda diperbarui tiap bingkai juga.
      v.addHandler("update-viewport", () => {
        if (wadah.current) aturZoomTempat(wadah.current, v.viewport.viewportToImageZoom(v.viewport.getZoom(true)));
      });
      v.addHandler("animation-finish", tulisHash);
      // Klik (bukan seret) di peta menutup pilihan lapisan.
      v.addHandler("canvas-click", (e) => {
        if (e.quick) setPanel(false);
      });
      // label yang bertumpuk disembunyikan setelah peta berhenti bergerak (bukan tiap bingkai)
      v.addHandler("animation-finish", () =>
        penanda.current ? penanda.current.rapikanLabel() : lapisPilihan.current?.rapikan(),
      );
    } catch {
      setKeadaan("gagal");
    }
  }, [bingkaiSampul, tulisHash, pilihPilihan, muatLapisan]);

  const janjiMuat = useRef<Promise<void> | null>(null);
  const muat = useCallback(() => {
    // Satu penampil saja, walau Jelajahi ditekan saat peta masih dimuat.
    janjiMuat.current ??= buatPenampil();
    return janjiMuat.current;
  }, [buatPenampil]);

  const buka = useCallback(async () => {
    jelajahRef.current = true;
    setJelajah(true);
    await muat();
    const v = viewerRef.current as (OpenSeadragon.Viewer & { setCooperativeGestures?: (b: boolean) => void }) | null;
    if (!v) return;
    v.setCooperativeGestures?.(false);
    aturZoomMin(v, 0);
    if (v.canvas) v.canvas.tabIndex = 0;
    if (v.isOpen()) muatLapisan();
    tulisHash();
  }, [muat, muatLapisan, tulisHash]);

  const tutup = useCallback(() => {
    jelajahRef.current = false;
    setJelajah(false);
    setPanel(false);
    setTempatPilih(null);
    setPilihan(null);
    pilihanRef.current = null;
    pemicu.current = null;
    lapisPilihan.current?.tandai(null);
    history.replaceState(null, "", location.pathname + location.search);
    const v = viewerRef.current as (OpenSeadragon.Viewer & { setCooperativeGestures?: (b: boolean) => void }) | null;
    if (!v) return;
    v.setCooperativeGestures?.(true);
    if (v.canvas) v.canvas.tabIndex = -1;
    const b = bingkaiSampul();
    if (b) {
      v.viewport.fitBounds(b, true);
      aturZoomMin(v, v.viewport.getZoom(true));
    }
  }, [bingkaiSampul]);

  // Setelah Jelajahi ditutup, fokus kembali ke tombol yang membukanya (tombolnya baru ada lagi setelah dirender).
  const pernahJelajah = useRef(false);
  useEffect(() => {
    if (jelajah) pernahJelajah.current = true;
    else if (pernahJelajah.current) tombolJelajah.current?.focus();
  }, [jelajah]);

  // Dimuat setelah halaman tenang, hanya di layar bertetikus; alamat berposisi langsung membuka Jelajahi.
  useEffect(() => {
    const m = location.hash.match(POLA_HASH);
    const mt = location.hash.match(POLA_TEMPAT);
    const awal = mt ? TEMPAT_PILIHAN.find((t) => t.id === mt[1]) : undefined;
    if (m || awal) {
      if (m) tujuanAwal.current = { x: Number(m[1]), y: Number(m[2]), z: Number(m[3]) };
      if (awal) {
        tempatAwalPilihan.current = awal;
        pilihanRef.current = awal;
      }
      // Dibuka setelah gambar pertama, bukan di tengah effect.
      const f = requestAnimationFrame(() => void buka());
      return () => cancelAnimationFrame(f);
    }
    if (!pakaiTetikus()) return;
    const tunda = "requestIdleCallback" in window ? window.requestIdleCallback(() => void muat()) : null;
    const cadangan = tunda === null ? window.setTimeout(() => void muat(), 1200) : null;
    return () => {
      if (tunda !== null) window.cancelIdleCallback(tunda);
      if (cadangan !== null) window.clearTimeout(cadangan);
    };
  }, [buka, muat]);

  useEffect(
    () => () => {
      penanda.current?.hapus();
      penanda.current = null;
      lapisPilihan.current?.hapus();
      lapisPilihan.current = null;
      kanvas.current?.hapus();
      kanvas.current = null;
      for (const l of laut.current) l.hapus();
      laut.current = [];
      viewerRef.current?.destroy();
      viewerRef.current = null;
    },
    [],
  );

  // Selama Jelajahi: halaman di belakang tidak tergulir, fokus ke tombol Keluar Peta. Esc menutup yang paling
  // atas dulu: pilihan lapisan, panel info, lalu Jelajahi.
  useEffect(() => {
    if (!jelajah) return;
    const html = document.documentElement;
    const lama = html.style.overflow;
    html.style.overflow = "hidden";
    tombolTutup.current?.focus();
    const tekan = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (panelRef.current) tutupLapisan();
      else if (adaPanel.current) tutupPanel();
      else tutup();
    };
    window.addEventListener("keydown", tekan);
    return () => {
      html.style.overflow = lama;
      window.removeEventListener("keydown", tekan);
    };
  }, [jelajah, tutup, tutupPanel, tutupLapisan]);

  // Kamera bergerak setelah panel dirender, karena ukurannya menentukan area peta yang tidak tertutup.
  useEffect(() => {
    const tugas = antre.current;
    const v = viewerRef.current;
    const O = osdRef.current;
    if (!tugas || !v || !O || !jelajah || !v.world.getItemCount()) return;
    antre.current = null;
    const f = requestAnimationFrame(() => {
      const area = areaBebas();
      if (!area) return;
      if (tugas.bilaTertutup && titikTampak(O, v, tugas.titik, area)) return;
      const zoom = tugas.zoom ?? (tugas.bilaTertutup ? v.viewport.viewportToImageZoom(v.viewport.getZoom(true)) : undefined);
      terbangKe(O, v, tugas.titik, tugas.kotak, area, { zoom, langsung: tenang() });
    });
    return () => cancelAnimationFrame(f);
  }, [giliran, jelajah, areaBebas]);

  // Saringan kategori: kelas di penanda yang sudah ada, tanpa membuat ulang overlay.
  useEffect(() => {
    sembunyiRef.current = sembunyi;
    penanda.current?.saring(sembunyi, hanyaRek);
    kanvas.current?.gambar();
    requestAnimationFrame(() => penanda.current?.rapikanLabel());
  }, [sembunyi, hanyaRek, dataTempat]);

  /** Hasil cari dipilih: kategorinya dinyalakan, panel info dibuka, peta terbang ke tempat itu. */
  const pilihHasil = (t: Tempat) => {
    setSembunyi((s) => s.filter((k) => k !== t.kategori));
    setCari("");
    pilihPoi(t);
    antre.current = { titik: [t.x, t.y], kotak: [t.x, t.y, t.x, t.y], zoom: 0.45 };
  };
  const hasilCari = dataTempat ? cariTempat(dataTempat, cari) : [];

  const alihKategori = (k: Kategori) => {
    setSembunyi((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
    if (tempatPilih?.kategori === k) setTempatPilih(null);
  };

  // "Hapus semua" mematikan semua lapisan (tempat dan data kota) supaya pengunjung bisa memilih hanya yang ia mau;
  // bila semuanya sudah mati, tombol yang sama menjadi "Atur ulang" ke pilihan awal (permintaan pemilik 11 Nov 2026).
  const adaYangMenyala =
    !!dataTempat && (Object.keys(dataTempat.kategori) as Kategori[]).some((k) => !sembunyi.includes(k));
  const jumlahMenyala = dataTempat
    ? (Object.keys(dataTempat.kategori) as Kategori[]).filter((k) => !sembunyi.includes(k)).length
    : 0;
  const hapusSemua = () => {
    if (!dataTempat) return;
    setSembunyi(Object.keys(dataTempat.kategori) as Kategori[]);
    setHanyaRek(false);
    setTempatPilih(null);
  };
  const aturUlang = () => {
    if (!dataTempat) return;
    setSembunyi(dataTempat.bawaanSembunyi);
    setHanyaRek(false);
  };
  /** Satu kelompok sekaligus, mis. mematikan semua tempat supaya tinggal jalur bus (pemilik 28 Des 2026). */
  const alihGrup = (ks: Kategori[], nyalakan: boolean) => {
    setSembunyi((s) => (nyalakan ? s.filter((k) => !ks.includes(k)) : [...new Set([...s, ...ks])]));
    if (!nyalakan && tempatPilih && ks.includes(tempatPilih.kategori)) setTempatPilih(null);
  };
  const alihLapisan = () => {
    // Di layar sempit pilihan lapisan dan info tempat akan bertumpuk: hanya satu yang terbuka.
    if (!panel && window.matchMedia("(max-width: 900px)").matches && adaPanel.current) {
      pemicu.current = null;
      tutupPanel();
    }
    setPanel(!panel);
  };

  const isiPanel: IsiPanel | null = pilihan
    ? {
        jenis: pilihan.jenis,
        warna: pilihan.warna,
        nama: pilihan.nama,
        ringkasan: pilihan.ringkasan,
        asal: `Diringkas dari ${pilihan.sumber}`,
        lat: pilihan.lat,
        lng: pilihan.lng,
        titik: pilihan.nama_titik,
        streetView: true,
        google: tautanGoogle(pilihan),
      }
    : tempatPilih && dataTempat
      ? {
          jenis: dataTempat.kategori[tempatPilih.kategori] ?? tempatPilih.kategori,
          warna: warnaKategori(tempatPilih.kategori),
          nama: tempatPilih.nama,
          rekomendasi: tempatPilih.rekomendasi,
          ...(tempatPilih.info
            ? { info: tempatPilih.info.split("\n") }
            : { ulasan: tempatPilih.ulasan > 0 ? formatRating(tempatPilih) : null }),
          asal: tempatPilih.sumber ? `Data dari ${tempatPilih.sumber}` : undefined,
          lat: tempatPilih.lat,
          lng: tempatPilih.lng,
          // Street View untuk tempat; batas wilayah data kota (kecamatan, perumahan) cukup Google Maps.
          streetView: dataTempat.grup[tempatPilih.kategori] !== "kota",
          google: tautanGoogle(tempatPilih),
        }
      : null;

  useEffect(() => {
    adaPanel.current = isiPanel !== null;
    panelRef.current = panel;
  });

  const zoom = (faktor: number) => {
    const v = viewerRef.current;
    if (!v) return;
    v.viewport.zoomBy(faktor, undefined, tenang());
    v.viewport.applyConstraints(tenang());
  };

  return (
    <div
      ref={akar}
      className="bch-peta-sampul"
      style={{ "--bch-peta-laut": lautUbin ? PETA_SAMPUL.latarUbin : LATAR } as CSSProperties}
      data-laut={lautUbin ? "ubin" : undefined}
      data-keadaan={keadaan}
      data-jelajah={jelajah ? "" : undefined}
      data-panel={jelajah && isiPanel ? "" : undefined}
      data-lapisan={jelajah && panel ? "" : undefined}
      role={jelajah ? "dialog" : undefined}
      aria-modal={jelajah ? true : undefined}
      aria-label={jelajah ? "Jelajahi Peta" : undefined}
    >
      <div
        ref={wadah}
        className="bch-peta-sampul-osd"
        // Di sampul peta ini hiasan (gambar sampul sudah punya teks alternatif). Di Jelajahi ia peta yang dikendalikan
        // dengan seret, cubit, tombol panah, dan +/− milik OpenSeadragon.
        aria-hidden={jelajah ? undefined : true}
        role={jelajah ? "application" : undefined}
        aria-label={
          jelajah
            ? `Peta isometrik ${NAMA_PETA}. Seret untuk menggeser, tombol panah dan plus minus untuk menjelajah.`
            : undefined
        }
      />
      {jelajah && (
        <div className="bch-peta-jelajah-atas">
          <div className="bch-peta-jelajah-kiri">
            <p className="bch-peta-jelajah-judul">{JUDUL}</p>
            {dataTempat && (
              <div className="bch-poi-alat">
                <div className="bch-poi-cari" role="search">
                  <input
                    type="search"
                    className="bch-poi-cari-isian"
                    placeholder="Cari tempat"
                    aria-label="Cari tempat di peta"
                    value={cari}
                    onChange={(e) => setCari(e.target.value)}
                    onFocus={() => setPanel(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && hasilCari[0]) pilihHasil(hasilCari[0]);
                      if (e.key === "Escape" && cari) {
                        // Esc pertama hanya mengosongkan isian, tidak ikut menutup peta.
                        e.stopPropagation();
                        setCari("");
                      }
                    }}
                  />
                  {hasilCari.length > 0 && (
                    <ul className="bch-poi-cari-hasil" aria-label="Hasil pencarian">
                      {hasilCari.map((t) => (
                        <li key={`${t.kategori}-${t.nama}-${t.x}`}>
                          <button type="button" onClick={() => pilihHasil(t)}>
                            <span
                              className="bch-poi-titik"
                              aria-hidden="true"
                              style={{ "--poi-warna": warnaKategori(t.kategori) } as CSSProperties}
                            />
                            <span className="bch-poi-cari-nama">{t.nama}</span>
                            <span className="bch-poi-cari-jenis">{dataTempat.kategori[t.kategori]}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button
                  ref={tombolLapisan}
                  type="button"
                  className="bch-poi-hapus bch-poi-lapisan"
                  aria-expanded={panel}
                  aria-controls="bch-poi-panel"
                  onClick={alihLapisan}
                >
                  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                    <path d="M8 2 1.8 5.2 8 8.4l6.2-3.2zM1.8 8 8 11.2 14.2 8M1.8 10.8 8 14l6.2-3.2" />
                  </svg>
                  Lapisan
                  <span className="bch-poi-jumlah">
                    {jumlahMenyala}
                  </span>
                  <svg className="bch-poi-lapisan-panah" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <path d="M3 6l5 5 5-5" />
                  </svg>
                </button>
              </div>
            )}
            {dataTempat && (
              <section id="bch-poi-panel" className="bch-poi-panel" aria-label="Pilihan lapisan peta" hidden={!panel}>
                <div className="bch-poi-panel-atas">
                  <p className="bch-poi-panel-judul">Tampilkan di Peta</p>
                  {/* Satu-satunya "Hapus Semua": mematikan tempat, data kota, dan koridor sekaligus. */}
                  <button
                    type="button"
                    className="bch-poi-teks"
                    onClick={adaYangMenyala ? hapusSemua : aturUlang}
                    title={adaYangMenyala ? "Matikan semua lapisan" : "Kembalikan pilihan awal"}
                  >
                    {adaYangMenyala ? "Hapus Semua" : "Atur Ulang"}
                  </button>
                  <button
                    type="button"
                    className="bch-poi-panel-tutup"
                    onClick={tutupLapisan}
                    aria-label="Tutup pilihan lapisan"
                  >
                    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                    </svg>
                  </button>
                </div>
                <div className="bch-poi-panel-isi">
                  {(["tempat", "kota", "bus"] as const).map((grup) => {
                    const ks = (Object.keys(dataTempat.kategori) as Kategori[]).filter(
                      (k) => dataTempat.grup[k] === grup,
                    );
                    if (!ks.length) return null;
                    const judul = JUDUL_GRUP[grup];
                    const draf = ks.filter((k) => dataTempat.draf.includes(k)).map((k) => dataTempat.kategori[k]);
                    const menyala = ks.some((k) => !sembunyi.includes(k));
                    return (
                      <div key={grup} className="bch-poi-saring" role="group" aria-label={`${judul} di peta`}>
                        <div className="bch-poi-grup-kepala">
                          <span className="bch-poi-grup">{judul}</span>
                          <button
                            type="button"
                            className="bch-poi-teks"
                            // Mode Malam mengubah seluruh peta, jadi tidak ikut "Tampilkan".
                            onClick={() => alihGrup(menyala ? ks : ks.filter((k) => k !== "malam"), !menyala)}
                            aria-label={`${menyala ? "Sembunyikan" : "Tampilkan"} ${judul}`}
                          >
                            {menyala ? "Sembunyikan" : "Tampilkan"}
                          </button>
                        </div>
                        {grup === "tempat" && dataTempat.tempat.some((x) => x.rekomendasi) && (
                          <button
                            type="button"
                            className="bch-poi-chip bch-poi-chip-rek"
                            aria-pressed={hanyaRek}
                            onClick={() => setHanyaRek((v) => !v)}
                            title="Hanya tempat dengan rating dan jumlah ulasan tinggi"
                          >
                            <span className="bch-poi-chip-bintang" aria-hidden="true">
                              <Bintang />
                            </span>
                            Rekomendasi Saja
                          </button>
                        )}
                        {ks.map((k) => (
                          <button
                            key={k}
                            type="button"
                            className="bch-poi-chip"
                            data-k={k}
                            aria-pressed={!sembunyi.includes(k)}
                            onClick={() => alihKategori(k)}
                            title={dataTempat.keterangan[k]}
                            style={{ "--poi-warna": warnaDari(dataTempat, k) } as CSSProperties}
                          >
                            <span className="bch-poi-titik" aria-hidden="true" />
                            {dataTempat.kategori[k]}
                          </button>
                        ))}
                        {draf.length > 0 && (
                          <p className="bch-poi-catatan">
                            {gabungNomor(draf)} disusun dari Peta Bus Batam, Google Maps, dan pengecekan sendiri. Letak halte di
                            lapangan bisa berbeda.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="bch-poi-panel-bawah">
                  <span className="bch-poi-ringkas">
                    {jumlahMenyala ? `${jumlahMenyala} lapisan tampil` : "Belum ada yang dipilih"}
                  </span>
                  <button type="button" className="bch-poi-selesai" onClick={tutupLapisan}>
                    Selesai
                  </button>
                </div>
              </section>
            )}
          </div>
          {/* Kotak putih seperti nama peta dan tombol lain di atas peta isometrik (penyelarasan 12 Nov 2026). */}
          <button ref={tombolTutup} type="button" className="bch-peta-jelajahi bch-peta-tutup" onClick={tutup}>
            {/* Panah keluar, bukan ✕: ✕ di layar ini berarti menutup panel (pemilik 28 Des 2026). */}
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
              <path d="M6.5 2.5h-4v11h4M6.5 8h7M10.5 5l3 3-3 3" />
            </svg>
            Keluar Peta
          </button>
        </div>
      )}
      <div className="bch-peta-kendali">
        {(jelajah || keadaan === "siap") && (
          <>
            <button
              type="button"
              className="bch-peta-tombol"
              onClick={() => zoom(1.6)}
              aria-label="Perbesar peta isometrik"
            >
              +
            </button>
            <button
              type="button"
              className="bch-peta-tombol"
              onClick={() => zoom(1 / 1.6)}
              aria-label="Perkecil peta isometrik"
            >
              −
            </button>
          </>
        )}
        {!jelajah && (
          <button ref={tombolJelajah} type="button" className="bch-peta-jelajahi" onClick={() => void buka()}>
            Jelajahi Peta
          </button>
        )}
      </div>
      {jelajah && isiPanel && <PanelTempat isi={isiPanel} onTutup={tutupPanel} />}
      {jelajah && <DeretTempat pilihId={pilihan?.id ?? null} onPilih={pilihPilihan} />}
      {/* Hanya atribusi OpenStreetMap (wajib, ODbL) di pojok kanan bawah seperti peta lain (pemilik 11 Nov 2026:
          "openstreetmap aja"). Keterangan AI dan sumber lapisan ada di Kolofon. */}
      {jelajah && <p className="bch-peta-atribusi">© OpenStreetMap</p>}
      {jelajah && keadaan === "gagal" && <p className="bch-peta-gagal">Peta belum dapat dimuat.</p>}
    </div>
  );
}
