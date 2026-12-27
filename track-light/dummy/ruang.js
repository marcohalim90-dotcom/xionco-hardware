import * as THREE from 'three';

const MAKS_KOTAK = 18;
export const HANGAT = new THREE.Color().setRGB(1, 0.79, 0.55); // 3000K setelah disesuaikan mata
const LUMEN = 85;
const PANGKAT = { flood: 1.3, grille: 7, folding: 7, spot: 42 };

/** Perabot kotak [x, y bawah, z, lebar, tinggi, dalam, terang] dalam meter. Letaknya ikut ukuran ruang. */
export function perabot(jenis, L, W, H) {
  const k = [], a = (...v) => k.push(v);
  const kiri = -L / 2, kanan = L / 2, blk = -W / 2, dpn = W / 2;
  if (jenis === 'tamu') {
    const p = Math.min(2.3, L - 1.2);
    a(0, 0.12, blk + 0.55, p, 0.3, 0.85, 0.5); a(0, 0.42, blk + 0.24, p, 0.4, 0.22, 0.5);
    a(-p / 2 - 0.1, 0.12, blk + 0.55, 0.2, 0.5, 0.85, 0.46); a(p / 2 + 0.1, 0.12, blk + 0.55, 0.2, 0.5, 0.85, 0.46);
    a(0, 0, blk + 1.75, Math.min(2.8, L - 0.8), 0.015, 1.7, 0.62); a(0, 0.3, blk + 1.65, 1.1, 0.05, 0.6, 0.34); a(0, 0.015, blk + 1.65, 0.7, 0.285, 0.36, 0.3);
    a(0, 1.35, blk + 0.02, 1.3, 0.85, 0.04, 0.3);
    a(kanan - 0.24, 0.15, 0.1, 0.42, 0.42, Math.min(1.9, W - 1.4), 0.36); a(kanan - 0.05, 0.95, 0.1, 0.05, 0.75, 1.3, 0.08);
    a(kiri + 0.5, 0.12, blk + 1.9, 0.72, 0.32, 0.72, 0.44); a(kiri + 0.22, 0.44, blk + 1.9, 0.16, 0.4, 0.72, 0.44);
  } else if (jenis === 'makan') {
    const p = Math.min(2, L - 1.6);
    a(0, 0.71, 0, p, 0.04, 0.95, 0.42); a(-p / 2 + 0.25, 0, 0, 0.08, 0.71, 0.7, 0.3); a(p / 2 - 0.25, 0, 0, 0.08, 0.71, 0.7, 0.3);
    for (const x of [-p / 3, 0, p / 3]) for (const s of [-1, 1]) { a(x, 0.42, s * 0.72, 0.44, 0.06, 0.44, 0.5); if (k.length < 14) a(x, 0.48, s * 0.92, 0.44, 0.38, 0.05, 0.5); }
    a(0, 0, blk + 0.24, Math.min(1.8, L - 1), 0.8, 0.44, 0.38); a(0, 1.25, blk + 0.02, 1.1, 0.9, 0.04, 0.3);
  } else if (jenis === 'tidur') {
    a(0, 0.1, blk + 1.08, 1.7, 0.35, 2.05, 0.4); a(0, 0.45, blk + 1.12, 1.62, 0.14, 1.94, 0.66); a(0, 0.3, blk + 0.04, 2.1, 0.85, 0.08, 0.4);
    a(-0.42, 0.59, blk + 0.4, 0.66, 0.13, 0.42, 0.72); a(0.42, 0.59, blk + 0.4, 0.66, 0.13, 0.42, 0.72);
    a(-1.15, 0, blk + 0.28, 0.44, 0.48, 0.4, 0.36); a(1.15, 0, blk + 0.28, 0.44, 0.48, 0.4, 0.36);
    a(0, 0, blk + 1.9, Math.min(2.9, L - 0.5), 0.015, 1.5, 0.6); a(kiri + 0.3, 0, dpn - 1, 0.58, Math.min(2.2, H - 0.3), 1.6, 0.48);
  } else if (jenis === 'dapur') {
    a(0, 0, blk + 0.31, L - 0.1, 0.88, 0.6, 0.42); a(0, 0.88, blk + 0.32, L - 0.08, 0.04, 0.64, 0.6); a(0, 1.5, blk + 0.18, L - 0.9, 0.7, 0.34, 0.5);
    a(kanan - 0.34, 0.92, blk + 0.34, 0.6, 1.2, 0.62, 0.34);
    const p = Math.min(1.8, L - 1.6); a(0, 0, Math.min(0.55, dpn - 0.9), p, 0.88, 0.7, 0.36); a(0, 0.88, Math.min(0.55, dpn - 0.9), p + 0.1, 0.04, 0.8, 0.62);
  } else {
    a(0, 0, blk + 0.22, L - 1.2, 0.4, 0.4, 0.4); for (const y of [0.95, 1.5]) a(0, y, blk + 0.2, L - 1.2, 0.04, 0.34, 0.48);
    for (const x of [-L * 0.24, 0, L * 0.24]) a(x, 0, 0, 0.95, 0.85, 0.65, 0.5);
    for (const x of [-L * 0.24, 0, L * 0.24]) a(x, 0.85, 0, 0.4, 0.28, 0.3, 0.3);
    a(kiri + 0.24, 0, 0.1, 0.42, 1.9, Math.min(2.6, W - 1.6), 0.42); a(kanan - 0.3, 0, 0.6, 0.55, 1.02, Math.min(1.8, W - 2), 0.36);
    for (const y of [0.99, 1.54]) for (const x of [-1, 0, 1]) a(x * L * 0.24, y, blk + 0.2, 0.34, 0.24, 0.24, 0.32);
  }
  return k.slice(0, MAKS_KOTAK);
}

export function buatRuang(renderer, { ringan = false } = {}) {
  const N = ringan ? 640 : 1024;
  const peta = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
  const seragam = {
    uP: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uArah: { value: new THREE.Vector3() }, uN: { value: 1 }, uFluks: { value: 0 },
    uMin: { value: Array.from({ length: MAKS_KOTAK }, () => new THREE.Vector3(9e3, 9e3, 9e3)) }, uMaks: { value: Array.from({ length: MAKS_KOTAK }, () => new THREE.Vector3(9e3, 9e3, 9e3)) }, uKotak: { value: 0 }, uKanal: { value: new THREE.Vector2(1, 0) },
  };
  const bakar = new THREE.ShaderMaterial({
    uniforms: seragam, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'attribute vec2 petak; attribute vec3 sisi; varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = sisi; gl_Position = vec4(petak * 2.0 - 1.0, 0.0, 1.0); }',
    fragmentShader: `
      precision highp float; varying vec3 vP; varying vec3 vN;
      uniform vec3 uP[2]; uniform vec3 uArah; uniform float uN; uniform float uFluks; uniform vec3 uMin[${MAKS_KOTAK}]; uniform vec3 uMaks[${MAKS_KOTAK}]; uniform int uKotak; uniform vec2 uKanal;
      float terhalang(vec3 o, vec3 d){ // sinar ke lampu memotong perabot?
        vec3 inv = 1.0 / (d + vec3(1e-6));
        for (int i = 0; i < ${MAKS_KOTAK}; i++) { if (i >= uKotak) break;
          vec3 a = (uMin[i] - o) * inv, b = (uMaks[i] - o) * inv; vec3 lo = min(a, b), hi = max(a, b);
          float n = max(max(lo.x, lo.y), lo.z), f = min(min(hi.x, hi.y), hi.z);
          if (n < f && f > 0.002 && n < 0.98) return 1.0; }
        return 0.0; }
      void main(){
        float e = 0.0; vec3 o = vP + vN * 0.012;
        for (int k = 0; k < 4; k++) {
          vec3 s = mix(uP[0], uP[1], (float(k) + 0.5) / 4.0); vec3 d = s - o; float r2 = max(dot(d, d), 0.012); vec3 l = d / sqrt(r2);
          float c = dot(vN, l), g = dot(-l, uArah); if (c <= 0.0 || g <= 0.0) continue;
          e += c * pow(g, uN) / r2 * (1.0 - terhalang(o, d)); }
        gl_FragColor = vec4(uKanal * (e * 0.25 * uFluks * (uN + 1.0) / 6.28318), 0.0, 1.0); }`,
  });
  const lihatSeragam = { uPeta: { value: peta.texture }, uSuasana: { value: new THREE.Color() }, uPantul: { value: new THREE.Color() }, uHangat: { value: HANGAT }, uGain: { value: 1 }, uMuncul: { value: 0 }, uDenah: { value: 0 }, uLatar: { value: new THREE.Color() } };
  const lihat = new THREE.ShaderMaterial({
    uniforms: lihatSeragam, transparent: true,
    vertexShader: 'attribute vec2 petak; attribute vec3 sisi; attribute float terang; attribute float lantai; varying vec2 vU; varying float vT; varying vec3 vP; varying vec3 vN; varying float vL; void main(){ vU = petak; vT = terang; vP = position; vN = sisi; vL = lantai; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      precision highp float; varying vec2 vU; varying float vT; varying vec3 vP; varying vec3 vN; varying float vL;
      uniform sampler2D uPeta; uniform vec3 uSuasana, uPantul, uHangat, uLatar; uniform float uGain, uMuncul, uDenah;
      void main(){
        vec2 p = max(texture2D(uPeta, vU).rg, 0.0); vec3 e = p.r * uHangat * uGain + p.g * vec3(0.94, 0.98, 1.06);
        float hadap = 0.82 + 0.18 * vN.y + 0.1 * vN.x;
        vec3 c = vT * (e + uPantul + uSuasana) * mix(1.0, hadap, 0.8) / 150.0;
        c = 1.0 - exp(-c);
        gl_FragColor = vec4(c, uMuncul);
        #include <colorspace_fragment>
      }`,
  });
  const layarBakar = new THREE.Scene(), kameraBakar = new THREE.Camera();
  const jala = new THREE.Mesh(new THREE.BufferGeometry(), lihat), jalaBakar = new THREE.Mesh(new THREE.BufferGeometry(), bakar);
  jala.frustumCulled = jalaBakar.frustumCulled = false; layarBakar.add(jalaBakar);
  let luas = 1, lama = new Map(), ukuran = null, fluksTotal = 0, siang = 0;

  function bentuk(jenis, L, W, H) {
    ukuran = { jenis, L, W, H };
    const sisi = []; // {o, a, b, n, t, lantai}: sudut asal, dua rusuk, arah hadap
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const s = (o, a, b, t, lantai = 0) => sisi.push({ o, a, b, n: a.clone().cross(b).normalize(), t, lantai });
    const l = L / 2, w = W / 2;
    s(V(-l, 0, w), V(L, 0, 0), V(0, 0, -W), 0.4, 1);            // lantai
    s(V(-l, H, -w), V(L, 0, 0), V(0, 0, W), 0.74);               // plafon, menghadap ke bawah
    s(V(-l, 0, -w), V(L, 0, 0), V(0, H, 0), 0.6);                // belakang
    s(V(l, 0, w), V(-L, 0, 0), V(0, H, 0), 0.6);                 // depan
    s(V(-l, 0, w), V(0, 0, -W), V(0, H, 0), 0.6);                // kiri
    s(V(l, 0, -w), V(0, 0, W), V(0, H, 0), 0.6);                 // kanan
    const kotak = perabot(jenis, L, W, H);
    kotak.forEach(([x, y, z, p, t, d, terang], i) => {
      const a = V(x - p / 2, y, z - d / 2), b = V(x + p / 2, y + t, z + d / 2);
      seragam.uMin.value[i].copy(a).addScalar(0.004); seragam.uMaks.value[i].copy(b).subScalar(0.004);
      s(V(a.x, b.y, b.z), V(p, 0, 0), V(0, 0, -d), terang); s(V(a.x, a.y, b.z), V(p, 0, 0), V(0, t, 0), terang);
      s(V(b.x, a.y, a.z), V(-p, 0, 0), V(0, t, 0), terang); s(V(b.x, a.y, b.z), V(0, 0, -d), V(0, t, 0), terang); s(V(a.x, a.y, a.z), V(0, 0, d), V(0, t, 0), terang);
    });
    seragam.uKotak.value = kotak.length;
    luas = 2 * (L * W + L * H + W * H);
    const urut = sisi.map((x, i) => i).sort((p, q) => sisi[q].b.length() - sisi[p].b.length());
    let rapat = 260;
    for (;; rapat *= 0.94) {
      let x = 0, y = 0, baris = 0, muat = true;
      for (const i of urut) {
        const q = sisi[i]; q.w = Math.max(4, Math.ceil(q.a.length() * rapat) + 2); q.h = Math.max(4, Math.ceil(q.b.length() * rapat) + 2);
        if (q.w > N) { muat = false; break; }
        if (x + q.w > N) { x = 0; y += baris; baris = 0; }
        q.x = x; q.y = y; x += q.w; baris = Math.max(baris, q.h);
        if (y + q.h > N) { muat = false; break; }
      }
      if (muat) break;
    }
    const isi = (lebih) => { // lebih: satu piksel melewati tepi, supaya pinggir petak tidak bocor
      const pos = [], pet = [], nor = [], ter = [], lan = [], idx = [];
      sisi.forEach((q) => {
        const n0 = pos.length / 3, ex = lebih ? 1 / (q.w - 2) : 0, ey = lebih ? 1 / (q.h - 2) : 0, pad = lebih ? 0 : 1;
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const uu = u ? 1 + ex : -ex, vv = v ? 1 + ey : -ey;
          pos.push(q.o.x + q.a.x * uu + q.b.x * vv, q.o.y + q.a.y * uu + q.b.y * vv, q.o.z + q.a.z * uu + q.b.z * vv);
          pet.push((q.x + (u ? q.w - pad : pad)) / N, (q.y + (v ? q.h - pad : pad)) / N);
          nor.push(q.n.x, q.n.y, q.n.z); ter.push(q.t); lan.push(q.lantai);
        }
        idx.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('petak', new THREE.Float32BufferAttribute(pet, 2));
      g.setAttribute('sisi', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('terang', new THREE.Float32BufferAttribute(ter, 1)); g.setAttribute('lantai', new THREE.Float32BufferAttribute(lan, 1));
      g.setIndex(idx); return g;
    };
    jala.geometry.dispose(); jalaBakar.geometry.dispose();
    jala.geometry = isi(false); jalaBakar.geometry = isi(true);
    lama = null;
  }

  const satu = (l, tanda) => {
    seragam.uP.value[0].set(...l.a); seragam.uP.value[1].set(...l.b); seragam.uArah.value.set(...l.arah).normalize();
    seragam.uKanal.value.set(l.siang ? 0 : 1, l.siang ? 1 : 0); seragam.uN.value = l.n; seragam.uFluks.value = l.fluks * tanda; renderer.render(layarBakar, kameraBakar);
  };
  /** lampu: [{id, a, b, arah, jenis, w}] dalam meter. Hanya yang berubah dihitung ulang. */
  function cahaya(lampu, seret = false) {
    const baru = new Map(lampu.map((l) => { const x = { a: l.a, b: l.b, arah: l.arah, n: PANGKAT[l.jenis], fluks: l.w * LUMEN }; return [l.id, { ...x, k: JSON.stringify(x) }]; }));
    if (siang) { // siang: jendela lebar di dinding kiri
      const { L, W, H } = ukuran; const x = { a: [-L / 2 + 0.05, H * 0.55, -W * 0.3], b: [-L / 2 + 0.05, H * 0.55, W * 0.3], arah: [1, 0, 0], n: 1, fluks: 1100 * L * W / 8, siang: 1 }; baru.set('siang', { ...x, k: JSON.stringify(x) });
    }
    const sasaran = renderer.getRenderTarget(), oto = renderer.autoClear; renderer.autoClear = false;
    renderer.setRenderTarget(peta);
    let ubah = 0; if (lama) { for (const [i, x] of baru) if (lama.get(i)?.k !== x.k) ubah++; for (const i of lama.keys()) if (!baru.has(i)) ubah++; }
    if (!lama || (!seret && ubah > 0) || ubah > baru.size / 2) {
      const c = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); renderer.setClearColor(c, al);
      for (const x of baru.values()) satu(x, 1);
    } else {
      for (const [i, x] of lama) if (baru.get(i)?.k !== x.k) satu(x, -1);
      for (const [i, x] of baru) if (lama.get(i)?.k !== x.k) satu(x, 1);
    }
    renderer.setRenderTarget(sasaran); renderer.autoClear = oto; lama = baru;
    fluksTotal = lampu.reduce((t, l) => t + l.w * LUMEN, 0);
  }
  return {
    jala, bentuk, cahaya, seragam: lihatSeragam,
    siang(v) { if (siang !== v) { siang = v; lama = lama && null; } },
    /** terang dasar: supaya denah terbaca walau lampu mati */
    suasana(denah) {
      const pantul = fluksTotal * 0.3 / luas; // pantulan dinding secara kasar
      lihatSeragam.uPantul.value.copy(HANGAT).multiplyScalar(pantul * lihatSeragam.uGain.value);
      const d = 5 + 20 * denah; lihatSeragam.uSuasana.value.setRGB(d, d, d * 1.04);
      if (siang) lihatSeragam.uSuasana.value.add(new THREE.Color(74, 80, 88));
      lihatSeragam.uDenah.value = denah;
    },
  };
}
