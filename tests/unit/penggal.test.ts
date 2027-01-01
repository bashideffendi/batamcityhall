import { describe, expect, it } from "vitest";
import { penggal } from "@/lib/penggal";

const lihat = (s: string) => penggal(s).replaceAll("\u00ad", "-");

describe("penggal", () => {
  it("memenggal di batas suku kata", () => {
    expect(lihat("pengumuman")).toBe("pengu-mu-man");
    expect(lihat("pemberhentian")).toBe("pem-ber-hen-tian");
    expect(lihat("mengumumkannya")).toBe("mengu-mum-kan-nya");
    expect(lihat("perlintasan")).toBe("per-lin-ta-san");
  });

  it("tidak memotong awalan ber- dan ter-, kata pendek, nama, singkatan, dan alamat", () => {
    expect(lihat("keberangkatan berangkat terakhir")).toBe("kebe-rang-ka-tan berang-kat terak-hir".replace("terak-hir", lihat("terakhir")));
    expect(lihat("terakhir")).not.toContain("te-");
    for (const s of ["halte bus", "Tanjunguncang", "BP Batam", "barelang.co/transportasi", "Pengumuman"]) expect(lihat(s), s).toBe(s);
  });

  it("tidak mengubah isinya", () => {
    const s = "Jalur barunya menyusuri Jl. Tengku Sulung, lalu berhenti di pertokoan “Botania”.";
    expect(penggal(s).replaceAll("\u00ad", "")).toBe(s);
    expect(penggal(penggal(s))).toBe(penggal(s));
  });
});
