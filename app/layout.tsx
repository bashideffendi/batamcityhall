import type { Metadata, Viewport } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";
import ServiceWorkerRegister from "@/features/langit-laut/components/ServiceWorkerRegister";
import { SITE_NAME, SITE_PRATINJAU, SITE_TAGLINE, SITE_URL } from "@/lib/site";

// Font di-self-host next/font: tidak ada request ke Google dari browser pengguna.
// Newsreader tidak di-preload: peramban mengambilnya begitu CSS terbaca, dan ikon serta angka tidak menunggunya. Tanpa
// ukuran optik (opsz), karena dipakai hanya untuk isi tulisan dan sumbu itu menggandakan beratnya.
const display = Newsreader({
  subsets: ["latin"],
  style: ["normal"],
  display: "swap",
  preload: false,
  variable: "--font-display",
});
// Yang miring satu ketebalan saja, tanpa ukuran optik (24 KB): hanya dipakai di label dan istilah asing
// (--bch-font-miring).
const miring = localFont({
  src: "../node_modules/@fontsource/newsreader/files/newsreader-latin-400-italic.woff2",
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-display-miring",
});
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-sans",
});

const DESC =
  "Radar hujan, CCTV, jadwal feri, rute Trans Batam, tempat makan, berita, dan cerita Kota Batam dalam satu tempat.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: `${SITE_NAME}: ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: DESC,
  openGraph: { type: "website", locale: "id_ID", siteName: SITE_NAME, description: DESC },
  // "./" berarti alamat halaman itu sendiri tanpa kueri, jadi /?tempat=... tetap dihitung sebagai beranda.
  alternates: { canonical: "./", types: { "application/rss+xml": [{ url: "/rss.xml", title: `${SITE_NAME}: Tulisan dan Infografik` }] } },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  ...(SITE_PRATINJAU ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Tema dipasang sebelum paint. Pilihan tersimpan menang; tanpa pilihan ikut prefers-color-scheme, di semua halaman.
// Sampai 29 Des 2026 halaman peta cuaca dan CCTV ikut jam WIB, jadi mendadak gelap setelah pukul 18.00.
const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("bch-theme"),d=document.documentElement,t;if(s==="light"||s==="dark")t=s;else t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.theme=t}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${miring.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#isi" className="sr-only-focusable">
          Langsung ke isi
        </a>
        <SiteNav />
        <main id="isi" tabIndex={-1} className="bch-main">
          {children}
        </main>
        <SiteFooter />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
