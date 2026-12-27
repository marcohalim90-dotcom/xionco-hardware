
const VS = `attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `precision mediump float;
varying vec2 uv;
uniform sampler2D aMati, aNyala, bMati, bNyala;
uniform vec4 L[8];        // pusat x, y, jari-jari x, y (pecahan gambar, dari kiri atas)
uniform float IA[8], IB[8];
uniform int n;
uniform float sapu, tepi; // 0..1 posisi sapuan, lebar tepi
uniform float terang;     // kecerahan dasar ruangan (0..1)
vec3 susun(sampler2D m, sampler2D y, float I[8], vec2 q, vec2 t){
  vec3 mati = texture2D(m, t).rgb, beda = texture2D(y, t).rgb - mati;
  float rata = 0.0;
  for (int k = 0; k < 8; k++) { if (k >= n) break; rata += I[k]; }
  rata /= max(float(n), 1.0);
  float jum = 0.03, isi = 0.03 * rata;
  for (int k = 0; k < 8; k++) { if (k >= n) break;
    vec2 d = (q - L[k].xy) / L[k].zw; float g = exp(-dot(d, d));
    jum += g; isi += g * I[k]; }
  return mati * terang + beda * (isi / jum);
}
void main(){
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  vec3 a = susun(aMati, aNyala, IA, q, uv);
  vec3 b = susun(bMati, bNyala, IB, q, uv);
  float t = smoothstep(sapu - tepi, sapu, q.x);
  gl_FragColor = vec4(mix(b, a, t), 1.0);
}`;

const muat = (src) => new Promise((ok, gagal) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = gagal; im.src = src; });

/**
 * canvas: elemen <canvas>. set: { a: [mati, nyala], b: [mati, nyala] } (b boleh kosong).
 * lampu: [{x, y, rx, ry}] dalam pecahan gambar. Mengembalikan pengendali, atau null bila WebGL tidak ada.
 */
export async function panggung(canvas, set, lampu) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const buat = (jenis, src) => { const s = gl.createShader(jenis); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, buat(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, buat(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const u = (nama) => gl.getUniformLocation(pr, nama);

  const tekstur = (im, unit) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    return t;
  };
  const [am, an] = await Promise.all(set.a.map(muat));
  canvas.width = am.naturalWidth; canvas.height = am.naturalHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
  tekstur(am, 0); tekstur(an, 1); tekstur(am, 2); tekstur(an, 3);
  gl.uniform1i(u('aMati'), 0); gl.uniform1i(u('aNyala'), 1); gl.uniform1i(u('bMati'), 2); gl.uniform1i(u('bNyala'), 3);

  const IA = new Float32Array(8), IB = new Float32Array(8);
  let sapu = -0.2, tepi = 0.08, terang = 1;
  const pasangLampu = (daftar) => {
    const L = new Float32Array(32);
    daftar.forEach((l, k) => L.set([l.x, l.y, l.rx, l.ry], k * 4));
    gl.uniform4fv(u('L'), L); gl.uniform1i(u('n'), daftar.length);
  };
  pasangLampu(lampu);

  let minta = false;
  const gambar = () => {
    minta = false;
    gl.uniform1fv(u('IA'), IA); gl.uniform1fv(u('IB'), IB);
    gl.uniform1f(u('sapu'), sapu); gl.uniform1f(u('tepi'), tepi); gl.uniform1f(u('terang'), terang);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const jadwal = () => { if (!minta) { minta = true; requestAnimationFrame(gambar); } };

  let bSiap = null;
  const muatB = async (pasang) => {
    const [bm, bn] = await Promise.all(pasang.map(muat));
    tekstur(bm, 2); tekstur(bn, 3); jadwal();
  };
  if (set.b) bSiap = muatB(set.b);

  jadwal();
  return {
    /** k: nomor lampu, v: 0..1. set 'a' (yang tampak di kanan sapuan) atau 'b'. */
    nyala(k, v, s = 'a') { (s === 'a' ? IA : IB)[k] = v; jadwal(); },
    semua(v, s = 'a') { (s === 'a' ? IA : IB).fill(v); jadwal(); },
    /** posisi sapuan: kiri sapuan = set b, kanan = set a. -0.2 = seluruhnya set a, 1.2 = seluruhnya set b. */
    sapu(v, lebar = 0.08) { sapu = v; tepi = lebar; jadwal(); },
    terang(v) { terang = v; jadwal(); },
    lampu: pasangLampu,
    /** ganti foto set a atau b (misalnya saat pengunjung memilih seri lain). */
    async foto(s, pasang) {
      const [m, y] = await Promise.all(pasang.map(muat));
      const unit = s === 'a' ? 0 : 2;
      tekstur(m, unit); tekstur(y, unit + 1); jadwal();
    },
    siapB: () => bSiap,
    gambar: jadwal,
  };
}
