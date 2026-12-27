import { THREE, mulai, lerp, clamp, smooth, antara, rp, cari, taruhTag, reduceMotion, layar } from '../gulir.js';

const DALAM = 5.5;          // dinding belakang z = 0, muka rumah z = 5.5
const PANJANG = 43;
const LA = 3.2;             // lantai atas
const RUANG = {
  foyer: [0, 5, 0, 4.2], living: [5, 12, 0, 3], dining: [12, 18, 0, 3], pantry: [18, 21.5, 0, 3], kitchen: [21.5, 27, 0, 3],
  library: [27, 32, 0, 3], studio: [32, 38, 0, 3], staircase: [38, 43, 0, 6.2],
  mezzanine: [32, 38, LA, 6.2], master: [26, 32, LA, 6.2], guest: [20, 26, LA, 6.2],
};
const URUT = Object.keys(RUANG);
const ADEGAN = ['opening', 'arrival', 'living-reveal', 'dining-reveal', 'pantry-reveal', 'kitchen-reveal', 'library-reveal',
  'studio-reveal', 'atrium-reveal', 'gallery-reveal', 'master-reveal', 'guest-reveal', 'closing'];
const TERANG = [1, 0.9, 0.8, 0.7, 0.62, 0.54, 0.46, 0.4, 0.34, 0.28, 0.23, 0.19, 0.15]; // sore menuju malam

const LETAK = {
  foyer: [
    { id: 'cloud-k60', x: 0.45, y: 1.7, gerak: 'geser', dx: -0.7 }, { id: 'cloud-k60', x: 2.35, y: 1.7, gerak: 'geser', dx: 0.7 },
    { id: 'void-sky-s7', x: 1.4, z: 0.5, bawah: 1.75 }, { id: 'void-sky-vx1', x: 3.8, z: 0.6, bawah: 2.0 },
    { id: 'cloud-ae2', x: 2.95, y: 1.75 }, { id: 'void-cloud-sg1', x: 4.5, y: 1.7 },
    { id: 'cloud-q1', x: 5, z: 1.3, y: 1.9, hadap: 'kiri' }, { id: 'cloud-q1', x: 5, z: 2.6, y: 1.9, hadap: 'kiri' },
  ],
  living: [
    { id: 'sky-v1', x: 8, z: 2.1, bawah: 1.9 }, { id: 'terra-standing', x: 9.75, z: 0.7 }, { id: 'cloud-b83', x: 5.9, y: 1.45 },
    { id: 'sky-v3', x: 6.0, z: 2.7, bawah: 1.45 }, { id: 'oz-floor-putih', x: 11.55, z: 0.9 },
  ],
  dining: [{ id: 'void-sky-b10', x: 14.3, z: 2.0, bawah: 1.6 }, { id: 'void-sky-s9', x: 16.8, z: 2.7, bawah: 1.65 }],
  pantry: [{ id: 'void-sky-b9', x: 19.7, z: 2.2, bawah: 1.85 }, { id: 'sky-r150', x: 19.75, z: 0.45, bawah: 1.75 }],
  kitchen: [
    { id: 'sky-z1', x: 24.0, z: 2.4, bawah: 1.85 }, { id: 'cloud-k100', x: 26.5, y: 1.55, gerak: 'luncur' },
    { id: 'cloud-sq2', x: 23.85, y: 1.85, gerak: 'geser', dx: -0.5 }, { id: 'cloud-sq2', x: 24.15, y: 1.85, gerak: 'geser', dx: 0.5 },
    { id: 'sky-r100', x: 26.1, z: 3.5, bawah: 1.6 },
  ],
  library: [
    { id: 'sky-v2', x: 29.2, z: 2.4, bawah: 1.55 }, { id: 'cloud-m1', x: 30.55, y: 1.6, z: 0.04 }, { id: 'void-cloud-bg7', x: 27.6, y: 1.6 },
    { id: 'void-cloud-az8', x: 31.4, y: 1.55 }, { id: 'terra-x3', x: 27.7, z: 2.9 }, { id: 'oz-floor-hitam', x: 30.55, z: 1.25 },
  ],
  studio: [
    { id: 'sky-b83', x: 34.0, z: 1.1, bawah: 1.8 }, { id: 'void-cloud-g8', x: 34.0, y: 1.75 }, { id: 'void-cloud-g2', x: 36.2, y: 1.6 },
    { id: 'void-sky-b29', x: 35.9, z: 3.0, bawah: 1.7 }, { id: 'terra-x4', x: 32.6, z: 0.6 },
    { id: 'void-cloud-g1', x: 38, z: 3.35, y: 1.6, hadap: 'kiri' }, { id: 'void-cloud-g1', x: 38, z: 5.35, y: 1.6, hadap: 'kiri' },
  ],
  staircase: [
    { id: 'cloud-r7-170', x: 41.7, y: 2.1, gerak: 'luncur' }, { id: 'cloud-r7-170', x: 42.5, y: 2.1, gerak: 'luncur' },
    { id: 'void-sky-s8', x: 40.6, z: 3.0, bawah: 3.6 }, { id: 'void-cloud-gk100', x: 40.35, y: 2.95 },
    { id: 'cloud-r7-100', x: 39.75, y: 4.5, gerak: 'luncur' }, { id: 'cloud-r7-100', x: 38.95, y: 4.5, gerak: 'luncur' },
    { id: 'void-sky-w21', x: 39.0, z: 1.9, bawah: 4.7 }, { id: 'cloud-rx7', x: 42.2, y: 4.7 },
  ],
  mezzanine: [{ id: 'void-sky-b8-3', x: 33.8, z: 1.2, bawah: 1.85, kluster: 3 }, { id: 'void-sky-b8-4', x: 36.4, z: 1.8, bawah: 1.75, kluster: 4 }],
  master: [
    { id: 'void-sky-vg1', x: 27.6, z: 0.45, bawah: 0.95 }, { id: 'void-cloud-cl03', x: 30.45, y: 1.3 },
    { id: 'cloud-ae8-tanpa-bohlam', x: 31.4, y: 1.45, mati: true }, { id: 'void-terra-s88-hitam', x: 26.55, z: 3.3 },
  ],
  guest: [
    { id: 'void-sky-v4', x: 21.6, z: 0.45, bawah: 0.95 }, { id: 'void-sky-v4', x: 24.4, z: 0.45, bawah: 0.95 },
    { id: 'cloud-ae8-dengan-bohlam', x: 25.45, y: 1.45 }, { id: 'void-terra-s88-putih', x: 20.55, z: 3.5 },
  ],
};

const D2R = Math.PI / 180;
const KI = 0.17, KA = -0.17;
function kam(x, y, { jarak = 4.3, putar = 0, angguk = 7, ox = KI } = {}) {
  const tegak = layar.tegak;
  const j = tegak ? jarak + 4.6 : jarak;
  const cz = tegak ? 9.6 : 6.4;
  const tz = cz - j * Math.cos(putar * D2R) * Math.cos(angguk * D2R);
  return { tx: x, ty: y, tz, jarak: j, putar, angguk, ox, fov: tegak ? 40 : 36, pj: 1 };
}
const JALAN = { // x awal, x akhir, tinggi bidik, putar awal, putar akhir
  foyer: [1.6, 3.4, 1.75, 10, -14], living: [6.6, 10.6, 1.35, 10, -8], dining: [13.4, 17.2, 1.35, 10, -8],
  pantry: [19.1, 20.4, 1.4, 8, -6], kitchen: [22.6, 26.0, 1.4, 10, -8], library: [27.9, 31.1, 1.35, 10, -8],
  studio: [33.0, 36.6, 1.35, 8, -26], mezzanine: [36.8, 33.6, LA + 1.35, 10, -6], master: [31.0, 27.2, LA + 1.35, 8, -8],
  guest: [25.0, 21.2, LA + 1.35, 8, -8],
};

const BASE = { tx: 2.5, ty: 2, tz: DALAM, jarak: 18, putar: -18, angguk: 6, fov: 34, ox: KI, oy: 0.16, pj: 1, terang: 1, pintu: 0, fasad: 1 };
URUT.forEach((_, j) => { BASE['r' + j] = 0; BASE['n' + j] = 0; });

const SCENES = {};
ADEGAN.forEach((nama, i) => {
  const ox = i % 2 === 0 ? KI : KA;
  const k = i - 1; // ruang ke-k
  const ruangState = (sampai) => { const s = {}; URUT.forEach((_, j) => { s['r' + j] = j < sampai ? 1 : 0; s['n' + j] = j < sampai ? 1 : 0; }); return s; };
  if (nama === 'opening') {
    SCENES[nama] = (p) => ({ ...ruangState(0), tx: 2.5, ty: 1.9, tz: DALAM, jarak: lerp(layar.tegak ? 26 : 18, layar.tegak ? 12 : 7.5, smooth(p)), putar: lerp(-20, 0, smooth(p)),
      angguk: lerp(9, 3, p), ox, fov: layar.tegak ? 40 : 34, pintu: antara(p, 0.45, 0.9), fasad: 1, terang: 1 });
  } else if (nama === 'closing') {
    SCENES[nama] = (p) => ({ ...ruangState(URUT.length), tx: 24, ty: 3.2, tz: DALAM / 2, jarak: layar.tegak ? lerp(118, 106, p) : lerp(80, 70, p), putar: lerp(-16, -6, smooth(p)), angguk: lerp(7, 3, smooth(p)), ox,
      fov: layar.tegak ? 40 : 34, pintu: 0.35, fasad: 1 - antara(p, 0.3, 0.7), terang: TERANG[i] });
  } else {
    const id = URUT[k];
    SCENES[nama] = (p) => {
      let c;
      if (id === 'staircase') {
        const naik = antara(p, 0.3, 0.95);
        c = kam(lerp(41.2, 39.6, naik), lerp(2.2, LA + 1.4, naik), { jarak: lerp(5.4, 4.6, naik), putar: lerp(4, 16, naik), angguk: lerp(-3, 6, naik), ox });
      } else {
        const [xa, xb, y, pa, pb] = JALAN[id];
        c = kam(lerp(xa, xb, p), y, { putar: lerp(pa, pb, p), ox });
      }
      return { ...ruangState(k), ...c, ['r' + k]: antara(p, 0.02, 0.62), ['n' + k]: antara(p, 0.32, 0.86), pintu: 1, fasad: 0, terang: TERANG[i] };
    };
  }
});

const kembali = (x) => { if (x <= 0) return 0; const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const geser = (x, n, i, jeda = 0.25) => clamp(x * (1 + jeda * (n - 1)) - jeda * i);

mulai({
  BASE, SCENES,
  siapkan(ctx) {
    const { scene, bahan } = ctx;
    const fasad = new THREE.MeshBasicMaterial();
    const kaca = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const dindingDua = bahan.dinding.clone(); dindingDua.side = THREE.DoubleSide;
    const bidang = (w, h, m, x, y, z, rx = 0, ry = 0) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(x, y, z); b.rotation.set(rx, ry, 0); scene.add(b); return b; };
    const belakang = (x0, x1, y0, y1) => bidang(x1 - x0, y1 - y0, bahan.dinding, (x0 + x1) / 2, (y0 + y1) / 2, 0);
    const lantai = (x0, x1, y, m = bahan.lantai) => bidang(x1 - x0, DALAM, m, (x0 + x1) / 2, y, DALAM / 2, -Math.PI / 2);
    const plafon = (x0, x1, y) => bidang(x1 - x0, DALAM, bahan.dinding, (x0 + x1) / 2, y, DALAM / 2, Math.PI / 2);
    const sekat = (x, y0, h, pintu) => {
      const bagian = pintu ? [[0, pintu[0], 0, h], [pintu[0], pintu[1], pintu[2], h], [pintu[1], DALAM, 0, h]] : [[0, DALAM, 0, h]];
      bagian.forEach(([z0, z1, a, b]) => { if (z1 - z0 > 0.01 && b - a > 0.01) bidang(z1 - z0, b - a, dindingDua, x, y0 + (a + b) / 2, (z0 + z1) / 2, 0, Math.PI / 2); });
    };

    const tanah = new THREE.MeshBasicMaterial();
    bidang(160, 80, tanah, PANJANG / 2, -0.002, 20, -Math.PI / 2);           // tanah di luar, segelap latar
    lantai(0, PANJANG, 0);                                                    // lantai bawah
    belakang(0, 5, 0, 4.2); belakang(5, 20, 0, 3); belakang(20, 38, 0, 6.2); belakang(38, 43, 0, 6.2);
    lantai(20, 38, LA);
    plafon(0, 5, 4.2); plafon(5, 38, 3); plafon(20, 38, 6.2); plafon(38, 43, 6.2);
    bidang(DALAM, 4.2, bahan.dinding, 0, 2.1, DALAM / 2, 0, Math.PI / 2);      // dinding ujung kiri (dalam)
    bidang(DALAM, 6.2, bahan.dinding, PANJANG, 3.1, DALAM / 2, 0, -Math.PI / 2); // dinding ujung kanan (dalam)
    bidang(DALAM, 3, bahan.dinding, 20, LA + 1.5, DALAM / 2, 0, Math.PI / 2);  // ujung lantai atas (dalam suite tamu)
    sekat(5, 0, 4.2, [3.3, 5.5, 2.4]);
    sekat(12, 0, 1.1);                                                      // dinding pemisah rendah
    sekat(18, 0, 3, [3.3, 5.5, 2.4]);
    sekat(27, 0, 3, [3.3, 5.5, 2.4]);
    sekat(32, 0, 3, [2.0, 5.5, 2.5]);                                       // bukaan lebar perpustakaan ke studio
    sekat(38, 0, LA, [3.6, 5.2, 2.4]);
    sekat(32, LA, 3, [3.3, 5.5, 2.4]);
    sekat(26, LA, 3, [3.3, 5.5, 2.4]);
    const pagar = new THREE.Mesh(new THREE.PlaneGeometry(DALAM - 1.2, 1), kaca); pagar.position.set(38, LA + 0.5, 1.2 + (DALAM - 1.2) / 2); pagar.rotation.y = Math.PI / 2; scene.add(pagar);
    for (let i = 0; i < 16; i++) ctx.kotak(0.275, (i + 1) * 0.2, 1.2, 42.6 - (i + 0.5) * 0.275, 0, 0.6); // tangga naik ke arah lantai atas

    const luar = [];
    const muka = (w, h, x, y, z = DALAM, ry = 0, m = fasad) => { const b = bidang(w, h, m, x, y, z, 0, ry); luar.push(b); return b; };
    muka(1.8, 4.4, 0.9, 2.2); muka(1.8, 4.4, 4.1, 2.2); muka(1.4, 1.8, 2.5, 3.5);   // foyer, dengan lubang pintu
    muka(15, 3.2, 12.5, 1.6); muka(23, 6.4, 31.5, 3.2);
    muka(DALAM, 4.4, 0, 2.2, DALAM / 2, -Math.PI / 2); muka(DALAM, 6.4, PANJANG, 3.2, DALAM / 2, Math.PI / 2);
    muka(DALAM, 1.2, 5, 3.8, DALAM / 2, Math.PI / 2); muka(DALAM, 3.2, 20, 4.8, DALAM / 2, -Math.PI / 2);
    [[0, 5, 4.4], [5, 20, 3.2], [20, 43, 6.4]].forEach(([a, b, y]) => bidang(b - a, DALAM, fasad, (a + b) / 2, y, DALAM / 2, -Math.PI / 2));
    const engsel = new THREE.Group(); engsel.position.set(1.8, 0, DALAM); scene.add(engsel);
    const daun = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.06), bahan.perabot); daun.position.set(0.7, 1.3, -0.03); engsel.add(daun);
    const HANGAT = new THREE.Color('#ffcf8f');
    const jendela = [];
    const jend = (ruang, x0, x1, y0, y1) => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }); const b = muka(x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, DALAM + 0.01, 0, m); jendela.push({ m, k: URUT.indexOf(ruang) }); return b; };
    jend('foyer', 0.35, 1.35, 0.6, 3.7); jend('foyer', 3.65, 4.65, 0.6, 3.7);
    jend('living', 6.4, 11.3, 0.5, 2.6); jend('dining', 12.9, 17.4, 0.5, 2.6); jend('pantry', 18.6, 21.0, 1.2, 2.6);
    jend('kitchen', 22.3, 26.4, 0.9, 2.6); jend('library', 27.8, 31.4, 0.5, 2.6); jend('studio', 32.8, 37.4, 0.5, 2.6);
    jend('staircase', 38.8, 42.4, 0.5, 5.9); jend('mezzanine', 32.8, 37.4, 3.8, 5.9); jend('master', 26.8, 31.4, 3.8, 5.9); jend('guest', 20.6, 25.4, 3.8, 5.9);

    const k = (w, h, d, x, y, z) => ctx.kotak(w, h, d, x, y, z);
    const kursi = (x, y, z, hadap = 1) => { k(0.44, 0.46, 0.44, x, y, z); k(0.44, 0.48, 0.06, x, y + 0.46, z - hadap * 0.19); };
    const lounge = (x, y, z) => { k(0.8, 0.42, 0.8, x, y, z); k(0.8, 0.5, 0.16, x, y + 0.42, z - 0.32); };
    const meja = (w, d, x, y, z, t = 0.74) => { k(w, 0.05, d, x, y + t - 0.05, z); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k(0.05, t - 0.05, 0.05, x + a * (w / 2 - 0.08), y, z + b * (d / 2 - 0.08))); };
    const bundar = (r, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 40), bahan.perabot); m.position.set(x, y + 0.72, z); scene.add(m); const kaki = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.7, 20), bahan.perabot); kaki.position.set(x, y + 0.35, z); scene.add(kaki); };
    const ranjang = (w, x, y) => { k(w, 0.5, 2.1, x, y, 1.2); k(w + 0.3, 1.2, 0.12, x, y, 0.06); k(w - 0.2, 0.12, 0.45, x, y + 0.5, 0.5); };
    k(1.4, 0.85, 0.4, 1.4, 0, 0.22); k(0.45, 1.0, 0.45, 3.8, 0, 0.6); k(0.22, 0.38, 0.22, 3.8, 1.0, 0.6);
    k(2.6, 0.42, 0.95, 8, 0, 0.72); k(2.6, 0.82, 0.22, 8, 0, 0.25); k(0.2, 0.62, 0.95, 6.8, 0, 0.72); k(0.2, 0.62, 0.95, 9.2, 0, 0.72);
    k(1.2, 0.38, 0.7, 8, 0, 2.1); k(1.0, 0.8, 0.38, 5.9, 0, 0.2); meja(0.6, 0.6, 6.0, 0, 2.7, 0.55); kursi(6.0, 0, 3.4, -1); lounge(10.9, 0, 1.3);
    meja(2.2, 0.95, 14.3, 0, 2.0); [13.6, 14.3, 15.0].forEach((x) => { kursi(x, 0, 1.25, -1); kursi(x, 0, 2.75, 1); });
    bundar(0.55, 16.8, 0, 2.7); [[16.0, 2.7], [17.6, 2.7]].forEach(([x, z]) => k(0.44, 0.46, 0.44, x, 0, z));
    k(2.8, 0.9, 0.6, 19.75, 0, 0.3); k(2.8, 0.04, 0.3, 19.75, 1.55, 0.15); k(2.8, 0.04, 0.3, 19.75, 1.95, 0.15);
    k(2.0, 1.05, 0.7, 19.7, 0, 2.2); [19.1, 19.7, 20.3].forEach((x) => k(0.36, 0.75, 0.36, x, 0, 2.9));
    k(4.2, 0.9, 0.62, 24.1, 0, 0.31); k(1.6, 0.75, 0.35, 22.9, 1.5, 0.18); k(1.6, 0.75, 0.35, 25.1, 1.5, 0.18);
    k(2.2, 0.92, 0.95, 24.0, 0, 2.4); meja(0.9, 0.9, 26.1, 0, 3.5); kursi(25.45, 0, 3.5, 1);
    k(2.0, 2.6, 0.35, 29.2, 0, 0.18); k(0.9, 2.8, 0.04, 30.55, 0, 0.02); lounge(28.3, 0, 2.5); lounge(30.1, 0, 2.5);
    k(0.5, 0.5, 0.5, 29.2, 0, 2.4); k(1.2, 0.42, 0.8, 31.3, 0, 0.6); k(1.2, 0.8, 0.18, 31.3, 0, 0.2);
    meja(2.2, 0.8, 34.0, 0, 1.1); kursi(34.0, 0, 1.95, 1); k(1.0, 2.0, 0.5, 37.3, 0, 0.27); meja(1.0, 1.0, 35.9, 0, 3.0);
    kursi(35.2, 0, 3.0, 1); kursi(36.6, 0, 3.0, 1);
    k(0.5, 1.0, 0.5, 33.8, LA, 1.2); k(0.3, 0.5, 0.3, 33.8, LA + 1.0, 1.2); k(0.7, 0.9, 0.7, 36.4, LA, 1.8); k(0.42, 0.42, 0.42, 36.4, LA + 0.9, 1.8);
    ranjang(1.8, 29, LA); k(0.5, 0.55, 0.42, 27.6, LA, 0.25); k(0.5, 0.55, 0.42, 30.4, LA, 0.25); k(0.9, 0.75, 0.45, 31.4, LA, 0.25); lounge(27.0, LA, 3.0);
    ranjang(1.6, 23, LA); k(0.5, 0.55, 0.42, 21.6, LA, 0.25); k(0.5, 0.55, 0.42, 24.4, LA, 0.25); k(0.8, 0.75, 0.42, 25.4, LA, 0.24); lounge(21.0, LA, 3.0);

    const tags = document.querySelector('[data-tags]');
    const v = new THREE.Vector3();
    const kelompok = []; // per ruang: daftar lampu masuk + label per produk
    URUT.forEach((rid, ki) => {
      const [, , y0, yp] = RUANG[rid];
      const masuk = [];
      const label = new Map();
      LETAK[rid].forEach((t) => {
        const b = cari(t.id);
        const satu = [];
        const pasang = (bb, dx = 0, dz = 0, db = 0) => {
          const L = ctx.buatLampu(bb, { plafon: yp - y0 });
          if (bb.jenis === 'gantung') {
            L.grup.position.set(t.x + dx, yp, t.z + dz);
            const batas = bb.kabel ? bb.kabel / 100 : 9;
            L.kabelPenuh = clamp(yp - (y0 + t.bawah + db) - L.h, 0.05, batas);
            L.setKabel(L.kabelPenuh);
          } else if (bb.jenis === 'dinding') {
            L.grup.position.set(t.x, y0 + t.y, t.z ?? 0);
            if (t.hadap === 'kiri') L.grup.rotation.y = -Math.PI / 2;
          } else {
            L.grup.position.set(t.x, y0, t.z);
          }
          L.asal = L.grup.position.clone();
          satu.push(L);
          return L;
        };
        if (t.kluster === 3) [[-0.3, -0.12, 0], [0.3, -0.12, 0.18], [0, 0.32, -0.12]].forEach(([a, c, d]) => pasang({ ...b, w: 16, h: 24, d: 16 }, a, c, d));
        else if (t.kluster === 4) [[-0.48, 0, 0], [-0.16, 0, 0.2], [0.16, 0, 0], [0.48, 0, 0.2]].forEach(([a, c, d]) => pasang({ ...b, w: 16, h: 24, d: 16 }, a, c, d));
        else pasang(b);
        masuk.push({ t, b, lampu: satu, ayun: satu.map(() => null) });
        const kunci = t.id;
        if (!label.has(kunci)) {
          const e = document.createElement('div');
          e.className = 'tag';
          tags.append(e);
          label.set(kunci, { e, b, n: 0, L: satu[0], t });
        }
        label.get(kunci).n += 1;
      });
      label.forEach((o) => {
        const nama = o.b.nama + (o.b.varian ? ' ' + o.b.varian : '');
        o.e.innerHTML = '<b>' + nama + '</b><span>' + (o.n > 1 ? o.n + ' × ' : '') + rp(o.b.harga) + '</span>';
      });
      kelompok.push({ rid, ki, y0, masuk, label: [...label.values()] });
    });

    const titikLabel = (o) => {
      const L = o.L, t = o.t, b = o.b;
      if (b.jenis === 'gantung') return [v.set(t.x, L.asal.y - L.kabelPenuh - L.h - 0.12, t.z), false];
      if (b.jenis === 'dinding') {
        const keluar = t.hadap === 'kiri' ? [-L.d, 0] : [0, L.d];
        return [v.set(L.asal.x + keluar[0], L.asal.y + L.h / 2 + 0.1, L.asal.z + keluar[1]), true];
      }
      return [v.set(t.x, L.asal.y + L.h + 0.12, t.z), true];
    };

    const malamWarna = new THREE.Color();
    return {
      terapkan(s, t) {
        const op = clamp(s.fasad * 1.4);
        fasad.opacity = op;
        if (fasad.transparent !== op < 0.999) { fasad.transparent = op < 0.999; fasad.needsUpdate = true; }
        luar.forEach((b) => { b.visible = op > 0.01; });
        fasad.color.copy(bahan.dinding.color).lerp(bahan.badan.color, 0.2);
        tanah.color.copy(bahan.dinding.color).lerp(bahan.lantai.color, 0.25);
        daun.visible = op > 0.01;
        engsel.rotation.y = s.pintu * 1.55;
        const malam = clamp(1 - s.terang);
        jendela.forEach((j) => {
          const n = s['n' + j.k] * (0.35 + 0.65 * malam);
          j.m.color.copy(bahan.lantai.color).lerp(HANGAT, n * 0.7);
          j.m.opacity = op * (0.5 - 0.3 * n); // kaca: makin malam makin bening, ruang yang menyala terlihat dari luar
        });

        kelompok.forEach((g) => {
          const r = s['r' + g.ki], n = s['n' + g.ki], N = g.masuk.length;
          g.masuk.forEach((m, i) => {
            const a = geser(r, N, i);
            const nyala = m.t.mati ? 0 : geser(n, N, i, 0.3);
            m.lampu.forEach((L, li) => {
              const tampil = a > 0.001;
              L.grup.visible = tampil;
              if (!tampil) { m.ayun[li] = null; return; }
              const jenis = m.b.jenis, gerak = m.t.gerak;
              if (jenis === 'gantung') {
                const aa = clamp(a * 1.15 - li * 0.08);
                L.grup.position.y = L.asal.y + (1 - smooth(clamp(aa * 2.2))) * 0.7;          // keluar dari plafon
                L.setKabel(Math.max(0.02, L.kabelPenuh * kembali(aa)));                       // kabel terulur, sedikit memantul
                if (aa > 0.97 && m.ayun[li] === null) m.ayun[li] = t;
                if (aa < 0.5) m.ayun[li] = null;
                const amp = reduceMotion || m.ayun[li] === null ? 0 : 0.05 * Math.exp(-(t - m.ayun[li]) * 0.7) + 0.005;
                L.grup.rotation.z = Math.sin(t * 2.1 + i * 1.3 + li) * amp;
              } else if (jenis === 'lantai') {
                L.grup.position.y = L.asal.y - (1 - smooth(a)) * (L.h + 0.05);                 // naik dari lantai
              } else if (gerak === 'geser') {
                L.grup.position.x = L.asal.x + (m.t.dx || 0.6) * (1 - smooth(a));               // keluar dari celah, bergeser ke tempatnya
              } else if (gerak === 'luncur') {
                L.grup.position.y = L.asal.y + (1 - smooth(a)) * 1.4;                          // meluncur turun di dinding
                L.setIsi(clamp((a - 0.55) / 0.45));
              } else {
                const jauh = (1 - smooth(a)) * 0.9;                                            // datang ke dinding
                if (m.t.hadap === 'kiri') L.grup.position.x = L.asal.x - jauh; else L.grup.position.z = L.asal.z + jauh;
                L.grup.scale.setScalar(Math.max(0.001, kembali(a)));
              }
              if (jenis === 'dinding' && gerak !== 'luncur') L.setIsi(1);
              L.nyala(nyala);
            });
          });
          const aktif = s.bagian === g.ki + 1 && n > 0.75;
          g.label.forEach((o, i) => {
            let on = false;
            if (aktif) {
              const [titik, atas] = titikLabel(o);
              const [x, y, depan] = ctx.proyek(titik);
              on = taruhTag(o.e, x, y, atas) && depan;
            }
            o.e.classList.toggle('is-on', on);
            o.e.style.transitionDelay = on ? i * 0.07 + 's' : '0s';
          });
        });
      },
    };
  },
});
