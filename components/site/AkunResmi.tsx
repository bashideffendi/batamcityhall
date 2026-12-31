import { AKUN } from "@/lib/site";

const luar = { target: "_blank", rel: "noopener noreferrer" };

/** Akun resmi di dalam kalimat: "Instagram atau Threads @barelang.co". */
export default function AkunResmi() {
  return (
    <>
      <a href={AKUN.instagram} {...luar}>
        Instagram
      </a>{" "}
      atau{" "}
      <a href={AKUN.threads} {...luar}>
        Threads {AKUN.nama}
      </a>
    </>
  );
}
