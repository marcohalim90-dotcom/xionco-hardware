import * as THREE from 'three';

const MAKS_KOTAK = 36, LT = 256; // LT: lebar peta titik perabot
export const HANGAT = new THREE.Color().setRGB(1, 0.72, 0.435); // 3000K setelah disesuaikan mata
const LUMEN = 85;
const PANGKAT = { flood: 1.3, grille: 7, folding: 7, spot: 34 };

const BH = {
  plafon: [0, 0.54, 0.44, 0.335], panel: [1, 0.46, 0.355, 0.25], slat: [2, 0.105, 0.058, 0.034], batu: [3, 0.27, 0.215, 0.16], plester: [0, 0.4, 0.33, 0.25],
  kain: [4, 0.5, 0.405, 0.295], kainGelap: [4, 0.15, 0.108, 0.075], kainAbu: [4, 0.3, 0.26, 0.215], putih: [4, 0.72, 0.66, 0.57], tirai: [4, 0.34, 0.265, 0.185],
  marmer: [5, 0.085, 0.064, 0.05], marmerTerang: [5, 0.5, 0.44, 0.36], karpet: [6, 0.3, 0.235, 0.165], kaca: [7, 0, 0, 0], kayu: [8, 0.2, 0.125, 0.078], kayuTua: [8, 0.07, 0.041, 0.026],
  daun: [9, 0.3, 0.2, 0.055], hitam: [10, 0.018, 0.016, 0.015], keramik: [10, 0.05, 0.04, 0.033], kertas: [10, 0.5, 0.43, 0.34], tembaga: [10, 0.36, 0.17, 0.08], lukisan: [11, 0.4, 0.32, 0.23],
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Pengumpul bentuk perabot: titik rapat supaya cahaya terbaca di permukaannya, dan kotak penghalang untuk bayangan. */
function perajin() {
  const pos = [], nor = [], bah = [], idx = [], kotak = [];
  const titik = (p, n, b) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); bah.push(b[1], b[2], b[3], b[0]); return pos.length / 3 - 1; };
  const halang = (x, y, z, p, t, d) => kotak.push([V(x - p / 2, y, z - d / 2), V(x + p / 2, y + t, z + d / 2)]);
  /** Balok bersudut lembut, alasnya di y. gembung: cembung di tengah (bantal, dudukan). putar: derajat di sumbu tegak; miring: sandar ke belakang. */
  function kb(x, y, z, p, t, d, r, bahan, { gembung = 0, putar = 0, miring = 0, bayang = true, rapat = 0.075 } = {}) {
    r = Math.min(r, p / 2, t / 2, d / 2); const h = [p / 2, t / 2, d / 2], b = BH[bahan], sudut = r > 0.02 ? 4 : r > 0.004 ? 2 : 1;
    const deret = (s) => { const o = []; for (let i = 0; i < sudut; i++) o.push(-s + r * (1 - Math.cos(i / sudut * Math.PI / 2))); const n = Math.max(1, Math.ceil((2 * s - 2 * r) / rapat)); for (let i = 0; i <= n; i++) o.push(-s + r + (2 * s - 2 * r) * i / n); for (let i = sudut - 1; i >= 0; i--) o.push(s - r * (1 - Math.cos(i / sudut * Math.PI / 2))); return o; };
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-miring * Math.PI / 180, putar * Math.PI / 180, 0, 'YXZ')), pusat = V(x, y + h[1], z);
    for (const [ax, u, v] of [[0, 2, 1], [1, 0, 2], [2, 0, 1]]) for (const s of [-1, 1]) {
      if (ax === 1 && s < 0 && y < 0.02) continue; // alas yang menempel lantai
      const U = deret(h[u]), W = deret(h[v]), mulai = pos.length / 3;
      for (const w of W) for (const q of U) {
        const c = [0, 0, 0]; c[ax] = s * h[ax]; c[u] = q; c[v] = w;
        const dalam = c.map((e, i) => Math.max(-h[i] + r, Math.min(h[i] - r, e))), n = V(c[0] - dalam[0], c[1] - dalam[1], c[2] - dalam[2]); if (n.lengthSq() < 1e-10) n.setComponent(ax, s); n.normalize();
        const P = V(...dalam).addScaledVector(n, r); let N = n.clone();
        if (gembung) { const e = c.map((k, i) => k / h[i]), g = (i, j) => (1 - e[i] ** 2) * (1 - e[j] ** 2); P.addScaledVector(n, gembung * g(u, v)); const k = gembung * 2; N.setComponent(u, n.getComponent(u) + k * e[u] * (1 - e[v] ** 2) / h[u]); N.setComponent(v, n.getComponent(v) + k * e[v] * (1 - e[u] ** 2) / h[v]); N.normalize(); }
        titik(P.applyMatrix4(M).add(pusat), bahan === 'karpet' ? V(0, 1, 0) : N.applyMatrix4(M), b); // karpet setipis ini diterangi seperti permukaannya
      }
      const l = U.length, balik = (ax === 0 ? -s : ax === 1 ? -s : s) > 0;
      for (let j = 0; j < W.length - 1; j++) for (let i = 0; i < l - 1; i++) { const a = mulai + j * l + i, B = a + 1, C = a + l + 1, D = a + l; if (balik) idx.push(a, B, C, a, C, D); else idx.push(a, C, B, a, D, C); }
    }
    if (bayang) { const e = Math.min(r * 0.3 + 0.012, p * 0.3, t * 0.3, d * 0.3), c = Math.abs(Math.cos(putar * Math.PI / 180)), si = Math.abs(Math.sin(putar * Math.PI / 180)); halang(x, y + e, z, p * c + d * si - 2 * e, t - 2 * e, p * si + d * c - 2 * e); }
  }
  /** Benda putar: vas, mangkuk, kaki meja. profil [[jari-jari, tinggi], ...] */
  function bubut(x, y, z, profil, bahan, bayang = true) {
    const S = 28, b = BH[bahan], mulai = pos.length / 3, n = profil.length;
    for (let j = 0; j < n; j++) { const a = profil[Math.max(0, j - 1)], c = profil[Math.min(n - 1, j + 1)], dr = c[0] - a[0], dy = c[1] - a[1], q = Math.hypot(dr, dy) || 1; for (let i = 0; i <= S; i++) { const w = i / S * Math.PI * 2, cs = Math.cos(w), sn = Math.sin(w); titik(V(x + cs * profil[j][0], y + profil[j][1], z + sn * profil[j][0]), V(cs * dy / q, -dr / q, sn * dy / q), b); } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < S; i++) { const a = mulai + j * (S + 1) + i, d = a + S + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
    if (bayang) { const r = Math.max(...profil.map((q) => q[0])) * 0.72, t = Math.max(...profil.map((q) => q[1])); halang(x, y + 0.01, z, 2 * r, t * 0.9, 2 * r); }
  }
  /** Tirai bergelombang di bidang x tetap, menghadap ke arah sx. */
  function tirai(x, z0, z1, y0, y1, sx) {
    const b = BH.tirai, n = Math.ceil((z1 - z0) / 0.014), m = Math.ceil((y1 - y0) / 0.12), mulai = pos.length / 3;
    const g = (z) => 0.038 * Math.sin(z * 52) + 0.014 * Math.sin(z * 23 + 1.3);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, dg = (g(z + 0.004) - g(z - 0.004)) / 0.008; titik(V(x + sx * (0.05 + g(z)), y0 + (y1 - y0) * j / m, z), V(sx, 0, -sx * dg * sx).normalize(), b); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = mulai + j * (n + 1) + i, d = a + n + 1; if (sx > 0) idx.push(a, d, a + 1, a + 1, d, d + 1); else idx.push(a, a + 1, d, a + 1, d + 1, d); }
  }
  /** Ranting kering dengan daun kecil, dari angka acak yang selalu sama. */
  function ranting(x, y, z, tinggi, banyak = 9, bahan = 'daun') {
    let s = 7; const ac = () => (s = (s * 16807) % 2147483647) / 2147483647, b = BH[bahan], k = BH.kayuTua;
    const pita = (a, c, l, w) => { const d = c.clone().sub(a), n = V(-d.z, 0, d.x).normalize(); if (!n.lengthSq()) n.set(1, 0, 0); for (const e of [n, n.clone().cross(d).normalize()]) { const N = e.clone().cross(d).normalize(); const i = titik(a.clone().addScaledVector(e, -l), N, w); titik(a.clone().addScaledVector(e, l), N, w); titik(c.clone().addScaledVector(e, l * 0.5), N, w); titik(c.clone().addScaledVector(e, -l * 0.5), N, w); idx.push(i, i + 1, i + 2, i, i + 2, i + 3, i, i + 2, i + 1, i, i + 3, i + 2); } };
    for (let i = 0; i < banyak; i++) {
      const w = i * 2.4 + ac(), l = 0.18 + ac() * 0.34; let p = V(x, y, z); const arah = V(Math.cos(w) * l, 1, Math.sin(w) * l).normalize(), T = tinggi * (0.6 + ac() * 0.4);
      for (let j = 0; j < 7; j++) {
        const q = p.clone().addScaledVector(arah, T / 7); arah.x += (ac() - 0.5) * 0.35; arah.z += (ac() - 0.5) * 0.35; arah.normalize(); pita(p, q, 0.0035, k);
        if (j > 1) for (let e = 0; e < 5; e++) { const c = p.clone().lerp(q, ac()).add(V((ac() - 0.5) * 0.13, (ac() - 0.3) * 0.1, (ac() - 0.5) * 0.13)); pita(c, c.clone().add(V((ac() - 0.5) * 0.045, 0.02 + ac() * 0.02, (ac() - 0.5) * 0.045)), 0.0085, b); }
        p = q;
      }
    }
  }
  return { pos, nor, bah, idx, kotak, kb, bubut, tirai, ranting, halang };
}
const VAS = [[0.07, 0], [0.1, 0.03], [0.13, 0.12], [0.135, 0.2], [0.11, 0.29], [0.06, 0.34], [0.052, 0.38], [0.066, 0.405], [0.055, 0.405], [0.045, 0.37]];
const MANGKUK = [[0.07, 0], [0.09, 0.012], [0.17, 0.05], [0.215, 0.1], [0.22, 0.118], [0.205, 0.115], [0.16, 0.066], [0, 0.04]];

/** Isi tiap ruang. Letaknya ikut ukuran ruang, dinding belakang di -W/2, jendela di kanan. */
function perabot(b, jenis, L, W, H) {
  const { kb, bubut, tirai, ranting } = b, kiri = -L / 2, kanan = L / 2, blk = -W / 2, dpn = W / 2;
  const buku = (x, y, z, putar = 0) => { kb(x, y, z, 0.3, 0.028, 0.21, 0.003, 'kertas', { putar }); kb(x + 0.01, y + 0.029, z, 0.27, 0.022, 0.19, 0.003, 'kainGelap', { putar: putar + 5 }); kb(x, y + 0.052, z, 0.24, 0.024, 0.17, 0.003, 'kertas', { putar: putar - 4 }); };
  const bantal = (x, y, z, l, t, bahan, putar = 0) => kb(x, y, z, l, t, 0.1, 0.05, bahan, { gembung: 0.05, putar, miring: 16, rapat: 0.05, bayang: false });
  const kursi = (x, z, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); kb(x, 0.4, z, 0.48, 0.09, 0.47, 0.04, 'kain', { gembung: 0.012, putar: a }); kb(x - s * 0.21, 0.47, z - c * 0.21, 0.47, 0.36, 0.06, 0.03, 'kain', { putar: a, miring: 8 }); for (const [p, q] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) kb(x + p * c + q * s, 0, z - p * s + q * c, 0.028, 0.41, 0.028, 0.006, 'kayuTua', { bayang: false }); };
  const jendela = L > 3 && jenis !== 'toko';
  if (jendela) { // kusen dan tirai
    const z0 = blk + W * 0.28, z1 = dpn - 0.05, n = Math.max(2, Math.round((z1 - z0) / 0.95)); for (let i = 0; i <= n; i++) kb(kanan - 0.03, 0, z0 + (z1 - z0) * i / n, 0.06, H - 0.24, 0.045, 0.004, 'hitam', { bayang: false });
    kb(kanan - 0.03, 0, (z0 + z1) / 2, 0.06, 0.05, z1 - z0, 0.004, 'hitam', { bayang: false }); kb(kanan - 0.03, H - 0.28, (z0 + z1) / 2, 0.06, 0.05, z1 - z0, 0.004, 'hitam', { bayang: false });
    if (jenis !== 'dapur') tirai(kanan - 0.1, blk + 0.06, z0 + W * 0.1, 0.015, H - 0.1, -1);
  }
  if (jenis === 'tamu') {
    const p = Math.min(3.35, L - 1.35), x0 = -p / 2 - 0.05, z = blk + 0.72, dl = 0.98, sek = (p - 0.24) / 3;
    kb(0, 0, blk + 1.62, Math.min(4.1, L - 0.7), 0.014, Math.min(2.5, W - 1.1), 0.012, 'karpet', { bayang: false });
    kb(x0 + p / 2, 0.05, z, p, 0.13, dl, 0.05, 'kain'); // alas
    for (let i = 0; i < 2; i++) kb(x0 + 0.24 + sek * (i + 0.5), 0.17, z + 0.1, sek - 0.008, 0.25, dl - 0.22, 0.075, 'kain', { gembung: 0.022 });
    kb(x0 + 0.24 + sek * 2.5, 0.05, z + 0.44, sek, 0.37, dl + 0.72, 0.085, 'kain', { gembung: 0.022 }); // sisi panjang untuk selonjor
    for (let i = 0; i < 3; i++) kb(x0 + 0.24 + sek * (i + 0.5), 0.34, blk + 0.32, sek - 0.01, 0.4, 0.26, 0.1, 'kain', { gembung: 0.02 });
    kb(x0 + 0.13, 0.05, z, 0.26, 0.56, dl, 0.09, 'kain', { gembung: 0.01 });
    bantal(x0 + 0.58, 0.43, z + 0.0, 0.46, 0.38, 'kain', 12); bantal(x0 + 1.0, 0.43, z + 0.07, 0.54, 0.3, 'kainGelap', -4); bantal(x0 + p - 0.6, 0.43, z + 0.0, 0.46, 0.37, 'kain', -10);
    const zm = blk + 2.1; kb(-0.1, 0.06, zm, Math.min(1.75, L * 0.36), 0.25, 0.82, 0.008, 'marmer'); kb(-0.1, 0.018, zm, Math.min(1.5, L * 0.3), 0.045, 0.62, 0.004, 'hitam', { bayang: false });
    buku(-0.44, 0.311, zm + 0.02, 4); bubut(0.2, 0.311, zm - 0.02, MANGKUK, 'marmer');
    const lc = Math.min(2.1, W - 1.4), zc = blk + 0.95 + lc / 2; kb(kiri + 0.24, 0.07, zc, 0.44, 0.48, lc, 0.006, 'kayu'); kb(kiri + 0.23, 0, zc, 0.36, 0.08, lc - 0.08, 0.004, 'hitam', { bayang: false }); kb(kiri + 0.245, 0.55, zc, 0.47, 0.03, lc + 0.03, 0.005, 'kayu');
    bubut(kiri + 0.25, 0.58, blk + 1.35, VAS, 'keramik'); ranting(kiri + 0.25, 0.95, blk + 1.35, 0.66); buku(kiri + 0.26, 0.58, blk + 1.95, 84);
  } else if (jenis === 'makan') {
    const p = Math.min(2.1, L - 1.5); kb(0, 0, 0.1, Math.min(3.1, L - 0.6), 0.014, Math.min(2.4, W - 0.9), 0.012, 'karpet', { bayang: false });
    kb(0, 0.7, 0.1, p, 0.05, 0.95, 0.02, 'kayu'); for (const s of [-1, 1]) kb(s * (p / 2 - 0.36), 0.016, 0.1, 0.16, 0.69, 0.56, 0.05, 'kayu');
    for (const x of [-p / 3.4, p / 3.4]) { kursi(x, -0.55, 0); kursi(x, 0.78, 180); } bubut(-0.12, 0.75, 0.1, MANGKUK, 'marmer'); bubut(0.42, 0.75, 0.02, VAS.map(([r, y]) => [r * 0.72, y * 0.72]), 'keramik'); ranting(0.42, 1.02, 0.02, 0.45, 6);
    const lb = Math.min(2, L - 1.1); kb(-0.2, 0.1, blk + 0.24, lb, 0.66, 0.42, 0.006, 'kayuTua'); kb(-0.2, 0, blk + 0.22, lb - 0.1, 0.11, 0.34, 0.004, 'hitam', { bayang: false }); bubut(-0.2 + lb * 0.34, 0.76, blk + 0.24, VAS, 'keramik'); buku(-0.2 - lb * 0.3, 0.76, blk + 0.25, 3);
    kb(-0.2, 1.22, blk + 0.02, 1.15, 0.86, 0.035, 0.004, 'hitam', { bayang: false }); kb(-0.2, 1.245, blk + 0.04, 1.1, 0.81, 0.008, 0.002, 'lukisan', { bayang: false });
  } else if (jenis === 'tidur') {
    kb(0, 0, blk + 1.6, Math.min(3.2, L - 0.6), 0.014, Math.min(2.2, W - 1), 0.012, 'karpet', { bayang: false });
    kb(0, 0.05, blk + 1.12, 1.84, 0.22, 2.1, 0.03, 'kainAbu'); kb(0, 0.26, blk + 1.14, 1.74, 0.24, 2, 0.08, 'putih', { gembung: 0.012 }); kb(0, 0.37, blk + 1.5, 1.86, 0.17, 1.36, 0.075, 'kain', { gembung: 0.02 }); kb(0, 0.52, blk + 1.86, 1.88, 0.045, 0.5, 0.022, 'kainGelap', { gembung: 0.006 });
    const lh = Math.min(3, L - 0.5), n = 5; for (let i = 0; i < n; i++) kb(-lh / 2 + lh * (i + 0.5) / n, 0.1, blk + 0.05, lh / n - 0.006, 1.05, 0.09, 0.035, 'kainAbu', { gembung: 0.008 });
    for (const s of [-1, 1]) { bantal(s * 0.43, 0.48, blk + 0.3, 0.72, 0.44, 'putih', 0); bantal(s * 0.41, 0.47, blk + 0.46, 0.56, 0.34, 'kain', -s * 4); kb(s * 1.24, 0.14, blk + 0.33, 0.5, 0.3, 0.4, 0.008, 'kayuTua'); }
    bantal(0, 0.46, blk + 0.6, 0.5, 0.26, 'kainGelap'); bubut(-1.28, 0.44, blk + 0.32, VAS.map(([r, y]) => [r * 0.6, y * 0.6]), 'keramik'); buku(1.24, 0.44, blk + 0.33, 6);
    const lt = Math.min(2.1, W - 1.5); for (let i = 0; i < 3; i++) kb(kiri + 0.29, 0.02, blk + 0.02 + lt * (i + 0.5) / 3, 0.56, H - 0.22, lt / 3 - 0.006, 0.004, 'kayuTua');
  } else if (jenis === 'dapur') {
    const p = L - 0.9, x0 = kiri + 0.05, n = Math.max(3, Math.round(p / 0.6)); kb(x0 + p / 2, 0, blk + 0.29, p, 0.1, 0.5, 0.003, 'hitam', { bayang: false });
    for (let i = 0; i < n; i++) { const x = x0 + p * (i + 0.5) / n; kb(x, 0.1, blk + 0.31, p / n - 0.005, 0.76, 0.58, 0.003, 'kayuTua'); kb(x, 1.52, blk + 0.19, p / n - 0.005, Math.min(0.9, H - 1.75), 0.35, 0.003, 'kayu'); }
    kb(x0 + p / 2, 0.86, blk + 0.32, p + 0.02, 0.035, 0.63, 0.004, 'marmerTerang'); kb(x0 + p / 2, 0.895, blk + 0.012, p, 0.62, 0.014, 0.003, 'marmerTerang', { bayang: false });
    kb(kanan - 0.42, 0.02, blk + 0.34, 0.72, Math.min(2.2, H - 0.3), 0.64, 0.006, 'hitam'); bubut(x0 + 0.4, 0.895, blk + 0.28, VAS.map(([r, y]) => [r * 0.7, y * 0.7]), 'keramik'); ranting(x0 + 0.4, 1.14, blk + 0.28, 0.34, 6);
    kb(x0 + p * 0.55, 0.896, blk + 0.32, 0.58, 0.008, 0.44, 0.003, 'hitam', { bayang: false });
    const pi = Math.min(1.9, L - 1.5), z = Math.min(0.55, dpn - 0.9); kb(-0.1, 0.05, z, pi, 0.82, 0.72, 0.004, 'kayu'); kb(-0.1, 0.87, z, pi + 0.1, 0.045, 0.84, 0.006, 'marmerTerang'); bubut(-0.1 + pi * 0.26, 0.915, z, MANGKUK, 'marmer'); buku(-0.1 - pi * 0.28, 0.915, z, 8);
  } else { // toko: rak dinding, meja pajang, meja kasir
    const p = Math.min(6.4, L - 1.4), n = Math.max(3, Math.round(p / 1.05)); for (let i = 0; i <= n; i++) kb(-p / 2 + p * i / n, 0, blk + 0.2, 0.03, 2.35, 0.38, 0.003, 'kayuTua', { bayang: i % 2 === 0 }); for (const y of [0.42, 0.98, 1.54, 2.1]) kb(0, y, blk + 0.2, p, 0.03, 0.37, 0.003, 'kayu');
    for (let i = 0; i < n; i++) { const x = -p / 2 + p * (i + 0.5) / n; [0.45, 1.01, 1.57].forEach((y, k) => { const c = (i + k) % 3; if (c === 0) bubut(x, y, blk + 0.2, VAS, i % 2 ? 'keramik' : 'kertas', false); else if (c === 1) { kb(x - 0.18, y, blk + 0.2, 0.26, 0.24, 0.22, 0.006, 'kertas', { bayang: false }); kb(x + 0.16, y, blk + 0.2, 0.22, 0.32, 0.2, 0.006, 'tembaga', { bayang: false }); } else buku(x, y, blk + 0.21, 0); }); }
    for (const x of [-L * 0.2, L * 0.2]) { kb(x, 0, 0.35, 1.5, 0.76, 0.75, 0.01, 'marmer'); kb(x, 0.76, 0.35, 1.56, 0.03, 0.81, 0.006, 'kayu'); bubut(x - 0.38, 0.79, 0.35, VAS, 'keramik'); bubut(x + 0.05, 0.79, 0.38, MANGKUK, 'marmer'); kb(x + 0.48, 0.79, 0.35, 0.26, 0.2, 0.24, 0.008, 'kertas'); }
    kb(kanan - 0.62, 0, 0.4, 0.62, 1.02, Math.min(1.9, W - 2), 0.02, 'kayuTua'); kb(kiri + 0.3, 0, 0.2, 0.5, 0.42, Math.min(2.2, W - 1.6), 0.05, 'kain', { gembung: 0.01 });
  }
}

export function buatRuang(renderer, { ringan = false } = {}) {
  const N = ringan ? 768 : 1280, opsi = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false };
  const target = (w, h, s) => new THREE.WebGLRenderTarget(w, h, { ...opsi, minFilter: s, magFilter: s });
  const peta = target(N, N, THREE.LinearFilter), petaAO = target(N / 2, N / 2, THREE.LinearFilter); let petaT = target(LT, 4, THREE.NearestFilter), petaTA = target(LT, 4, THREE.NearestFilter);
  const kosong = () => Array.from({ length: MAKS_KOTAK }, () => V(9e3, 9e3, 9e3));
  const seragam = { uP: { value: [V(), V()] }, uArah: { value: V() }, uN: { value: 1 }, uFluks: { value: 0 }, uMin: { value: kosong() }, uMaks: { value: kosong() }, uKotak: { value: 0 }, uKanal: { value: new THREE.Vector2(1, 0) }, uRuang: { value: V(5, 2.8, 4) }, uJatuh: { value: V() }, uJatuhN: { value: V(0, 1, 0) } };
  const KOTAK = `uniform vec3 uMin[${MAKS_KOTAK}]; uniform vec3 uMaks[${MAKS_KOTAK}]; uniform int uKotak;
    float jarakKotak(vec3 o, vec3 d){ vec3 inv = 1.0 / (d + vec3(1e-6)); float r = 1e6; for (int i = 0; i < ${MAKS_KOTAK}; i++) { if (i >= uKotak) break; vec3 a = (uMin[i] - o) * inv, b = (uMaks[i] - o) * inv; vec3 lo = min(a, b), hi = max(a, b); float n = max(max(lo.x, lo.y), lo.z), f = min(min(hi.x, hi.y), hi.z); if (n < f && f > 0.004) r = min(r, max(n, 0.0)); } return r; }`;
  const TITIK = (uk) => `attribute vec2 petak; attribute vec3 sisi; varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = sisi; gl_PointSize = 1.0; gl_Position = vec4(petak * 2.0 - 1.0, 0.0, 1.0); }`;
  const tambah = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };
  const bakar = new THREE.ShaderMaterial({ ...tambah, uniforms: seragam, vertexShader: TITIK(), fragmentShader: `
      precision highp float; varying vec3 vP; varying vec3 vN; ${KOTAK}
      uniform vec3 uP[2]; uniform vec3 uArah, uJatuh, uJatuhN; uniform float uN, uFluks; uniform vec2 uKanal;
      void main(){
        float e = 0.0; vec3 n = normalize(vN), o = vP + n * 0.02;
        for (int k = 0; k < 4; k++) {
          vec3 s = mix(uP[0], uP[1], (float(k) + 0.5) / 4.0), d = s - o; float r2 = max(dot(d, d), 0.012), r = sqrt(r2); vec3 l = d / r;
          float c = dot(n, l), g = dot(-l, uArah); if (c <= 0.0 || g <= 0.0) continue;
          e += c * pow(g, uN) / r2 * step(r * 0.98, jarakKotak(o, l)); }
        e *= 0.25 * (uN + 1.0) / 6.28318;
        vec3 j = uJatuh - o; float q = dot(j, j) + 0.35; vec3 a = j / sqrt(q); // satu pantulan dari tempat sorotnya jatuh
        e += 0.3 * max(dot(n, a), 0.0) * max(dot(uJatuhN, -a), 0.0) / (3.1416 * q);
        vec3 h = mix(uP[0], uP[1], 0.5) - vP; e += 0.0065 * step(n.y, -0.5) * step(0.5, uKanal.x) / (dot(h, h) + 0.022); // pendar lampu di plafon di sekitarnya
        gl_FragColor = vec4(uKanal * (e * uFluks), 0.0, 1.0); }` });
  const redup = new THREE.ShaderMaterial({ ...tambah, blending: THREE.NoBlending, uniforms: seragam, vertexShader: TITIK(), fragmentShader: `
      precision highp float; varying vec3 vP; varying vec3 vN; uniform vec3 uRuang; ${KOTAK}
      void main(){ // seberapa terbuka titik ini: 28 arah, terhalang perabot atau dinding di dekatnya
        vec3 n = normalize(vN), t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, t), o = vP + n * 0.02; float s = 0.0;
        vec3 lo = vec3(-uRuang.x * 0.5, 0.0, -uRuang.z * 0.5), hi = vec3(uRuang.x * 0.5, uRuang.y, uRuang.z * 0.5); o = clamp(o, lo + 0.003, hi - 0.003);
        for (int i = 0; i < 28; i++) { float u = (float(i) + 0.5) / 28.0, w = float(i) * 2.39996, r = sqrt(u); vec3 d = t * cos(w) * r + b * sin(w) * r + n * sqrt(1.0 - u);
          vec3 k = (mix(lo, hi, step(0.0, d)) - o) / (d + vec3(1e-6)); float m = min(min(k.x, min(k.y, k.z)), jarakKotak(o, d)); s += smoothstep(-0.05, 1.1, m); }
        gl_FragColor = vec4(vec3(s / 28.0), 1.0); }` });
  const lihatSeragam = { uPeta: { value: peta.texture }, uPetaAO: { value: petaAO.texture }, uPetaT: { value: null }, uPetaTA: { value: null }, uSuasana: { value: new THREE.Color() }, uPantul: { value: new THREE.Color() }, uHangat: { value: HANGAT }, uGain: { value: 1 }, uMuncul: { value: 0 }, uSiang: { value: 0 }, uRuang: { value: V(5, 2.8, 4) } };
  const buatLihat = (titik) => new THREE.ShaderMaterial({
    uniforms: lihatSeragam, transparent: true, side: titik ? THREE.DoubleSide : THREE.FrontSide,
    vertexShader: `attribute vec2 petak; attribute vec3 sisi; attribute vec4 bahan; varying vec2 vU; varying vec4 vB; varying vec3 vP; varying vec3 vN; varying vec4 vC;
      ${titik ? 'uniform sampler2D uPetaT, uPetaTA;' : ''}
      void main(){ vU = petak; vB = bahan; vP = position; vN = sisi; vC = ${titik ? 'vec4(texture2D(uPetaT, petak).rg, texture2D(uPetaTA, petak).r, 1.0)' : 'vec4(0.0)'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      precision highp float; varying vec2 vU; varying vec4 vB; varying vec3 vP; varying vec3 vN; varying vec4 vC;
      uniform sampler2D uPeta, uPetaAO; uniform vec3 uSuasana, uPantul, uHangat, uRuang; uniform float uGain, uMuncul, uSiang;
      float ac(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ac(i), ac(i + vec2(1, 0)), f.x), mix(ac(i + vec2(0, 1)), ac(i + 1.0), f.x), f.y); }
      float fb(vec2 p){ return ns(p) * 0.5 + ns(p * 2.1 + 3.7) * 0.27 + ns(p * 4.3 + 9.1) * 0.15 + ns(p * 8.7) * 0.08; }
      float celah(float x, float l){ float w = max(fwidth(x), 1e-5); x = abs(fract(x) - 0.5); return smoothstep(0.5 - l - w, 0.5 - l, x); }
      void main(){
        vec3 n = normalize(vN), an = abs(n), alb = vB.rgb; int b = int(vB.a + 0.5);
        vec2 q = an.y > 0.6 ? vP.xz : an.x > an.z ? vP.zy : vP.xy; float jauh = length(fwidth(vP)), rinci = 1.0 - smoothstep(0.004, 0.016, jauh), kilap = 0.0;
        vec4 c0 = ${titik ? 'vC' : 'vec4(texture2D(uPeta, vU).rg, texture2D(uPetaAO, vU).r, 1.0)'}; float ao = c0.b; vec3 nyala = vec3(0.0);
        if (b == 0) alb *= 0.9 + 0.2 * fb(q * 2.6) + 0.05 * rinci * (ns(q * 90.0) - 0.5);
        else if (b == 1) { float s = q.x / 0.86; alb *= (0.93 + 0.1 * ac(vec2(floor(s), 3.0))) * (0.88 + 0.24 * fb(q * vec2(3.0, 5.0))); alb *= 1.0 - 0.62 * celah(s + 0.5, 0.005); }
        else if (b == 2) { float s = q.x / 0.052, f = fract(s); alb *= 0.72 + 0.56 * fb(vec2(q.x * 60.0, q.y * 1.6) + ac(vec2(floor(s), 1.0)) * 40.0); alb *= mix(1.0, smoothstep(0.0, 0.16, f) * smoothstep(1.0, 0.72, f) * 1.18, 1.0 - smoothstep(0.012, 0.03, jauh)) * mix(0.8, 1.0, step(0.03, jauh)); }
        else if (b == 3) { vec2 s = q / vec2(1.2, 0.6); s.x += 0.5 * mod(floor(s.y), 2.0); alb *= (0.92 + 0.14 * ac(floor(s))) * (0.82 + 0.36 * fb(q * 3.2 + ac(floor(s)) * 9.0)); alb *= 1.0 - 0.4 * max(celah(s.x + 0.5, 0.0022), celah(s.y + 0.5, 0.0045)); kilap = 0.05; }
        else if (b == 4) { alb *= 0.93 + 0.14 * fb(q * 5.0) + 0.24 * rinci * (ns(q * 210.0) - 0.5); }
        else if (b == 5) { float v = fb(q * 2.4 + fb(q * 4.0) * 1.6), u = smoothstep(0.035, 0.0, abs(v - 0.52)); alb *= 0.72 + 0.6 * fb(q * 9.0); alb = mix(alb, alb * 1.9 + 0.02, u * 0.5); kilap = 0.045; }
        else if (b == 6) { alb *= 0.86 + 0.2 * fb(q * 7.0) + 0.3 * rinci * (ns(q * vec2(150.0, 95.0)) - 0.5); }
        else if (b == 8) { vec2 g = an.y > 0.6 ? q : q.yx; alb *= 0.62 + 0.76 * fb(vec2(g.x * 1.7, g.y * 34.0)); kilap = 0.012; }
        else if (b == 9) alb *= 0.7 + 0.6 * ac(floor(vP.xy * 40.0));
        else if (b == 11) { vec2 g = vP.xy * 2.2; alb = mix(vec3(0.42, 0.34, 0.25), vec3(0.05, 0.035, 0.028), smoothstep(0.02, 0.0, sin(g.x * 1.7 + 1.1) * 0.3 + 3.55 - g.y)); alb = mix(alb, vec3(0.3, 0.12, 0.05), smoothstep(0.01, 0.0, length(vP.xy - vec2(-0.05, 1.72)) - 0.13)); alb *= 0.9 + 0.2 * fb(q * 30.0); }
        else if (b == 7) { // jendela: malam gelap dengan pohon yang disorot dari bawah, atau siang yang terang
          float t = fb(vP.zy * vec2(2.6, 1.9) + 4.0) + 0.34 * smoothstep(2.0, 0.2, vP.y) - 0.36, h = ns(vP.zy * vec2(46.0, 62.0)) * ns(vP.zy * 23.0 + 7.0), d = smoothstep(0.26, 0.5, t) * smoothstep(0.3, 0.62, h);
          nyala = mix(vec3(0.0025, 0.003, 0.0036) + vec3(0.21, 0.105, 0.022) * d * 0.3, vec3(0.62, 0.68, 0.72) * (0.65 + 0.35 * vP.y / uRuang.y) - 0.24 * d, uSiang); alb = vec3(0.002); kilap = 0.006; }
        vec3 e = c0.r * uHangat * uGain + c0.g * vec3(0.94, 0.98, 1.06);
        float ar = mix(ao, ao * ao, 0.6); vec3 x = alb * (e + (uPantul + uSuasana) * ar);
        if (kilap > 0.0) { vec3 v = normalize(cameraPosition - vP); x += kilap * (0.35 + 2.2 * pow(1.0 - max(dot(n, v), 0.0), 3.0)) * (uPantul * 1.3 + e * 0.16) * ao; }
        x = x / 74.0 + nyala; x = x / (1.0 + max(x.r, max(x.g, x.b)) * 0.62); x = 1.0 - exp(-x * 1.45);
        gl_FragColor = vec4(mix(vec3(0.003), x, uMuncul), 1.0); // muncul dari gelap, bukan dari tembus pandang
        #include <colorspace_fragment>
        gl_FragColor.rgb += (ac(gl_FragCoord.xy * 0.017) - 0.5) / 200.0;
      }` });
  const layar = [new THREE.Scene(), new THREE.Scene()], layarAO = [new THREE.Scene(), new THREE.Scene()], kameraBakar = new THREE.Camera(), jala = new THREE.Group();
  const dinding = new THREE.Mesh(new THREE.BufferGeometry(), buatLihat(false)), isian = new THREE.Mesh(new THREE.BufferGeometry(), buatLihat(true)); jala.add(dinding, isian); dinding.renderOrder = isian.renderOrder = 0;
  const bD = new THREE.Mesh(new THREE.BufferGeometry(), bakar), bT = new THREE.Points(new THREE.BufferGeometry(), bakar), aD = new THREE.Mesh(bD.geometry, redup), aT = new THREE.Points(bT.geometry, redup);
  layar[0].add(bD); layar[1].add(bT); layarAO[0].add(aD); layarAO[1].add(aT); for (const o of [dinding, isian, bD, bT, aD, aT]) o.frustumCulled = false;
  let luas = 1, lama = new Map(), ukuran = null, fluksTotal = 0, siang = 0;
  const keTarget = (t, adegan, bersih) => { renderer.setRenderTarget(t); if (bersih) renderer.clear(true, false, false); if (adegan) renderer.render(adegan, kameraBakar); };
  /** Menggambar ke peta tanpa mengganggu keadaan gambar utama. */
  function diPeta(f) {
    const s = renderer.getRenderTarget(), o = renderer.autoClear, c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(), g = renderer.getScissorTest();
    renderer.autoClear = false; renderer.setScissorTest(false); renderer.setClearColor(0x000000, 0); f(); renderer.setRenderTarget(s); renderer.setClearColor(c, a); renderer.setScissorTest(g); renderer.autoClear = o;
  }

  const antre = [];
  function kerja(n) { if (!antre.length) return false; diPeta(() => { while (n-- > 0 && antre.length) antre.shift()(); }); return true; }

  function bentuk(jenis, L, W, H) {
    ukuran = { jenis, L, W, H }; seragam.uRuang.value.set(L, H, W); lihatSeragam.uRuang.value.set(L, H, W);
    const sisi = [], l = L / 2, w = W / 2; // {o, a, b, n, bahan}: sudut asal, dua rusuk, arah hadap
    const s = (o, a, b, bahan) => sisi.push({ o, a, b, n: a.clone().cross(b).normalize(), t: BH[bahan] });
    s(V(-l, 0, w), V(L, 0, 0), V(0, 0, -W), 'batu'); s(V(-l, H, -w), V(L, 0, 0), V(0, 0, W), 'plafon');
    s(V(-l, 0, -w), V(L, 0, 0), V(0, H, 0), jenis === 'toko' ? 'plester' : 'panel'); s(V(l, 0, w), V(-L, 0, 0), V(0, H, 0), 'plester');
    s(V(-l, 0, w), V(0, 0, -W), V(0, H, 0), jenis === 'dapur' || jenis === 'toko' ? 'plester' : 'slat'); s(V(l, 0, -w), V(0, 0, W), V(0, H, 0), 'plester');
    if (L > 3 && jenis !== 'toko') s(V(l - 0.004, 0.02, -w + W * 0.28), V(0, 0, W * 0.72 - 0.05), V(0, H - 0.26, 0), 'kaca');
    const p = perajin(); perabot(p, jenis, L, W, H); const kotak = p.kotak.slice().sort((a, b) => (b[1].x - b[0].x) * (b[1].z - b[0].z) - (a[1].x - a[0].x) * (a[1].z - a[0].z)).slice(0, MAKS_KOTAK);
    seragam.uKotak.value = kotak.length; kotak.forEach(([a, b], i) => { seragam.uMin.value[i].copy(a); seragam.uMaks.value[i].copy(b); });
    luas = 2 * (L * W + L * H + W * H);
    const urut = sisi.map((x, i) => i).sort((a, b) => sisi[b].b.length() - sisi[a].b.length());
    for (let rapat = 300; ; rapat *= 0.94) {
      let x = 0, y = 0, baris = 0, muat = true;
      for (const i of urut) {
        const q = sisi[i]; q.w = Math.max(4, Math.ceil(q.a.length() * rapat) + 2); q.h = Math.max(4, Math.ceil(q.b.length() * rapat) + 2);
        if (q.w > N) { muat = false; break; } if (x + q.w > N) { x = 0; y += baris; baris = 0; }
        q.x = x; q.y = y; x += q.w; baris = Math.max(baris, q.h); if (y + q.h > N) { muat = false; break; }
      }
      if (muat) break;
    }
    const isi = (lebih) => { // lebih: satu piksel melewati tepi, supaya pinggir petak tidak bocor
      const pos = [], pet = [], nor = [], bah = [], idx = [];
      sisi.forEach((q) => {
        const n0 = pos.length / 3, ex = lebih ? 1 / (q.w - 2) : 0, ey = lebih ? 1 / (q.h - 2) : 0, pad = lebih ? 0 : 1;
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const uu = u ? 1 + ex : -ex, vv = v ? 1 + ey : -ey;
          pos.push(q.o.x + q.a.x * uu + q.b.x * vv, q.o.y + q.a.y * uu + q.b.y * vv, q.o.z + q.a.z * uu + q.b.z * vv);
          pet.push((q.x + (u ? q.w - pad : pad)) / N, (q.y + (v ? q.h - pad : pad)) / N); nor.push(q.n.x, q.n.y, q.n.z); bah.push(q.t[1], q.t[2], q.t[3], q.t[0]);
        }
        idx.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
      });
      return susunGeo(pos, pet, nor, bah, idx);
    };
    const susunGeo = (pos, pet, nor, bah, idx) => { const g = new THREE.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); a('position', pos, 3); a('petak', pet, 2); a('sisi', nor, 3); a('bahan', bah, 4); if (idx) g.setIndex(idx); return g; };
    const nT = p.pos.length / 3, tt = Math.ceil(nT / LT), pet = []; for (let i = 0; i < nT; i++) pet.push(((i % LT) + 0.5) / LT, (Math.floor(i / LT) + 0.5) / tt);
    for (const o of [dinding, isian, bD, bT]) o.geometry.dispose();
    dinding.geometry = isi(false); bD.geometry = aD.geometry = isi(true); isian.geometry = susunGeo(p.pos, pet, p.nor, p.bah, p.idx); bT.geometry = aT.geometry = susunGeo(p.pos, pet, p.nor, p.bah);
    petaT.dispose(); petaTA.dispose(); petaT = target(LT, tt, THREE.NearestFilter); petaTA = target(LT, tt, THREE.NearestFilter); lihatSeragam.uPetaT.value = petaT.texture; lihatSeragam.uPetaTA.value = petaTA.texture;
    antre.length = 0; antre.push(() => keTarget(petaAO, layarAO[0], true), () => keTarget(petaTA, layarAO[1], true)); lama = null;
  }

  /** Tempat sorot jatuh di bidang ruang, untuk pantulannya. */
  function jatuh(o, d) {
    const h = [ukuran.L / 2, ukuran.H, ukuran.W / 2], lo = [-h[0], 0, -h[2]]; let t = 1e9, k = 1;
    for (let i = 0; i < 3; i++) if (Math.abs(d[i]) > 1e-4) { const q = ((d[i] > 0 ? h[i] : lo[i]) - o[i]) / d[i]; if (q > 0 && q < t) { t = q; k = i; } }
    const n = [0, 0, 0]; n[k] = d[k] > 0 ? -1 : 1; seragam.uJatuh.value.set(...o.map((v, i) => v + d[i] * t + n[i] * 0.05)); seragam.uJatuhN.value.set(...n);
  }
  const satu = (l, tanda) => {
    seragam.uP.value[0].set(...l.a); seragam.uP.value[1].set(...l.b); seragam.uArah.value.set(...l.arah).normalize(); jatuh(l.a.map((v, i) => (v + l.b[i]) / 2), seragam.uArah.value.toArray());
    seragam.uKanal.value.set(l.siang ? 0 : 1, l.siang ? 1 : 0); seragam.uN.value = l.n; seragam.uFluks.value = l.fluks * tanda; keTarget(peta, layar[0]); keTarget(petaT, layar[1]);
  };
  /** lampu: [{id, a, b, arah, jenis, w}] dalam meter. Hanya yang berubah dihitung ulang. */
  function cahaya(lampu, seret = false) { // bedanya saja yang ditambah atau dikurangi
    const baru = new Map(lampu.map((l) => { const x = { a: l.a, b: l.b, arah: l.arah, n: PANGKAT[l.jenis], fluks: l.w * LUMEN }; return [l.id, { ...x, k: JSON.stringify(x) }]; }));
    if (siang) { // siang: jendela lebar di dinding kanan
      const { L, W, H } = ukuran; const x = { a: [L / 2 - 0.05, H * 0.55, -W * 0.12], b: [L / 2 - 0.05, H * 0.55, W * 0.42], arah: [-1, 0, 0], n: 1, fluks: 620 * L * W / 8, siang: 1 }; baru.set('siang', { ...x, k: JSON.stringify(x) });
    }
    {
      let ubah = 0; if (lama) { for (const [i, x] of baru) if (lama.get(i)?.k !== x.k) ubah++; for (const i of lama.keys()) if (!baru.has(i)) ubah++; }
      if (!lama || ubah > baru.size) { if (lama) antre.length = 0; antre.push(() => { keTarget(peta, null, true); keTarget(petaT, null, true); }); for (const x of baru.values()) antre.push(() => satu(x, 1)); }
      else { for (const [i, x] of lama) if (baru.get(i)?.k !== x.k) antre.push(() => satu(x, -1)); for (const [i, x] of baru) if (lama.get(i)?.k !== x.k) antre.push(() => satu(x, 1)); }
    }
    if (seret) kerja(1e9); // yang sedang digeser harus langsung mengikuti jari
    lama = baru; fluksTotal = lampu.reduce((t, l) => t + l.w * LUMEN, 0);
  }
  return {
    /** program hitungan cahaya disusun lebih dulu, tanpa menahan halaman */
    susun() { const s = renderer.getRenderTarget(); renderer.setRenderTarget(peta); const p = [...layar, ...layarAO].map((a) => renderer.compileAsync(a, kameraBakar)); renderer.setRenderTarget(s); return p; },
    jala, bentuk, cahaya, kerja, get antre() { return antre.length; },
    seragam: lihatSeragam,
    siang(v) { if (siang !== v) { siang = v; lihatSeragam.uSiang.value = v; lama = null; } },
    /** terang dasar: pantulan kasar dari semua lampu, ditambah sedikit cahaya malam supaya bentuk ruang tetap terbaca */
    suasana() {
      lihatSeragam.uPantul.value.copy(HANGAT).multiplyScalar(fluksTotal * 0.06 / luas * lihatSeragam.uGain.value);
      lihatSeragam.uSuasana.value.setRGB(1.5, 1.35, 1.2); if (siang) lihatSeragam.uSuasana.value.add(new THREE.Color(46, 49, 52));
    },
  };
}
