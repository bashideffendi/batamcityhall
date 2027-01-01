// Jenis tempat yang tampil sebagai saringan di halaman kategori (PEDOMAN 3.8). Data Google punya ratusan jenis, banyak
// yang isinya satu tempat ("Toko Reparasi Sepatu Boot"), jadi jenis yang dicari warga untuk keperluan yang sama digabung.
// Jenis rinci tetap ada di data dan di baris tempat. Yang tidak terdaftar masuk "Lainnya".
//
// Kunci pertama menjadi alamat halaman (garis bawah menjadi tanda hubung). Pakai jenis yang sudah ada supaya tautan lama
// tetap hidup. Kunci sesudahnya anggotanya, termasuk alamat lama yang dialihkan. Urutan tampil menurut jumlah tempat.
type Kelompok = { id: string; nama: string; anggota: string[] };

/**
 * Kategori yang ikon semua jenisnya sudah ada di public/grafis/jenis/{kategori}/{jenis}.webp (menunggu Codex, pemilik
 * 1 Januari 2027). Ikon tampil serentak satu kategori, supaya tidak ada ubin berikon di samping ubin polos.
 */
const KATEGORI_BERIKON = new Set<string>([]);
export const gambarJenis = (kategori: string, jenis: string) =>
  KATEGORI_BERIKON.has(kategori) ? `/grafis/jenis/${kategori}/${jenis}.webp` : undefined;

const k = (id: string, nama: string, anggota = ""): Kelompok => ({ id, nama, anggota: [id, ...anggota.split(/\s+/).filter(Boolean)] });

export const LAINNYA = "lainnya";

// Kategori tanpa baris di sini (Budaya, Perpustakaan) terlalu sedikit isinya untuk disaring.
const KELOMPOK: Record<string, Kelompok[]> = {
  keamanan_darurat: [
    k("damkar", "Pemadam Kebakaran", "layanan_perlindungan_kebakaran"),
    k("polisi", "Polisi", "polsek polres"),
    k("militer", "TNI", "militer_tni_ad militer_tni_al militer_tni_au fasilitas_militer fasilitas_tentara kantor_pendaftaran_militer"),
  ],
  kesehatan: [
    k("rumah_sakit", "Rumah Sakit", "rs_tipe_b rs_tipe_c rs_tipe_d rs_khusus rsia_tipe_b rsia_tipe_c unit_gawat_darurat"),
    k("puskesmas", "Puskesmas", "puskesmas_rawat_inap puskesmas_non_rawat_inap"),
    k("posyandu", "Posyandu"),
    k("klinik", "Klinik", "kelompok_medis kesehatan konsultan_kesehatan pusat_kesehatan_anak pelayanan_kesehatan_kerja"),
    k("klinik_gigi", "Klinik dan Dokter Gigi", "dokter_gigi"),
    k("dokter", "Dokter", "dokter_umum dokter_kandungan dokter_keluarga dokter_anak dokter_kulit dokter_tht dokter_mata penyakit_dalam"),
    k("apotek", "Apotek"),
    k("optik", "Optik"),
    k("bidan", "Bidan", "pusat_persalinan"),
    k("laboratorium", "Laboratorium Klinik"),
    k("dokter_hewan", "Dokter Hewan"),
    k("terapi", "Terapi dan Psikolog", "terapis_fisik fisioterapi praktisi_pengobatan_alternatif ahli_estetika psikolog psikolog_psikiater"),
  ],
  pemerintahan: [
    k("kantor_kelurahan", "Kantor Lurah"),
    k("kecamatan", "Kantor Camat", "kantor_pemerintah_distrik"),
    k("bank", "Bank", "layanan_perbankan_bisnis lembaga_keuangan koperasi_simpan_pinjam"),
    k("atm", "ATM"),
    k("kantor_pos", "Kantor Pos", "kantor_pos_cabang layanan_e_niaga"),
    k("kua", "KUA", "kemenag"),
    k("bpjs", "BPJS", "bpjs_kes bpjs_tk kantor_jaminan_sosial"),
    k("listrik", "Listrik dan Air", "air_bersih layanan_sanitasi"),
    k("kantor_pajak", "Pajak dan Samsat", "kantor_pelayanan_pajak pajak_daerah samsat kantor_samsat kantor_pelayanan_stnk_sim"),
    k("mpp", "Dokumen dan Perizinan", "disdukcapil dukcapil imigrasi perizinan ptsp_lahan_perizinan layanan_lahan_online"),
    k(
      "dinas",
      "Dinas dan Kantor Lain",
      "kantor_pemerintah kantor_pemda kantor_pemerintah_kota kantor_administrasi_kota kantor_pemerintahan_kota kantor_pemerintahan_wilayah kantor_pemerintahan_daerah kantor_pertanahan pemerintahan kantor_pemkot legislatif bp_batam bea_cukai disnaker transportasi_kota pelabuhan_syahbandar lelang_negara",
    ),
  ],
  pendidikan: [
    k("tk_paud", "TK dan PAUD", "paud tk_dan_paud sekolah_montessori"),
    k("sd", "SD"),
    k("smp", "SMP"),
    k("sma", "SMA"),
    k("smk", "SMK"),
    k("sekolah", "Sekolah Terpadu", "sekolah_pendidikan_umum sekolah_menengah sekolah_lain sekolah_swasta sekolah_asrama sekolah_negeri sekolah_agama sekolah_campur_putra_putri sekolah_internasional sekolah_katolik sekolah_lanjutan_swasta mi_mts_ma asrama_sekolah"),
    k("pesantren", "Pesantren dan TPQ", "madrasah_diniyah"),
    k("slb", "Sekolah Luar Biasa", "sekolah_luar_biasa sekolah_pendidikan_khusus pendidik_khusus"),
    k("universitas", "Perguruan Tinggi", "politeknik institut_teknologi sekolah_kedokteran sekolah_perawat sekolah_perhotelan_dan_pariwisata seminari kampus_asrama"),
    k("kursus", "Kursus dan Bimbingan Belajar", "guru_privat konsultan_pendidikan sekolah_bahasa_inggris sekolah_bahasa sekolah_musik sekolah_matematika sekolah_renang sekolah_intensif sekolah_olahraga pusat_persiapan_tes pusat_pendidikan institusi_pendidikan pendidikan_vokasi perguruan_bela_diri"),
    k("daycare", "Penitipan Anak", "pusat_pelayanan_keluarga"),
    k("pkbm", "PKBM", "sekolah_pendidikan_orang_dewasa"),
  ],
  ibadah: [
    k("masjid", "Masjid"),
    k("musala", "Musala"),
    k("gereja", "Gereja", "gereja_katolik"),
    k("vihara", "Wihara"),
    k("kelenteng", "Kelenteng", "klenteng"),
    k("pura", "Pura"),
  ],
  pemakaman: [k("pemakaman", "Pemakaman", "tpu tpu_kristen tpu_multiagama makam_tionghoa taman_makam_pahlawan"), k("tempat_ziarah", "Ziarah", "makam_bersejarah")],
  transportasi: [
    k("spbu", "SPBU", "stasiun_bahan_bakar_alternatif"),
    k("spklu", "SPKLU"),
    k("pelabuhan", "Pelabuhan dan Feri", "terminal_feri layanan_feri pelabuhan_internasional pelabuhan_domestik pelabuhan_pelni pelabuhan_rakyat pelabuhan_sungai pelabuhan_kargo otoritas_pelabuhan terminal_peti_kemas kantor_pemda"),
    k("pelantar_pompong", "Pelantar Pompong"),
    k("bandara", "Bandara"),
    k("halte_bus", "Halte dan Terminal Bus", "halte halte_trans_batam halte_transfer_bus perhentian_bus perhentian_transportasi_umum terminal terminal_bus"),
    k("layanan_transportasi", "Sewa Mobil dan Angkutan", "layanan_taksi pangkalan_taksi pangkalan_ojek bus_karyawan"),
  ],
  belanja: [
    k("minimarket", "Minimarket"),
    k("supermarket", "Pasar Swalayan", "hypermarket toserba"),
    k("pasar", "Pasar", "pasar_tradisional pasar_pemko pasar_barang_seken pasar_pagi pasar_swasta"),
    k("mal", "Mal dan Pusat Belanja", "kawasan_belanja kawasan_ruko pusat_bisnis toko_outlet toko_bebas_bea"),
    k(
      "toko_bahan_makanan",
      "Sembako dan Makanan",
      "toko_kelontong toko_kelontong_asia toko_kelontong_india toko_kelontong_italia toko_kelontong_korea grosir_barang_kelontong toko_sembako_pemerintah toko_makanan toko_makanan_beku toko_makanan_grosir toko_makanan_sehat toko_makanan_laut_kering toko_daging toko_daging_premium toko_produk_daging toko_ikan toko_buah_dan_sayuran toko_teh toko_cokelat toko_bubble_tea toko_minuman_bersoda toko_peralatan_dan_bahan_kue grosir_buah grosir_hidangan_laut pemasok_produk_makanan produsen_makanan pemasok_air_minum_dalam_kemasan kios",
    ),
    k(
      "toko_pakaian",
      "Pakaian dan Aksesori",
      "toko_pakaian_pria toko_pakaian_wanita toko_pakaian_kerja toko_pakaian_resmi toko_pakaian_seragam toko_kaos_custom toko_sablon toko_peralatan_sablon toko_sepatu toko_tas toko_koper toko_jam toko_perhiasan ahli_perhiasan toko_emas toko_tekstil pedagang_tekstil grosir_pakaian butik",
    ),
    k(
      "toko_elektronik",
      "Elektronik dan Ponsel",
      "toko_ponsel toko_perbaikan_ponsel toko_komputer layanan_dan_dukungan_komputer toko_ac toko_mesin_cuci_pengering toko_game toko_video_game toko_alat_listrik pemasok_sistem_pendingin_udara penyedia_layanan_telekomunikasi smart_shop",
    ),
    k(
      "perabot_bangunan",
      "Perabot dan Bangunan",
      "bahan_bangunan perkakas toko_perkakas toko_alat_alat toko_perlengkapan_rumah toko_mebel toko_cat toko_akrilik toko_alat_dapur toko_barang_rumah_tangga_asia grosir_karpet grosir_perlengkapan_rumah_tangga pemasok_mebel_sesuai_pesanan",
    ),
    k(
      "toko_suku_cadang_motor",
      "Kendaraan dan Suku Cadang",
      "toko_suku_cadang toko_suku_cadang_mobil toko_suku_cadang_mobil_balap toko_ban toko_aki_mobil toko_aksesori_mobil toko_perawatan_otomotif toko_sepeda toko_sepeda_motor toko_motor_tempel dealer_sepeda_motor dealer_mobil dealer_mobil_bekas dealer_mobil_pintar dealer_honda dealer_suzuki dealer_mesin_diesel pemasok_suku_cadang_mobil pemasok_aksesori_perahu pabrikan_baterai",
    ),
    k("toko_olahraga", "Olahraga dan Hobi", "golf toko_pakaian_olahraga toko_alat_pancing toko_perlengkapan_biliar toko_perlengkapan_sepak_bola toko_hewan_peliharaan toko_pakan_hewan toko_perlengkapan_hewan_peliharaan toko_mainan"),
    k("buku_dan_atk", "Buku dan Alat Tulis", "buku_atk buku toko_buku toko_alat_tulis toko_alat_tulis_kantor toko_fotokopi"),
    k(
      "toko_kosmetik",
      "Kecantikan dan Kesehatan",
      "toko_parfum toko_kesehatan_dan_kecantikan toko_alat_kecantikan toko_peralatan_pangkas_rambut toko_herbal toko_vitamin_suplemen toko_perlengkapan_medis pemasok_produk_kecantikan grosir_produk_farmasi mesin_jual_otomatis_produk_perawatan_kulit toko_perlengkapan_bayi",
    ),
    k("toko_suvenir", "Suvenir", "toko_pernak_pernik"),
    k("toko_rokok_elektrik", "Rokok dan Tembakau", "ahli_tembakau"),
    k(
      "grosir",
      "Grosir dan Pemasok",
      "toko_grosir produsen grosir_bahan_kimia pemasok_peralatan pemasok_peralatan_industri pemasok_gas_butana pemasok_tabung_gas pemasok_produk_pembersih toko_perlengkapan_pengepakan",
    ),
  ],
  ruang_publik: [k("taman", "Taman", "taman_kota taman_komunitas alun_alun"), k("taman_bermain", "Taman Bermain", "taman_bermain_papan_seluncur")],
  wisata: [
    k("pantai", "Pantai", "danau_untuk_berenang"),
    k("pulau", "Pulau dan Danau", "pulau_wisata danau marina"),
    k("kolam_memancing", "Tempat Memancing", "dok_memancing"),
    k("area_mendaki", "Bukit dan Alam", "bukit hutan_wisata cagar_alam area_rekreasi_alam taman_nasional area_pengamatan_burung bumi_perkemahan"),
    k("kebun_wisata", "Kebun dan Kebun Binatang", "kebun_buah kebun_binatang pertanian"),
    k("taman_hiburan", "Hiburan dan Bioskop", "bioskop pusat_hiburan pusat_hiburan_video_game_arkade tempat_bermain_gokart pusat_hiburan_anak_anak panggung_musik tempat_acara museum"),
  ],
  olahraga: [
    k("pusat_kebugaran", "Pusat Kebugaran", "gym_independen gym_jaringan gym_tinju_muay_thai sasana_tinju studio_pilates pusat_olahraga_aerial instruktur_aerobik perguruan_bela_diri"),
    k("badminton", "Bulu Tangkis"),
    k("padel", "Padel"),
    k("tenis", "Tenis", "klub_tenis"),
    k("futsal", "Futsal"),
    k("lapangan_sepak_bola", "Sepak Bola", "klub_sepak_bola lapangan_football mini_soccer"),
    k("voli", "Voli"),
    k("basket", "Basket"),
    k("golf", "Golf"),
    k("kolam_renang", "Renang", "klub_renang fasilitas_renang taman_rekreasi_air kursus"),
    k("tempat_biliar", "Biliar", "klub_biliar billiard"),
    k("kompleks_olahraga", "GOR dan Stadion", "gor stadion stadion_gor arena lapangan_atletik lapangan_bola_tangan lapangan_sofbol lapangan_dan_gedung_olahraga klub_olahraga lokasi_aktivitas_olahraga country_club pusat_rekreasi"),
  ],
  akomodasi: [
    k("hotel", "Hotel", "resor"),
    k("hotel_bintang", "Hotel Berbintang"),
    k("hotel_non_bintang", "Hotel Nonbintang"),
    k("penginapan", "Penginapan", "bungalo"),
    k("rumah", "Apartemen, Rumah, dan Kos", "apartemen_sewa_liburan apartemen_berlayanan akomodasi_berlayanan gedung_apartemen rumah_berlibur_bebas_rokok kos"),
  ],
  jasa: [
    k("salon_barbershop", "Salon dan Pangkas Rambut", "penata_rambut perias"),
    k("bengkel", "Bengkel dan Cuci Kendaraan", "montir layanan_pendingin_udara_mobil jasa_pemasangan_kaca_film_mobil tempat_pencucian_mobil pengecatan_mobil jasa_derek_mobil pabrik_mobil"),
    k("laundry", "Binatu"),
    k("ekspedisi", "Ekspedisi dan Jasa Titip", "jne pos kantor_pos jasa_titip jastip_singapura layanan_pindahan jasa_transportasi_berpendingin"),
    k("percetakan", "Fotokopi dan Percetakan", "printer_digital jasa_emboss pabrik_stiker biro_iklan agensi_desain agensi_penjenamaan"),
    k("penjahit", "Penjahit dan Bordir", "jasa_bordir"),
    k("money_changer", "Penukaran Valuta Asing", "layanan_transfer_uang"),
    k("toko_reparasi_sepatu", "Reparasi Sepatu dan Koper", "toko_reparasi_sepatu_boot jasa_semir_sepatu reparasi_koper"),
    k("tukang_kunci", "Tukang Kunci", "jasa_pembuatan_kunci_duplikat jasa_ahli_kunci_darurat"),
    k("agen_gas_elpiji", "Agen Gas Elpiji", "tukang_gas"),
    k(
      "servis_elektronik",
      "Servis AC dan Elektronik",
      "service_center service_center_ac_tv service_ac kontraktor_ac kontraktor_hvac layanan_reparasi layanan_dan_dukungan_komputer jasa_reparasi_kulkas jasa_reparasi_komputer jasa_reparasi_printer jasa_perbaikan_mesin jasa_pembersih_saluran_udara jasa_servis_jam reparasi_mesin_cuci_pengering toko_elektronik",
    ),
    k("spa_pijat", "Spa dan Pijat", "spa day_spa spa_kesehatan spa_perawatan_wajah tukang_pijat_refleksi pijat_refleksi pijat_panggilan terapis_fisik layanan_pembersih_kulit"),
    k(
      "biro_perjalanan_dan_wisata",
      "Perjalanan dan Sewa Mobil",
      "biro_wisata agen_perjalanan agen_tiket_bus agen_tur_bus agensi_wisata_olahraga agen_sewa_mobil rental_mobil rental_bus layanan_transportasi layanan_berbagi_mobil layanan_feri jasa_taksi_minibus",
    ),
    k(
      "jasa_tukang",
      "Tukang dan Kebersihan",
      "tukang_bersih_bersih jasa_pembersihan layanan_kebersihan pemeriksaan_kebersihan jasa_potong_rumput jasa_tanaman_interior jasa_teknik_listrik jasa_instalasi_listrik jasa_instalasi_sistem_keamanan jasa_pemasangan_kaca_film jasa_renovasi tukang_las kontraktor kontraktor_konstruksi_interior",
    ),
    k("studio_fotografi", "Foto dan Acara", "penyelenggara_acara event_organizer_eo studio_foto fotografer jasa_pernikahan layanan_penyewaan_gaun_pernikahan"),
  ],
  pertanahan_hukum: [
    k("notaris", "Notaris"),
    k("ppat", "PPAT", "notaris_ppat"),
    k("lbh", "Bantuan Hukum", "posbakum organisasi_advokat layanan_hukum"),
    k("pengadilan", "Pengadilan dan Kejaksaan", "kejaksaan"),
    k("kjpp", "Penilai Properti"),
    k("pejabat_lelang_kelas_ii", "Pejabat Lelang"),
    k("pertanahan", "Kantor Pertanahan", "kantor_pemerintah"),
  ],
  kuliner: [
    k("restoran", "Restoran dan Rumah Makan", "rumah_makan"),
    k("coffee_shop", "Kafe dan Kedai Kopi", "kafe kopitiam kedai_minuman"),
    k("bakery", "Roti, Kue, dan Es Krim", "kue_jajanan martabak_prata ice_cream"),
    k("seafood", "Makanan Laut", "sop_ikan mie_tarempa"),
    k("makanan_padang", "Masakan Nusantara", "makanan_jawa makanan_sunda makanan_sulawesi lapo_batak penyetan sate soto pempek gado_pecel nasi_mie_goreng"),
    k("sarapan_pagi", "Sarapan dan Bubur", "bubur"),
    k("bakso_mie_ayam", "Bakso dan Mi Ayam"),
    k("chinese_food", "Masakan Asia", "nasi_ayam_hainan dimsum makanan_jepang makanan_korea makanan_india"),
    k("cepat_saji", "Cepat Saji dan Steik", "western_steak"),
    k("pujasera", "Pujasera dan Kaki Lima", "kedai_kaki_lima"),
    k("vegetarian", "Vegetarian"),
  ],
  kampung_tua: [
    k("kampung_tua_mainland", "Pulau Batam"),
    k("kampung_tua_rempang_galang", "Rempang dan Galang"),
    k("situs_kampung_lama_hinterland", "Situs Kampung Lama"),
  ],
  khas_batam: [k("bakery", "Kue dan Roti"), k("toko_suvenir", "Oleh-Oleh dan Suvenir", "toko toko_makanan produsen_makanan toko_kaos toko_pakaian toko_outlet oleh_oleh_khas_batam mal")],
  lainnya: [
    k("bar", "Bar dan Karaoke", "bar_karaoke bar_lounge bar_olahraga klub_malam karaoke_video"),
    k("yayasan", "Yayasan dan Organisasi", "asosiasi_organisasi organisasi_nonprofit organisasi_pelayanan_sosial asosiasi_orang_tua_siswa"),
    k("perusahaan", "Perusahaan", "perusahaan_bus perusahaan_operasi_pelabuhan perusahaan_ekspor_impor perusahaan_konstruksi perusahaan_gas perusahaan_pemurnian_air perusahaan_truk_ekspedisi layanan_eksplorasi_minyak_dan_gas galangan_kapal"),
    k("waduk", "Waduk"),
  ],
};

const normal = (sub: string) => sub.replace(/-/g, "_");
const PETA = new Map(Object.entries(KELOMPOK).map(([kat, isi]) => [kat, new Map(isi.flatMap((g) => g.anggota.map((a) => [a, g] as const)))]));

/** Kategori tampilan ini punya saringan jenis. */
export const punyaJenis = (kategori: string) => PETA.has(kategori);

/** Kelompok jenis di satu kategori tampilan. Jenis yang tidak terdaftar masuk Lainnya. */
export function kelompokJenis(kategori: string, sub: string | null): { id: string; nama: string } {
  const g = sub ? PETA.get(kategori)?.get(normal(sub)) : undefined;
  return g ? { id: g.id, nama: g.nama } : { id: LAINNYA, nama: "Lainnya" };
}

/** Semua jenis rinci yang dikenal di satu kategori, termasuk yang sedang tidak ada tempatnya. */
export const anggotaJenis = (kategori: string): string[] => [...(PETA.get(kategori)?.keys() ?? [])];

export const jenisTerdaftar = (kategori: string, sub: string) => PETA.get(kategori)?.has(normal(sub)) ?? false;

// Jenis menurut nama, untuk tempat Google yang jenisnya umum atau keliru: "SDN 005 Sekupang" tercatat sebagai
// "sekolah menengah". Hanya bila namanya menyebut tepat satu jenjang; sekolah gabungan tetap Sekolah Terpadu.
const JENJANG: [RegExp, string][] = [
  [/\b(TKIT|TK|PAUD\w*|Paudqu|PG|RA|Ra|Taman Kanak)\b/, "tk_paud"],
  [/\b(SD|SDN|SDS|SDIT|MI|MIS|Sekolah Dasar|Madrasah Ibtidaiyah)\b/, "sd"],
  [/\b(SMP|SMPN|SMPS|SMPI|SMPIT|MTs|Madrasah Tsanawiyah|Sekolah Menengah Pertama)\b/, "smp"],
  [/\b(SMA|SMAN|SMAS|SMAIT|MAN|Madrasah Aliyah)\b/, "sma"],
  [/\b(SMK|SMKN|SMKS|SMKIT)\b/, "smk"],
];
const SEKOLAH_UMUM =
  /^(sekolah(_pendidikan_umum|_menengah|_lain|_swasta|_asrama|_negeri|_agama|_campur_putra_putri|_kedokteran)?|pusat_pendidikan|institusi_pendidikan|pendidikan_vokasi|kios|penginapan)$/;
const SEKOLAH_LAIN: [RegExp, string][] = [
  [/\b(PKBM|Homeschooling|CLC)\b/, "pkbm"],
  [/\b(Pesantren|Ponpes|PPS|PPTQ|Hidayatullah)\b/, "pesantren"],
  [/\b(Diniyah|TPQ|Tahfi\w+|MMQ)\b/, "madrasah_diniyah"],
  [/day ?care|childcare|penitipan anak/i, "daycare"],
  [/universitas|unrika|politeknik|fakultas/i, "universitas"],
  [/^Bimbel|\bAhe\b|rumah belajar/i, "kursus"],
];

// Google mencatat bidan, klinik, dan posyandu sebagai "rumah sakit". Orang yang sakit bisa salah datang, jadi hanya yang
// namanya menyebut rumah sakit yang tetap di sana. Urutannya penting: laboratorium di dalam rumah sakit tetap laboratorium.
const KESEHATAN: [RegExp, string][] = [
  [/posyandu|pos yandu/i, "posyandu"],
  [/puskesma|\bpustu\b|^PKM\b/i, "puskesmas"],
  [/\blab(oratorium)?\b/i, "laboratorium"],
  [/klinik|\bmedical\b/i, "klinik"],
  [/rumah sakit|\b(RS|RSUD|RSIA|RSB|RSBP)\b|hospital/i, "rumah_sakit"],
  [/\bbidan\b|bersalin/i, "bidan"],
  [/^dr\b/i, "dokter"],
  [/terapi|teraphy|bekam|pengobatan/i, "terapi"],
];

export function jenisDariNama(kategori: string, sub: string, nama: string): string {
  if (kategori === "kesehatan") {
    const jenis = KESEHATAN.find(([pola]) => pola.test(nama))?.[1];
    if (sub === "rumah_sakit" || sub === "puskesmas") return jenis ?? sub;
    if (sub === "klinik" && (jenis === "posyandu" || jenis === "puskesmas")) return jenis;
  }
  if (kategori === "pendidikan" && SEKOLAH_UMUM.test(sub)) {
    const jenjang = JENJANG.filter(([pola]) => pola.test(nama)).map(([, j]) => j);
    if (jenjang.length === 1) return jenjang[0];
    if (jenjang.length > 1) return "sekolah";
    return SEKOLAH_LAIN.find(([pola]) => pola.test(nama))?.[1] ?? (/^(sekolah|yayasan)\b|\bschool\b/i.test(nama) ? "sekolah" : sub);
  }
  if (kategori === "layanan_publik" || kategori === "pemerintahan") {
    if (/samsat/i.test(nama)) return "samsat";
    if (/\b(Lurah|Kelurahan)\b/.test(nama)) return "kantor_kelurahan";
    if (/Kependudukan dan Pencatatan Sipil/.test(nama)) return "disdukcapil";
    if (/Bea Cukai/.test(nama)) return "bea_cukai";
  }
  if (kategori === "transportasi") {
    if (/^Halte\b/.test(nama)) return "halte_bus";
    if (/^Pangkalan (Driver )?(Ojek|Go-?Jek)/i.test(nama)) return "pangkalan_ojek";
  }
  return sub;
}
