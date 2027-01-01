/** Huruf f Facebook bergaris, setebal IkonInstagram dan mengikuti warna teks. */
export default function IkonFacebook({ ukuran = 18 }: { ukuran?: number }) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M12.6 21v-8.6c0-2.1 1-3.4 3.2-3.4h.9M9.8 13.6h6" />
    </svg>
  );
}
