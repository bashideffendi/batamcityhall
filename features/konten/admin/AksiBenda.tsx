"use client";

import type { NodeViewProps } from "@tiptap/react";

/** Pindahkan atau hapus gambar dan infografik di dalam editor. */
export default function AksiBenda({ node, editor, getPos, deleteNode, nama }: NodeViewProps & { nama: string }) {
  const geser = (arah: -1 | 1) => {
    const pos = getPos();
    if (pos === undefined) return;
    const { state, view } = editor;
    const tetangga = arah < 0 ? state.doc.resolve(pos).nodeBefore : state.doc.resolve(pos + node.nodeSize).nodeAfter;
    if (!tetangga) return;
    const tr = state.tr.delete(pos, pos + node.nodeSize);
    view.dispatch(tr.insert(arah < 0 ? pos - tetangga.nodeSize : pos + tetangga.nodeSize, node).scrollIntoView());
  };
  return (
    <div className="jr-gambar-aksi">
      <button type="button" className="bch-tk-tautan" onClick={() => geser(-1)}>
        Naikkan
      </button>
      <button type="button" className="bch-tk-tautan" onClick={() => geser(1)}>
        Turunkan
      </button>
      <button type="button" className="bch-tk-tautan" onClick={deleteNode}>
        Hapus {nama}
      </button>
    </div>
  );
}
