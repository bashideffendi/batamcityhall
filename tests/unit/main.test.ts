import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESAIN, salamDari } from "@/features/kartu-pos/desain";

describe("kartu pos", () => {
  it("setiap desain punya gambar", () => {
    expect(DESAIN.length).toBeGreaterThanOrEqual(6);
    for (const d of DESAIN) expect(existsSync(`public${d.gambar}`), d.id).toBe(true);
  });

  it("salam tidak pernah kosong", () => {
    expect(salamDari("Nongsa")).toBe("Nongsa");
    expect(salamDari("  ")).toBe("Batam");
  });
});
