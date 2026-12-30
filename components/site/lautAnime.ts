import type OpenSeadragon from "openseadragon";

// Laut peta bergaya anime (pilihan pemilik 30 Des 2026: "Biru laut", dilukis Codex). Ubin peta tidak diubah: warna laut
// lama di ubin (hijau kebiruan tua) dikenali di kartu grafis, lalu diganti petak air yang diulang. Petaknya tiga, untuk
// jarak dekat, sedang, dan jauh, supaya ukuran ombak selalu wajar dibanding kota. Polanya menempel di peta, jadi tidak
// berenang saat digeser. Tanpa WebGL laut tetap memakai warna ubin.

/**
 * 1 piksel petak = 2^tingkat piksel peta penuh: 0 dekat (rumah kelihatan), 1-4 sedang (kawasan), 5 ke atas jauh. Petak
 * dekat dikecilkan lagi supaya garis buih terpanjang sekitar tiga rumah (pemilik: "sesuaikan skalanya").
 */
const PETAK = ["/grafis/laut/dekat.webp", "/grafis/laut/sedang.webp", "/grafis/laut/jauh.webp"];
const UKURAN = 1024;
const TINGKAT_MAKS = 10;
const petakUntuk = (n: number) => (n < 1 ? 0 : n <= 4 ? 1 : 2);
const satuPetak = (n: number) => UKURAN * (n < 1 ? 0.6 : 2 ** n);

/** Warna laut di ubin: laut lepas dan air dekat pantai (gaya "marcelo" di barelang-iso, pipeline/tiles/laut_anime.py). */
const VS = "attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a*2.-1.,0.,1.);}";
const FS = `precision highp float;
varying vec2 u;
uniform sampler2D peta,pa,pb;
uniform vec2 oa,sa,ob,sb,px;
uniform float c,r;
const vec3 LEPAS=vec3(39.,89.,100.)/255.,PANTAI=vec3(60.,122.,128.)/255.;
float air(vec2 p){
  vec4 m=texture2D(peta,p);
  vec3 q=PANTAI-LEPAS,b=m.rgb/max(m.a,.02)-LEPAS;
  float t=clamp(dot(b,q)/dot(q,q),0.,1.);
  return mix(1.,clamp(1.-(length(b-t*q)*255.-10.)/26.,0.,1.),step(.02,m.a));
}
void main(){
  float al=air(u);
  if(al<=.004){gl_FragColor=vec4(0.);return;}
  float d=0.,e=0.;
  for(int i=0;i<8;i++){
    float w=float(i)*.7854;vec2 k=vec2(cos(w),sin(w))*px;
    d+=1.-air(u+k*r);e+=1.-air(u+k*r*.45);
  }
  vec3 s=mix(texture2D(pa,oa+u*sa).rgb,texture2D(pb,ob+u*sb).rgb,c);
  s=mix(s,vec3(.47,.81,.90),clamp(d/8.*.75+e/8.*.45,0.,.72));
  gl_FragColor=vec4(s*al,al);
}`;

export type Laut = { hapus: () => void };

type Petak = { tekstur: WebGLTexture };

function muatGambar(url: string): Promise<HTMLImageElement> {
  return new Promise((ya, tidak) => {
    const g = new Image();
    g.onload = () => ya(g);
    g.onerror = () => tidak(new Error("petak laut gagal dimuat"));
    g.src = url;
  });
}

function program(gl: WebGLRenderingContext): WebGLProgram | null {
  const p = gl.createProgram();
  for (const [jenis, sumber] of [
    [gl.VERTEX_SHADER, VS],
    [gl.FRAGMENT_SHADER, FS],
  ] as const) {
    const s = gl.createShader(jenis);
    if (!s) return null;
    gl.shaderSource(s, sumber);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

/** Pasang laut di atas kanvas peta dan di bawah garis rute serta penanda. `siap(false)`: tidak bisa, laut ubin dipakai. */
export function pasangLaut(O: typeof OpenSeadragon, v: OpenSeadragon.Viewer, siap?: (bisa: boolean) => void): Laut {
  const kanvas = document.createElement("canvas");
  kanvas.className = "bch-peta-laut";
  kanvas.setAttribute("aria-hidden", "true");
  const gl = kanvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  const p = gl && program(gl);
  let mati = false;
  if (!gl || !p) {
    siap?.(false);
    return { hapus: () => {} };
  }
  const tempel = () => {
    const d = (v.drawer as unknown as { canvas?: HTMLCanvasElement }).canvas;
    if (d && kanvas.previousSibling !== d) d.after(kanvas);
    return d;
  };
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const s = (n: string) => gl.getUniformLocation(p, n);
  const lok = { oa: s("oa"), sa: s("sa"), ob: s("ob"), sb: s("sb"), px: s("px"), c: s("c"), r: s("r") };
  ["peta", "pa", "pb"].forEach((n, i) => gl.uniform1i(s(n), i));

  const teksturPeta = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, teksturPeta);
  for (const [k, n] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, n);

  let petak: Petak[] = [];
  const gambar = () => {
    const d = tempel();
    const item = v.world.getItemAt(0);
    if (mati || !petak.length || !d?.width || !item || gl.isContextLost()) return;
    if (kanvas.width !== d.width || kanvas.height !== d.height) {
      kanvas.width = d.width;
      kanvas.height = d.height;
      kanvas.style.width = d.style.width;
      kanvas.style.height = d.style.height;
      gl.viewport(0, 0, d.width, d.height);
    }
    const lebar = v.container.clientWidth;
    const tinggi = v.container.clientHeight;
    const awal = v.viewport.viewerElementToImageCoordinates(new O.Point(0, tinggi));
    const zoom = v.viewport.viewportToImageZoom(v.viewport.getZoom(true));
    // Tingkat pecahan; peralihan antartingkat hanya di sepertiga tengah supaya kedua pola tidak lama bertumpuk.
    const n = Math.max(0, Math.min(TINGKAT_MAKS, -Math.log2(zoom)));
    const n0 = Math.min(TINGKAT_MAKS - 1, Math.floor(n));
    const pecah = Math.max(0, Math.min(1, (n - n0 - 1 / 3) * 3));
    const atur = (unit: number, tingkat: number, lo: WebGLUniformLocation | null, ls: WebGLUniformLocation | null) => {
      const satu = satuPetak(tingkat);
      gl.activeTexture(unit);
      gl.bindTexture(gl.TEXTURE_2D, petak[petakUntuk(tingkat)].tekstur);
      // Sisa bagi dihitung di sini (presisi ganda): koordinat peta sampai 250 ribu piksel terlalu besar untuk GPU HP.
      gl.uniform2f(lo, (awal.x / satu) % 1, (-awal.y / satu) % 1);
      gl.uniform2f(ls, lebar / zoom / satu, tinggi / zoom / satu);
    };
    atur(gl.TEXTURE1, n0, lok.oa, lok.sa);
    atur(gl.TEXTURE2, n0 + 1, lok.ob, lok.sb);
    gl.uniform1f(lok.c, pecah * pecah * (3 - 2 * pecah));
    gl.uniform2f(lok.px, 1 / lebar, 1 / tinggi);
    // Lebar air dangkal di pantai (piksel layar): tipis saat jauh, lebar saat dekat.
    gl.uniform1f(lok.r, Math.max(3.5, Math.min(26, 26 * zoom ** 0.45)));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, teksturPeta);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d);
    } catch {
      hapus(); // kanvas peta tidak boleh dibaca (gambar lintas asal tanpa CORS)
      siap?.(false);
      return;
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const hapus = () => {
    mati = true;
    v.removeHandler("update-viewport", gambar);
    kanvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  void Promise.all(PETAK.map(muatGambar))
    .then((g) => {
      if (mati) return;
      petak = g.map((im) => {
        const tekstur = gl.createTexture();
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tekstur);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        return { tekstur };
      });
      v.addHandler("update-viewport", gambar);
      gambar();
      siap?.(true);
    })
    .catch(() => {
      hapus();
      siap?.(false);
    });
  return { hapus };
}
