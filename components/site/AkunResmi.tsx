import { AKUN, SITE_NAME } from "@/lib/site";

const luar = { target: "_blank", rel: "noopener noreferrer" };

/** Akun resmi di dalam kalimat: "Instagram, Threads, atau Facebook Barelang.co". */
export default function AkunResmi() {
  return (
    <>
      <a href={AKUN.instagram} {...luar}>
        Instagram
      </a>
      ,{" "}
      <a href={AKUN.threads} {...luar}>
        Threads
      </a>
      , atau{" "}
      <a href={AKUN.facebook} {...luar}>
        Facebook {SITE_NAME}
      </a>
    </>
  );
}
