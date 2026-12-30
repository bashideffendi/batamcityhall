"use client";

import type { EditorState } from "@tiptap/pm/state";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState, type ReactNode } from "react";
import { hrefAman, type Dok } from "@/features/jurnal/dok";
import { TombolUnggah, unggahBerkas, type HasilUnggah } from "./Bersama";
import { SimpulGambar } from "./SimpulGambar";
import { DaftarInfografik, SimpulInfografik, type PilihanInfografik } from "./SimpulInfografik";
import "@/features/jurnal/tulisan.css";

const EKSTENSI = [
  // Yang dimatikan tidak punya tampilan di halaman tulisan. Tulisan Jurnal berupa narasi, bukan daftar (PEDOMAN).
  StarterKit.configure({
    heading: { levels: [2] },
    bulletList: false,
    orderedList: false,
    listItem: false,
    listKeymap: false,
    code: false,
    codeBlock: false,
    strike: false,
    underline: false,
    horizontalRule: false,
    link: {
      openOnClick: false,
      autolink: false,
      isAllowedUri: (alamat) => hrefAman(alamat) !== null,
      HTMLAttributes: { target: null, rel: null },
    },
  }),
  SimpulGambar,
  SimpulInfografik,
];

const atributGambar = (h: HasilUnggah) => ({ ...h, alt: "", ket: "", kredit: "" });

/** Gambar masuk di bawah paragraf tempat kursor berada, supaya teks yang sedang dipilih tidak tertimpa. */
const sesudahBlok = ({ selection: { $to } }: EditorState) => ($to.depth ? $to.after(1) : $to.pos);

/** Salinan dari Word membawa teks sekaligus gambar teks itu. Yang ditempel harus teksnya. */
const adaTeks = (data: DataTransfer | null) =>
  Boolean(new DOMParser().parseFromString(data?.getData("text/html") ?? "", "text/html").body.textContent?.trim());

/** "barelang.co/x" yang ditempel tanpa https tetap dikenali. */
const lengkapi = (s: string) => (/^(https?:|\/)/i.test(s.trim()) ? s.trim() : `https://${s.trim()}`);

function Tombol({ label, aktif, mati, klik }: { label: string; aktif?: boolean; mati?: boolean; klik: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      disabled={mati}
      // Tekan tombol tidak memindahkan kursor dari tulisan.
      onMouseDown={(e) => e.preventDefault()}
      onClick={klik}
    >
      {label}
    </button>
  );
}

/** Pilih satu infografik yang sudah terbit untuk disisipkan. */
function PilihInfografik({ daftar, sisipkan, tutup }: { daftar: PilihanInfografik[]; sisipkan: (slug: string) => void; tutup: () => void }) {
  const [slug, setSlug] = useState("");
  return (
    <div className="jr-alat-tautan">
      <select className="bch-select" aria-label="Pilih Infografik" autoFocus value={slug} onChange={(e) => setSlug(e.target.value)}>
        <option value="">Pilih Infografik</option>
        {daftar.map((i) => (
          <option key={i.slug} value={i.slug}>
            {i.judul}
          </option>
        ))}
      </select>
      <button type="button" className="bch-tk-tautan" disabled={!slug} onClick={() => sisipkan(slug)}>
        Sisipkan
      </button>
      <button type="button" className="bch-tk-tautan" onClick={tutup}>
        Batal
      </button>
    </div>
  );
}

function BilahAlat({
  editor,
  gagal,
  unggah,
  infografik,
}: {
  editor: Editor;
  gagal: (pesan: string) => void;
  unggah: ReactNode;
  infografik: PilihanInfografik[];
}) {
  const [alamat, setAlamat] = useState<string | null>(null);
  const [memilih, setMemilih] = useState(false);
  const kotak = useRef<HTMLInputElement>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      subjudul: e.isActive("heading"),
      tebal: e.isActive("bold"),
      miring: e.isActive("italic"),
      kutipan: e.isActive("blockquote"),
      tautan: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      terpilih: !e.state.selection.empty,
      urung: e.can().undo(),
      ulang: e.can().redo(),
    }),
  });

  const pasang = () => {
    const href = hrefAman(lengkapi(alamat ?? ""));
    if (!href) return gagal("Tautan harus diawali https:// atau / untuk halaman di situs ini.");
    gagal("");
    // Kursor pindah ke ujung tautan. Bila teksnya dibiarkan terpilih, ketikan berikutnya menghapusnya.
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href })
      .command(({ tr, commands }) => commands.setTextSelection(tr.selection.to))
      .run();
    setAlamat(null);
  };

  return (
    <div className="jr-alat">
      <div className="jr-alat-baris" role="toolbar" aria-label="Alat Tulis">
        <Tombol label="Subjudul" aktif={s.subjudul} klik={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
        <Tombol label="Tebal" aktif={s.tebal} klik={() => editor.chain().focus().toggleBold().run()} />
        <Tombol label="Miring" aktif={s.miring} klik={() => editor.chain().focus().toggleItalic().run()} />
        <Tombol label="Kutipan" aktif={s.kutipan} klik={() => editor.chain().focus().toggleBlockquote().run()} />
        <Tombol
          label="Tautan"
          aktif={s.tautan}
          mati={!s.terpilih && !s.tautan}
          klik={() => {
            setMemilih(false);
            setAlamat(s.href);
            requestAnimationFrame(() => kotak.current?.focus());
          }}
        />
        {unggah}
        <Tombol
          label="Infografik"
          klik={() => {
            setAlamat(null);
            setMemilih((m) => !m);
          }}
        />
        <Tombol label="Urungkan" mati={!s.urung} klik={() => editor.chain().focus().undo().run()} />
        <Tombol label="Ulangi" mati={!s.ulang} klik={() => editor.chain().focus().redo().run()} />
      </div>
      {memilih && (
        <PilihInfografik
          daftar={infografik}
          tutup={() => setMemilih(false)}
          sisipkan={(slug) => {
            editor.chain().insertContentAt(sesudahBlok(editor.state), { type: "infografik", attrs: { slug } }).run();
            setMemilih(false);
          }}
        />
      )}
      {alamat !== null && (
        <div className="jr-alat-tautan">
          <input
            ref={kotak}
            className="bch-input"
            aria-label="Alamat Tautan"
            placeholder="https://"
            inputMode="url"
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                pasang();
              }
              if (e.key === "Escape") setAlamat(null);
            }}
          />
          <button type="button" className="bch-tk-tautan" onClick={pasang}>
            Pasang
          </button>
          {s.tautan && (
            <button
              type="button"
              className="bch-tk-tautan"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setAlamat(null);
              }}
            >
              Lepas
            </button>
          )}
          <button type="button" className="bch-tk-tautan" onClick={() => setAlamat(null)}>
            Batal
          </button>
        </div>
      )}
    </div>
  );
}

/** Editor isi tulisan. Hurufnya memakai gaya halaman tulisan, jadi yang terlihat mendekati hasilnya. */
export default function IsiEditor({ awal, infografik, ubah }: { awal: Dok; infografik: PilihanInfografik[]; ubah: (dok: unknown) => void }) {
  const [galat, setGalat] = useState("");

  const tempelBerkas = (view: Editor["view"], daftar: FileList | undefined, pos?: number): boolean => {
    const berkas = [...(daftar ?? [])].filter((b) => b.type.startsWith("image/"));
    if (!berkas.length) return false;
    void (async () => {
      setGalat("");
      for (const b of berkas) {
        const { hasil, pesan } = await unggahBerkas(b, "jurnal");
        if (!hasil) {
          setGalat(pesan ?? "Gambar gagal diunggah.");
          continue;
        }
        const simpul = view.state.schema.nodes.gambar.create(atributGambar(hasil));
        const ke = Math.min(pos ?? sesudahBlok(view.state), view.state.doc.content.size);
        view.dispatch(view.state.tr.insert(ke, simpul));
      }
    })();
    return true;
  };

  const editor = useEditor({
    // Halamannya dirender di server lebih dulu; editor baru dibuat di peramban.
    immediatelyRender: false,
    extensions: EKSTENSI,
    content: awal.content.length ? awal : "",
    editorProps: {
      attributes: {
        id: "kolom-isi",
        class: "bch-tulisan-isi",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Isi",
      },
      handlePaste: (view, e) => !adaTeks(e.clipboardData) && tempelBerkas(view, e.clipboardData?.files),
      handleDrop: (view, e) => tempelBerkas(view, e.dataTransfer?.files, view.posAtCoords({ left: e.clientX, top: e.clientY })?.pos),
    },
    onUpdate: ({ editor: e }) => ubah(e.getJSON()),
  });

  if (!editor) return <div className="jr-editor" aria-busy="true" />;
  return (
    <div className="jr-editor">
      <BilahAlat
        editor={editor}
        gagal={setGalat}
        infografik={infografik}
        unggah={
          <TombolUnggah
            folder="jurnal"
            label="Gambar"
            hasil={(h) => editor.chain().insertContentAt(sesudahBlok(editor.state), { type: "gambar", attrs: atributGambar(h) }).run()}
          />
        }
      />
      {galat && (
        <p className="bch-tk-galat" role="alert">
          {galat}
        </p>
      )}
      <DaftarInfografik value={infografik}>
        <EditorContent editor={editor} />
      </DaftarInfografik>
    </div>
  );
}
