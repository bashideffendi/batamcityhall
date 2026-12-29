"use client";

// Gambar di dalam isi tulisan, lengkap dengan teks alternatif, keterangan, dan kreditnya. Paket gambar bawaan Tiptap
// tidak punya keterangan dan kredit, jadi simpulnya dibuat sendiri.
import { Node, ReactNodeViewRenderer, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import type { GambarTulisan } from "@/features/jurnal/dok";
import { unggahanBerukuran, versiUkuran } from "@/lib/gambar-unggahan";
import KolomGambar from "./KolomGambar";

function KartuGambar({ node, editor, getPos, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const g = node.attrs as GambarTulisan;

  const geser = (arah: -1 | 1) => {
    const pos = getPos();
    if (pos === undefined) return;
    const { state, view } = editor;
    const $pos = state.doc.resolve(pos);
    const tetangga = arah < 0 ? $pos.nodeBefore : state.doc.resolve(pos + node.nodeSize).nodeAfter;
    if (!tetangga) return;
    const tr = state.tr.delete(pos, pos + node.nodeSize);
    view.dispatch(tr.insert(arah < 0 ? pos - tetangga.nodeSize : pos + tetangga.nodeSize, node).scrollIntoView());
  };

  return (
    <NodeViewWrapper as="figure" className="jr-gambar" data-terpilih={selected || undefined} contentEditable={false}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={versiUkuran(g.src, "sedang")} alt={g.alt} width={g.w} height={g.h} />
      <KolomGambar g={g} ubah={updateAttributes} />
      <div className="jr-gambar-aksi">
        <button type="button" className="bch-tk-tautan" onClick={() => geser(-1)}>
          Naikkan
        </button>
        <button type="button" className="bch-tk-tautan" onClick={() => geser(1)}>
          Turunkan
        </button>
        <button type="button" className="bch-tk-tautan" onClick={deleteNode}>
          Hapus Gambar
        </button>
      </div>
    </NodeViewWrapper>
  );
}

const ATRIBUT = { src: "", w: 0, h: 0, alt: "", ket: "", kredit: "" };

export const SimpulGambar = Node.create({
  name: "gambar",
  group: "block",
  atom: true,
  addAttributes: () => Object.fromEntries(Object.entries(ATRIBUT).map(([k, v]) => [k, { default: v, rendered: false }])),
  // Hanya untuk memotong dan menempel di dalam editor. Gambar dari situs lain tidak ikut tertempel.
  parseHTML: () => [
    {
      tag: "figure[data-gambar]",
      getAttrs: (e) => {
        try {
          const a = JSON.parse(e.dataset.gambar ?? "") as GambarTulisan;
          return unggahanBerukuran(a.src) ? a : false;
        } catch {
          return false;
        }
      },
    },
  ],
  renderHTML: ({ node }) => ["figure", { "data-gambar": JSON.stringify(node.attrs) }],
  addNodeView: () => ReactNodeViewRenderer(KartuGambar),
});
