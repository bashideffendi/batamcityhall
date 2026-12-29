// Akun admin dashboard. Dijalankan di komputer yang memegang DATABASE_URL, bukan lewat situs.
//   npm run admin -- tambah nama@contoh.id   membuat akun, atau mengganti kata sandinya
//   npm run admin -- hapus nama@contoh.id
//   npm run admin -- daftar
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { daftarAkun, hapusAkun, simpanAkun } from "../features/tukang/akun-admin";
import { ambilBasisData } from "../lib/basisdata";
import { siapkanBasisData } from "../lib/basisdata-skema";

/** Yang diketik tidak ditampilkan. Bila masukannya bukan papan ketik, baris pertamanya yang dipakai. */
async function tanyaSandi(): Promise<string> {
  let bisu = false;
  const keluaran = new Writable({
    write(potongan, _enc, selesai) {
      if (!bisu) process.stdout.write(potongan);
      selesai();
    },
  });
  const rl = createInterface({ input: process.stdin, output: keluaran, terminal: process.stdin.isTTY });
  try {
    return await new Promise((beres) => {
      rl.question("Kata sandi (paling sedikit 12 karakter): ", beres);
      bisu = true;
    });
  } finally {
    rl.close();
    process.stdout.write("\n");
  }
}

async function main() {
  const [perintah, email] = process.argv.slice(2);
  const db = ambilBasisData();
  if (!db) throw new Error("DATABASE_URL belum berisi alamat PostgreSQL.");
  await siapkanBasisData(db);

  if (perintah === "tambah" && email) {
    const hasil = await simpanAkun(db, email, await tanyaSandi());
    console.log(hasil === "baru" ? "Akun dibuat." : "Kata sandi diganti. Semua sesi lamanya berakhir.");
  } else if (perintah === "hapus" && email) {
    console.log((await hapusAkun(db, email)) ? "Akun dihapus." : "Akun itu tidak ada.");
  } else if (perintah === "daftar") {
    console.log((await daftarAkun(db)).join("\n") || "Belum ada akun.");
  } else {
    throw new Error("Pakai: npm run admin -- tambah <email> | hapus <email> | daftar");
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : "Galat tidak dikenal.");
  process.exitCode = 1;
});
