// Jenis acara, dipakai bersama halaman, dashboard, dan pemeriksa isian. Tanpa impor, jadi aman untuk komponen klien.
export const JENIS_AGENDA = [
  { slug: "konser", nama: "Konser", ikon: "musik" },
  { slug: "seni", nama: "Seni dan Hiburan", ikon: "film" },
  { slug: "melayu", nama: "Seni Melayu", ikon: "budaya" },
  { slug: "komunitas", nama: "Komunitas", ikon: "komunitas" },
  { slug: "kota", nama: "Agenda Kota", ikon: "penanda" },
  { slug: "keagamaan", nama: "Keagamaan", ikon: "acara" },
  { slug: "olahraga", nama: "Olahraga", ikon: "olahraga" },
  { slug: "pameran", nama: "Pameran", ikon: "museum" },
] as const;

export const jenisAgenda = (slug: string) => JENIS_AGENDA.find((j) => j.slug === slug) ?? JENIS_AGENDA[4];
