"use client";

// Infografik di dalam isi tulisan. Yang disimpan hanya alamatnya, jadi infografik yang dibetulkan ikut berubah di
// semua tulisan yang memuatnya. Bentuk lengkapnya terlihat di Pratinjau.
import { Node, ReactNodeViewRenderer, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { createContext, use } from "react";
import AksiBenda from "./AksiBenda";

export type PilihanInfografik = { slug: string; judul: string; gambar?: { src: string; w: number; h: number } };

/** Infografik yang sudah terbit, untuk kartu di editor. */
export const DaftarInfografik = createContext<PilihanInfografik[]>([]);

function KartuInfografik(p: NodeViewProps) {
  const slug = p.node.attrs.slug as string;
  const i = use(DaftarInfografik).find((x) => x.slug === slug);
  return (
    <NodeViewWrapper
      as="figure"
      className="jr-gambar jr-infografik"
      data-terpilih={p.selected || undefined}
      contentEditable={false}
    >
      {i?.gambar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={i.gambar.src} alt="" width={i.gambar.w} height={i.gambar.h} />
      )}
      <p>
        <span>Infografik</span>
        <strong>{i?.judul ?? slug}</strong>
        {!i && <span className="bch-tk-galat">Belum terbit atau sudah dihapus. Tidak akan tampil di tulisan.</span>}
      </p>
      <AksiBenda {...p} nama="Infografik" />
    </NodeViewWrapper>
  );
}

export const SimpulInfografik = Node.create({
  name: "infografik",
  group: "block",
  atom: true,
  addAttributes: () => ({ slug: { default: "", rendered: false } }),
  // Hanya untuk memotong dan menempel di dalam editor.
  parseHTML: () => [{ tag: "figure[data-infografik]", getAttrs: (e) => ({ slug: e.dataset.infografik ?? "" }) }],
  renderHTML: ({ node }) => ["figure", { "data-infografik": node.attrs.slug as string }],
  addNodeView: () => ReactNodeViewRenderer(KartuInfografik),
});
