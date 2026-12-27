import { THREE, mulai, lerp, clamp, smooth, antara, rp, cari, reduceMotion, layar, taruhTag, TEKSTUR, lukisan, muatModel, salin, HANGAT } from './panggung.js';

const M = '../aset/model/';
const DALAM = 5.5;          // dinding belakang z = 0, muka rumah z = 5.5
const PANJANG = 43;
const TB = 0.2;             // tebal pelat dan dinding
const H1 = 3.6;             // plafon lantai bawah
const LA = H1 + TB;         // lantai atas
const H2 = LA + 3.4;        // plafon lantai atas dan atrium
const HF = 4.8;             // plafon foyer
const RUANG = {
  foyer: [0, 5, 0, HF], living: [5, 12, 0, H1], dining: [12, 18, 0, H1], pantry: [18, 21.5, 0, H1], kitchen: [21.5, 27, 0, H1],
  library: [27, 32, 0, H1], studio: [32, 38, 0, H1], staircase: [38, 43, 0, H2],
  mezzanine: [32, 38, LA, H2], master: [26, 32, LA, H2], guest: [20, 26, LA, H2],
};
const URUT = Object.keys(RUANG);
const ADEGAN = ['opening', 'arrival', 'living-reveal', 'dining-reveal', 'pantry-reveal', 'kitchen-reveal', 'library-reveal',
  'studio-reveal', 'atrium-reveal', 'gallery-reveal', 'master-reveal', 'guest-reveal'];
const TERANG = [1, 0.9, 0.8, 0.7, 0.62, 0.54, 0.46, 0.4, 0.34, 0.28, 0.23, 0.19, 0.12]; // sore menuju malam

const MODEL = { 'void-terra-s88-hitam': 'void-terra-s88', 'void-terra-s88-putih': 'void-terra-s88', 'cloud-ae8-tanpa-bohlam': 'cloud-ae8', 'cloud-ae8-dengan-bohlam': 'cloud-ae8' };

const LETAK = {   // papan ruang 20 Des 2026: gantung tepat di atas meja, dinding simetris pada tinggi sama
  foyer: [
    { id: 'cloud-k60', x: 1.7, y: 1.65 }, { id: 'cloud-k60', x: 3.3, y: 1.65 },
    { id: 'void-cloud-gk100', x: 5, z: 1.7, y: 1.75, hadap: 'kiri' },
    { id: 'cloud-r7-170', x: 1.56, y: 1.25, z: DALAM + 0.22, luar: true }, { id: 'cloud-r7-170', x: 3.44, y: 1.25, z: DALAM + 0.22, luar: true },
  ],
  living: [
    { id: 'sky-v1', x: 8.65, z: 1.85, bawah: 1.9 }, { id: 'terra-standing', x: 7.02, z: 0.45 }, { id: 'cloud-b83', x: 6.0, y: 2.1 },
    { id: 'oz-floor-putih', x: 10.42, z: 0.45 },
  ],
  dining: [{ id: 'void-sky-b10', x: 14.4, z: 2.0, bawah: 1.6 }],   // 24 Des: S9 ke tangga
  pantry: [{ id: 'void-sky-b9', x: 19.75, z: 2.25, bawah: 1.85 }, { id: 'sky-r150', x: 19.75, z: 0.55, bawah: 2.5 }],
  kitchen: [
    { id: 'sky-z1', x: 24.25, z: 2.45, bawah: 1.75 }, { id: 'cloud-k100', x: 26.55, y: 1.6, gerak: 'luncur' },
    { id: 'cloud-sq2', x: 23.45, y: 2.05, gerak: 'geser', dx: -0.4 }, { id: 'cloud-sq2', x: 25.05, y: 2.05, gerak: 'geser', dx: 0.4 },
  ],
  library: [
    { id: 'sky-v2', x: 29.5, z: 1.9, bawah: 1.15 }, { id: 'cloud-m1', x: 29.5, y: 2.3 }, { id: 'void-cloud-bg7', x: 28.65, y: 1.5 },
    { id: 'void-cloud-az8', x: 30.35, y: 1.5 }, { id: 'terra-x3', x: 27.7, z: 3.2 }, { id: 'oz-floor-hitam', x: 31.3, z: 3.2 },
  ],
  studio: [
    { id: 'sky-b83', x: 34.6, z: 0.45, bawah: 1.32 }, { id: 'void-cloud-g8', x: 33.45, y: 1.85 }, { id: 'void-cloud-g2', x: 35.75, y: 1.85 },
    { id: 'terra-x4', x: 32.8, z: 0.5, putar: Math.PI },   // 24 Des: B29 ke tangga
    { id: 'void-cloud-g1', x: 38, z: 1.2, y: 1.7, hadap: 'kiri' }, { id: 'void-cloud-g1', x: 38, z: 2.8, y: 1.7, hadap: 'kiri' },
  ],
  staircase: [
    { id: 'void-sky-s8', x: 40.8, z: 3.0, bawah: 3.3 }, { id: 'void-sky-w21', x: 40.0, z: 0.45, bawah: 4.3 },
    { id: 'sky-v3', x: 41.5, z: 2.0, bawah: 4.0 }, { id: 'void-sky-s9', x: 41.7, z: 3.3, bawah: 2.55 },
    { id: 'sky-r100', x: 41.0, z: 3.6, bawah: 5.2 }, { id: 'void-sky-b29', x: 39.85, z: 2.9, bawah: 4.9 },
  ],
  mezzanine: [{ id: 'void-sky-b8-3', x: 34.0, z: 1.6, bawah: 2.35 }, { id: 'void-sky-b8-4', x: 36.4, z: 1.6, bawah: 2.35 }],
  master: [
    { id: 'void-sky-vg1', x: 27.55, z: 0.4, bawah: 1.05 }, { id: 'void-sky-vg1', x: 30.45, z: 0.4, bawah: 1.05 },
    { id: 'void-cloud-cl03', x: 32, z: 1.6, y: 1.6, hadap: 'kiri' },
    { id: 'cloud-ae8-dengan-bohlam', x: 31.45, y: 1.6 }   ,
  ],
  guest: [
    { id: 'void-sky-v4', x: 21.85, z: 0.35, bawah: 1.05 }, { id: 'void-sky-v4', x: 24.15, z: 0.35, bawah: 1.05 },
    { id: 'cloud-ae8-dengan-bohlam', x: 25.35, y: 1.55 }, { id: 'void-terra-s88-putih', x: 20.5, z: 3.8 },
  ],
};

const D2R = Math.PI / 180;
const KI = 0.17, KA = -0.17;
function kam(x, y, { jarak = 4.3, putar = 0, angguk = 7, ox = KI, cz = 6.4 } = {}) {
  const tegak = layar.tegak;
  const j = tegak ? jarak + 4.6 : jarak;
  const z = tegak ? cz + 3.2 : cz;
  const tz = z - j * Math.cos(putar * D2R) * Math.cos(angguk * D2R);
  return { tx: x, ty: y, tz, jarak: j, putar, angguk, ox, fov: tegak ? 44 : 40 };   // plafon 3,6 m harus ikut terlihat
}

const URUTAN = {
  opening: [{ kam: 'pintu', langkah: [['foyer', 3, 4]] }],
  arrival: [{ kam: 'foyer', langkah: [['foyer', 0, 1], ['foyer', 2]] }],
  'living-reveal': [{ kam: 'living', langkah: [['living', 1], ['living', 0], ['living', 2], ['living', 3]] }],
  'dining-reveal': [{ kam: 'dining1', langkah: [['dining', 0]] }],
  'pantry-reveal': [{ kam: 'pantry', langkah: [['pantry', 0], ['pantry', 1]] }],
  'kitchen-reveal': [{ kam: 'kitchen', langkah: [['kitchen', 2, 3], ['kitchen', 0], ['kitchen', 1]] }],
  'library-reveal': [{ kam: 'library', langkah: [['library', 4], ['library', 2], ['library', 0], ['library', 1], ['library', 3], ['library', 5]] }],
  'studio-reveal': [{ kam: 'studio', langkah: [['studio', 3], ['studio', 1], ['studio', 0], ['studio', 2], ['studio', 4, 5]] }],
  'atrium-reveal': [{ kam: 'tangga1', langkah: [['staircase', 0], ['staircase', 1], ['staircase', 3]] },
    { kam: 'tangga2', langkah: [['staircase', 2], ['staircase', 4], ['staircase', 5]] }],
  'gallery-reveal': [{ kam: 'mezzanine', langkah: [['mezzanine', 1], ['mezzanine', 0]] }],
  'master-reveal': [{ kam: 'master', langkah: [['master', 2], ['master', 3], ['master', 0, 1]] }],
  'guest-reveal': [{ kam: 'guest', langkah: [['guest', 2], ['guest', 0, 1], ['guest', 3]] }],
};
const KAM = {
  pintu: (ox) => ({ tx: 2.5, ty: 1.5, tz: DALAM + 0.3, jarak: layar.tegak ? 13 : 7.4, putar: -6, angguk: 4, ox, fov: layar.tegak ? 40 : 34 }),
  foyer: (ox) => kam(2.5, 2.5, { putar: 4, angguk: 6, ox }),
  living: (ox) => kam(8.5, 1.7, { putar: 2, cz: 7.0, ox }),
  dining1: (ox) => kam(14.3, 1.62, { putar: 3, angguk: -3, ox }),
  dining2: (ox) => kam(16.9, 1.66, { putar: -9, angguk: 2, ox }),
  pantry: (ox) => kam(19.75, 1.7, { ox }),
  kitchen: (ox) => kam(24.7, 1.7, { ox }),
  library: (ox) => kam(29.7, 1.45, { cz: 8.0, angguk: 9, ox }),
  studio: (ox) => kam(35.0, 1.6, { putar: -6, cz: 7.6, ox }),
  tangga1: (ox) => kam(41.2, 3.3, { jarak: 5.4, putar: 4, angguk: -3, ox }),
  tangga2: (ox) => kam(40.6, LA + 0.9, { jarak: 4.6, putar: 6, angguk: 4, ox }),
  mezzanine: (ox) => kam(35.2, LA + 1.9, { cz: 7.2, ox }),
  master: (ox) => kam(29.6, LA + 1.45, { putar: 2, cz: 8.2, angguk: 9, ox }),
  guest: (ox) => kam(22.3, LA + 1.45, { cz: 9.2, angguk: 9, ox }),
};
const LANGKAH = 0.6, PINDAH = 0.8, PINTU = 0.7, AKHIR = 1.2;
const kunci = (rid, i) => 'a_' + rid + '_' + i;
const satuan = (nama) => {
  const u = [];
  URUTAN[nama].forEach((h, i) => {
    if (i) u.push({ jenis: 'pindah', dari: URUTAN[nama][i - 1].kam, ke: h.kam, len: PINDAH });
    h.langkah.forEach(([rid, ...ix]) => u.push({ jenis: 'langkah', lampu: ix.map((j) => kunci(rid, j)), len: LANGKAH }));
  });
  if (nama === 'opening') u.push({ jenis: 'pintu', len: PINTU });
  if (nama === 'closing') u.push({ jenis: 'diam', len: AKHIR });
  return u;
};
export const panjangBagian = (nama) => satuan(nama).reduce((a, s) => a + s.len, 0);
document.querySelectorAll('[data-scene]').forEach((s) => { if (URUTAN[s.dataset.scene]) s.style.height = ((1 + panjangBagian(s.dataset.scene)) * 100).toFixed(1) + 'vh'; });

const BASE = { tx: 2.5, ty: 2, tz: DALAM, jarak: 18, putar: -18, angguk: 6, fov: 34, ox: KI, oy: 0.16, terang: 1, pintu: 0, fasad: 1 };
URUT.forEach((rid, j) => { BASE['n' + j] = 0; LETAK[rid].forEach((_, i) => { BASE[kunci(rid, i)] = 0; }); });

const terakhir = (i) => {
  for (let j = i - 1; j >= 0; j--) {
    const l = URUTAN[ADEGAN[j]].flatMap((h) => h.langkah);
    if (l.length) { const [rid, ...ix] = l[l.length - 1]; return ix.map((k) => kunci(rid, k)); }
  }
  return [];
};
const campur = (a, b, t) => { const o = {}; Object.keys(a).forEach((k) => { o[k] = lerp(a[k], b[k], t); }); return o; };

const SCENES = {};
ADEGAN.forEach((nama, i) => {
  const ox = i % 2 === 0 ? KI : KA;
  const U = satuan(nama);
  const total = U.reduce((a, s) => a + s.len, 0);
  const awal = terakhir(i);
  SCENES[nama] = (p) => {
    let t = p * total;
    let cam = KAM[URUTAN[nama][0].kam](ox);
    const nyala = {};
    let lit = awal;
    lit.forEach((k) => { nyala[k] = 1; });
    let pintu = 0;
    for (const s of U) {
      const u = clamp(t / s.len);
      t -= s.len;
      if (s.jenis === 'pindah') cam = campur(KAM[s.dari](ox), KAM[s.ke](ox), smooth(u));
      else if (s.jenis === 'langkah') {
        const f = antara(u, 0.3, 0.7);   // jeda dulu, lalu lampu baru menyala sementara yang sebelumnya padam
        lit.forEach((k) => { nyala[k] = 1 - f; });
        s.lampu.forEach((k) => { nyala[k] = f; });
        if (u >= 1) lit = s.lampu;
      } else if (s.jenis === 'pintu') pintu = antara(u, 0.1, 0.9);
      if (u < 1) break;
    }
    const out = { ...cam, ...nyala };
    URUT.forEach((rid, j) => { out['n' + j] = Math.max(0, ...LETAK[rid].map((t, k) => (t.luar ? 0 : nyala[kunci(rid, k)] || 0))); });
    if (nama === 'opening') return { ...out, pintu, fasad: 1, terang: 0.45 };
    return { ...out, pintu: 1, fasad: 0, terang: TERANG[i] };
  };
});

const kotakDari = (o) => new THREE.Box3().setFromObject(o);

const SKALA_KECIL = 1.4, SKALA_PANJANG = 1.15;   // lampu di bawah 1 m dan lampu panjang
function buatLampu(scene, asal, b, t, { y0, yp }) {
  const grup = new THREE.Group();
  const isi = asal ? salin(asal) : new THREE.Group();
  const putih = b.id === 'void-terra-s88-putih';
  isi.updateMatrixWorld(true);
  const pancar = [];
  const jaring = [];
  isi.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { pancar.push(m); m.emissive.copy(HANGAT); m.emissiveIntensity = 0; m.toneMapped = true; }
    else if (putih && m.color && m.color.r + m.color.g + m.color.b < 0.2) m.color.set('#e6e1d8');
    jaring.push({ o, k: kotakDari(o) });
  });
  const B = kotakDari(isi);
  const sz = B.getSize(new THREE.Vector3());
  const terpanjang = Math.max(sz.x, sz.y, sz.z);
  const skala = b.jenis === 'lantai' ? 1 : terpanjang < 1 ? SKALA_KECIL : SKALA_PANJANG;
  const L = { b, t, grup, isi, pancar, n: 0, w: sz.x, h: sz.y, d: sz.z, titik: new THREE.Vector3(), cahaya: [], skala };

  const efek = (lebar, tinggi, kuat) => {
    const m = new THREE.MeshBasicMaterial({ map: TEKSTUR.bulat, color: HANGAT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), m);
    L.cahaya.push({ m, kuat });
    return e;
  };

  if (b.jenis === 'gantung') {
    const H = B.max.y;
    const kabel = jaring.filter(({ o, k }) => /cable|wire|kabel/i.test(o.material.name || '') && k.max.y - k.min.y > 0.05);
    const ky = kabel.length ? Math.max(...kabel.map((j) => j.k.max.y)) : H;
    const kbawah = kabel.length ? Math.min(...kabel.map((j) => j.k.min.y)) : H;
    const lk = Math.max(ky - kbawah, 0.02);
    const dalam = new THREE.Group(); dalam.position.y = -H; grup.add(dalam);
    const badan = new THREE.Group(); dalam.add(badan);
    const poros = new THREE.Group(); poros.position.y = ky; dalam.add(poros);
    L.dalam = dalam; L.badan = badan; L.poros = poros;
    jaring.forEach(({ o, k }) => {
      if (kabel.some((j) => j.o === o)) { poros.add(o); o.position.y -= ky; }
      else if (k.min.y >= ky - 0.02) dalam.add(o);
      else badan.add(o);
    });
    const alami = yp - H;
    const ingin = y0 + (t.bawah ?? 2);
    const batas = b.kabel ? b.kabel / 100 - lk : 3.6;
    L.ulurPenuh = clamp((yp - ingin) / L.skala - H, -(lk - 0.05), Math.max(batas, 0));
    L.ulurAwal = -(lk - 0.02);
    L.ulur = (E) => { badan.position.y = -E; poros.scale.y = Math.max((lk + E) / lk, 0.01); };
    L.ulur(L.ulurPenuh);
    grup.position.set(t.x, yp, t.z);
    if (t.putar) grup.rotation.y = t.putar;   // 21 Des: lampu linear searah meja
    const bawahBadan = yp - H - L.ulurPenuh;
    const sumber = new THREE.Box3();
    jaring.forEach(({ o, k }) => { if (pancar.includes(o.material)) sumber.union(k); });
    if (sumber.isEmpty()) sumber.copy(B).max.y = kbawah;
    const halo = efek(Math.max(sz.x, sz.z) * 1.2 + 0.3, 0.45, 0.16);
    halo.position.y = (sumber.min.y + sumber.max.y) / 2; badan.add(halo);
    halo.renderOrder = 2;
    L.halo = halo;
    const genang = efek(Math.max(sz.x, 0.3) + 1.6, Math.max(sz.z, 0.3) + 1.6, 0.22);
    genang.rotation.x = -Math.PI / 2; genang.position.set(t.x, y0 + 0.004, t.z); scene.add(genang);
    L.titik.set(t.x, bawahBadan - 0.14, t.z);
    L.dinding = false;
  } else if (b.jenis === 'dinding') {
    const c = B.getCenter(new THREE.Vector3());
    isi.position.set(-c.x, -c.y, -B.min.z);
    grup.add(isi);
    grup.position.set(t.x - (t.hadap === 'kiri' ? 0.065 : 0), y0 + t.y, t.z ?? 0);
    if (t.hadap === 'kiri') grup.rotation.y = -Math.PI / 2;
    const basuh = efek(sz.x + 0.8, sz.y + 1.1, 0.2);
    basuh.position.z = 0.006; grup.add(basuh);
    const halo = efek(Math.max(sz.x, sz.y) * 0.45 + 0.2, Math.max(sz.x, sz.y) * 0.45 + 0.2, 0.1);
    halo.position.z = sz.z + 0.03; grup.add(halo);
    const keluar = t.hadap === 'kiri' ? new THREE.Vector3(-sz.z, 0, 0) : new THREE.Vector3(0, 0, sz.z);
    L.titik.set(t.x, y0 + t.y + sz.y / 2 + 0.12, t.z ?? 0).add(keluar);
    L.dinding = true;
  } else {
    grup.add(isi);
    grup.position.set(t.x, y0, t.z);
    if (t.putar) grup.rotation.y = t.putar;
    const genang = efek(2.0, 2.0, 0.15);
    genang.rotation.x = -Math.PI / 2; genang.position.y = 0.004; grup.add(genang);
    const sumber = new THREE.Box3();
    jaring.forEach(({ o, k }) => { if (pancar.includes(o.material)) sumber.union(k); });
    const sc = sumber.isEmpty() ? new THREE.Vector3(0, sz.y * 0.85, 0) : sumber.getCenter(new THREE.Vector3());
    const halo = efek(0.8, 0.8, 0.14);
    halo.position.copy(sc); grup.add(halo);
    L.halo = halo;
    L.titik.set(t.x, y0 + sz.y + 0.14, t.z);
    L.dinding = false;
  }
  grup.scale.setScalar(skala);
  L.asal = grup.position.clone();
  {
    const sb = new THREE.Box3();
    jaring.forEach(({ o, k }) => { if (pancar.includes(o.material)) sb.union(k); });
    if (sb.isEmpty()) { sb.copy(B); if (b.jenis === 'gantung') sb.min.y = Math.max(sb.min.y, B.max.y - 0.4); }
    L.sumber = { c: sb.getCenter(new THREE.Vector3()), s: sb.getSize(new THREE.Vector3()), induk: L.badan ? 'badan' : 'isi' };
  }
  L.nyala = (n) => {
    L.n = n;
    const v = t.mati ? 0 : n;
    pancar.forEach((m) => { m.emissiveIntensity = v * 5; });
    L.cahaya.forEach((c) => { c.m.opacity = v * c.kuat; });
  };
  L.nyala(0);
  scene.add(grup);
  return L;
}

mulai({
  BASE, SCENES,
  async siapkan(ctx) {
    const { scene } = ctx;
    const B = {
      dinding: new THREE.MeshStandardMaterial({ color: '#d9d0c3', roughness: 0.94 }),
      plafon: new THREE.MeshStandardMaterial({ color: '#e4ddd2', roughness: 0.96 }),
      kayu: new THREE.MeshStandardMaterial({ map: TEKSTUR.kayu, roughness: 0.48 }),
      batu: new THREE.MeshStandardMaterial({ map: TEKSTUR.batu, roughness: 0.42 }),
      marmer: new THREE.MeshStandardMaterial({ map: TEKSTUR.marmer, roughness: 0.22 }),
      tepi: new THREE.MeshStandardMaterial({ color: '#1d1b19', roughness: 1 }),
      fasad: new THREE.MeshStandardMaterial({ color: '#d8d0c4', roughness: 0.88 }),
      kusen: new THREE.MeshStandardMaterial({ color: '#2a2521', roughness: 0.4, metalness: 0.6 }),
      kayuGelap: new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.55, map: TEKSTUR.kayu }),
      lemari: new THREE.MeshStandardMaterial({ color: '#d9d1c4', roughness: 0.6 }),
      logam: new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.35, metalness: 0.8 }),
      kuningan: new THREE.MeshStandardMaterial({ color: '#b8925a', roughness: 0.32, metalness: 1 }),
      kain: new THREE.MeshStandardMaterial({ color: '#cfc5b6', roughness: 1 }),
      karpet: new THREE.MeshStandardMaterial({ map: TEKSTUR.karpet, roughness: 1 }),
      keramik: new THREE.MeshStandardMaterial({ color: '#ece6db', roughness: 0.3 }),
      tanah: new THREE.MeshBasicMaterial({ color: '#111' }),
      teras: new THREE.MeshStandardMaterial({ map: TEKSTUR.batu, color: '#9c948a', roughness: 0.6 }),
    };
    Object.entries(B).forEach(([k, m]) => { m.name = 'xh_' + k; });
    B.fasad.map = TEKSTUR.batu.clone(); B.fasad.map.repeat.set(0.3, 0.3); B.fasad.map.needsUpdate = true;
    B.kayuLuar = B.kayuGelap.clone(); B.kayuLuar.name = 'xh_kayuLuar';
    const ulang = (m, x, y) => { const c = m.clone(); if (c.map) { c.map = c.map.clone(); c.map.repeat.set(x, y); c.map.needsUpdate = true; } return c; };

    const kotak = (w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y + h / 2, z); scene.add(k); return k; };
    const potong = [B.dinding, B.dinding, B.dinding, B.dinding, B.tepi, B.dinding]; // muka depan dinding (yang terpotong) gelap
    const bidang = (w, h, m, x, y, z, rx = 0, ry = 0) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(x, y, z); b.rotation.set(rx, ry, 0); scene.add(b); return b; };
    const silinder = (r1, r2, h, x, y, z, m, seg = 40) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); c.position.set(x, y + h / 2, z); scene.add(c); return c; };

    kotak(PANJANG + 0.4, 0.35, DALAM + 0.2, PANJANG / 2, -0.35, DALAM / 2 - 0.1, B.tepi);
    bidang(5, DALAM, ulang(B.batu, 2.5, 2.75), 2.5, 0.002, DALAM / 2, -Math.PI / 2);                         // foyer: travertin
    bidang(PANJANG - 5, DALAM, ulang(B.kayu, (PANJANG - 5) / 2, 2.75), 5 + (PANJANG - 5) / 2, 0.002, DALAM / 2, -Math.PI / 2);
    kotak(18, TB, DALAM + 0.2, 29, LA - TB, DALAM / 2 - 0.1, B.tepi);
    bidang(18, DALAM, ulang(B.kayu, 9, 2.75), 29, LA + 0.002, DALAM / 2, -Math.PI / 2);
    bidang(13, DALAM, B.plafon, 11.5, H1 - 0.001, DALAM / 2, Math.PI / 2); kotak(15, TB, DALAM + 0.2, 12.5, H1, DALAM / 2 - 0.1, B.tepi); // atap bagian satu lantai
    bidang(18, DALAM, B.plafon, 29, LA - TB - 0.001, DALAM / 2, Math.PI / 2);
    bidang(5, DALAM, B.plafon, 2.5, HF - 0.001, DALAM / 2, Math.PI / 2); kotak(5.2, TB, DALAM + 0.2, 2.5, HF, DALAM / 2 - 0.1, B.tepi);
    bidang(23, DALAM, B.plafon, 31.5, H2 - 0.001, DALAM / 2, Math.PI / 2); kotak(23.2, TB, DALAM + 0.2, 31.4, H2, DALAM / 2 - 0.1, B.tepi);
    bidang(2, DALAM, B.plafon, 19, H1 - 0.001, DALAM / 2, Math.PI / 2);
    const belakang = (x0, x1, y0, y1) => { kotak(x1 - x0, y1 - y0, TB, (x0 + x1) / 2, y0, -TB / 2, B.dinding); };
    const tebalDinding = (k) => { k.material = potong; return k; };
    belakang(-0.2, 5, 0, HF + TB); belakang(5, 20, 0, LA); belakang(20, 43.2, 0, H2 + TB);
    tebalDinding(kotak(TB, HF + TB, DALAM, -0.1, 0, DALAM / 2, B.dinding));                  // ujung kiri
    tebalDinding(kotak(TB, H2 + TB, DALAM, PANJANG + 0.1, 0, DALAM / 2, B.dinding));         // ujung kanan
    tebalDinding(kotak(TB, H2 - LA, DALAM, 20 - 0.1, LA, DALAM / 2, B.dinding));             // ujung lantai atas (suite tamu)
    const sekat = (x, y0, h, pintu, t = 0.12) => {
      const bagian = pintu ? [[0, pintu[0], 0, h], [pintu[0], pintu[1], pintu[2], h], [pintu[1], DALAM, 0, h]] : [[0, DALAM, 0, h]];
      bagian.forEach(([z0, z1, a, b]) => { if (z1 - z0 > 0.01 && b - a > 0.01) { const k = kotak(t, b - a, z1 - z0, x, y0 + a, (z0 + z1) / 2, B.dinding); if (z1 >= DALAM - 0.01) tebalDinding(k); } });
    };
    sekat(5, 0, HF, [3.3, 5.5, 2.7]);
    sekat(12, 0, 1.05, null, 0.16);                                          // dinding pemisah rendah
    kotak(0.2, 0.04, DALAM, 12, 1.05, DALAM / 2, B.kayuGelap);              // tutup kayu di atasnya
    sekat(18, 0, H1, [3.3, 5.5, 2.7]);
    sekat(27, 0, H1, [3.3, 5.5, 2.7]);
    sekat(32, 0, H1, [2.0, 5.5, 2.8]);
    sekat(38, 0, LA - TB, [3.6, 5.5, 2.8]);
    sekat(32, LA, H2 - LA, [3.3, 5.5, 2.7]);
    sekat(26, LA, H2 - LA, [3.3, 5.5, 2.7]);
    const kacaPagar = new THREE.MeshStandardMaterial({ name: 'xh_kacaPagar', color: '#cfd6d4', roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });
    kotak(0.02, 1.0, DALAM - 1.4, 38, LA, 1.4 + (DALAM - 1.4) / 2, kacaPagar);
    kotak(0.05, 0.04, DALAM - 1.4, 38, LA + 1.0, 1.4 + (DALAM - 1.4) / 2, B.kuningan);
    for (let i = 0; i < 16; i++) kotak(0.3, 0.05, 1.15, 42.7 - (i + 0.5) * 0.28, (i + 1) * 0.2 - 0.05, 0.62, B.kayuGelap);
    kotak(5.5, 0.12, 0.05, 40.42, 1.48, 1.22, B.logam).rotation.z = -Math.atan2(3.2, 4.48);

    const sudutBahan = new THREE.MeshBasicMaterial({ map: TEKSTUR.sudut, color: '#000', transparent: true, opacity: 0.42, depthWrite: false });
    const sudut = (x0, x1, y, atas, tinggi = 0.75) => {
      const b = bidang(x1 - x0, tinggi, sudutBahan, (x0 + x1) / 2, atas ? y - tinggi / 2 : y + tinggi / 2, 0.004);
      if (atas) b.rotation.z = Math.PI;
      const l = bidang(x1 - x0, 0.6, sudutBahan, (x0 + x1) / 2, atas ? y - 0.004 : y + 0.004, 0.3, atas ? Math.PI / 2 : -Math.PI / 2);
      l.rotation.z = Math.PI;
    };
    sudut(0, 43, 0, false); sudut(20, 38, LA, false);
    sudut(0, 5, HF, true, 0.6); sudut(5, 38, H1, true, 0.5); sudut(20, 38, H2, true, 0.6); sudut(38, 43, H2, true, 0.8);

    const luar = [];
    const fasadMuka = (x0, x1, y0, y1, lubang) => {
      const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0);
      lubang.forEach(([a, b, c, d]) => { const h = new THREE.Path(); h.moveTo(a, c); h.lineTo(a, d); h.lineTo(b, d); h.lineTo(b, c); h.lineTo(a, c); s.holes.push(h); });
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false });
      const m = new THREE.Mesh(g, B.fasad); m.position.z = DALAM; scene.add(m); luar.push(m); return m;
    };
    const JENDELA = [ // ruang, x0, x1, y0, y1
      ['foyer', 0.35, 1.35, 0.6, HF - 0.5], ['foyer', 3.65, 4.65, 0.6, HF - 0.5], ['living', 6.4, 11.3, 0.45, H1 - 0.4], ['dining', 12.9, 17.4, 0.45, H1 - 0.4],
      ['pantry', 18.5, 19.7, 1.2, H1 - 0.4], ['kitchen', 22.3, 26.4, 0.95, H1 - 0.4], ['library', 27.8, 31.4, 0.45, H1 - 0.4], ['studio', 32.8, 37.4, 0.45, H1 - 0.4],
      ['staircase', 38.8, 42.4, 0.45, H2 - 0.3], ['mezzanine', 32.8, 37.4, LA + 0.55, H2 - 0.3], ['master', 26.8, 31.4, LA + 0.55, H2 - 0.3], ['guest', 20.6, 25.4, LA + 0.55, H2 - 0.3],
    ];
    const lubangDi = (a, b) => JENDELA.filter((j) => j[1] >= a && j[2] <= b).map((j) => j.slice(1));
    fasadMuka(-0.2, 5, -0.35, HF + TB, [...lubangDi(0, 5), [1.8, 3.2, 0, 2.6]]);
    fasadMuka(5, 20, -0.35, LA, lubangDi(5, 20));
    fasadMuka(20, 43.2, -0.35, H2 + TB, lubangDi(20, 43.2));
    [[-0.2, HF + TB], [PANJANG + 0.2, H2 + TB]].forEach(([x, h]) => { const k = kotak(0.02, h + 0.35, DALAM + 0.22, x, -0.35, DALAM / 2 + 0.11, B.fasad); luar.push(k); });
    [[-0.3, 5.3, HF + TB], [5, 20, LA], [20, 43.3, H2 + TB]].forEach(([a, b, y]) => {
      luar.push(kotak(b - a + 0.1, 0.06, DALAM + 0.5, (a + b) / 2, y, DALAM / 2 + 0.05, B.fasad));
      luar.push(kotak(b - a + 0.1, 0.16, 0.04, (a + b) / 2, y - 0.1, DALAM + 0.32, B.kusen));
    });
    const jendela = [];
    JENDELA.forEach(([r, x0, x1, y0, y1]) => {
      const m = new THREE.MeshStandardMaterial({ name: 'xh_kaca', color: '#0d1113', roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.7, depthWrite: false, emissive: HANGAT, emissiveIntensity: 0 });
      const k = bidang(x1 - x0, y1 - y0, m, (x0 + x1) / 2, (y0 + y1) / 2, DALAM + 0.12); luar.push(k);
      jendela.push({ m, k: URUT.indexOf(r) });
      [[x1 - x0 + 0.12, 0.06, (x0 + x1) / 2, y0 - 0.06], [x1 - x0 + 0.12, 0.06, (x0 + x1) / 2, y1]].forEach(([w, h, x, y]) => luar.push(kotak(w, h, 0.1, x, y, DALAM + 0.25, B.kusen)));
      [x0 - 0.03, x1 + 0.03].forEach((x) => luar.push(kotak(0.06, y1 - y0, 0.1, x, y0, DALAM + 0.25, B.kusen)));
      const n = Math.max(1, Math.round((x1 - x0) / 1.25));
      for (let i = 1; i < n; i++) luar.push(kotak(0.04, y1 - y0, 0.06, x0 + (x1 - x0) * i / n, y0, DALAM + 0.14, B.kusen));
      if (y1 - y0 > 3) luar.push(kotak(x1 - x0, 0.05, 0.06, (x0 + x1) / 2, y0 + (y1 - y0) / 2, DALAM + 0.14, B.kusen));
    });
    luar.push(kotak(3.0, 0.1, 1.4, 2.5, 2.95, DALAM + 0.92, B.kusen));
    for (let i = 0; i < 19; i++) luar.push(kotak(0.06, H2 + 0.1, 0.18, 38.75 + i * 0.2, 0.05, DALAM + 0.42, B.kayuLuar));
    for (let i = 0; i < 9; i++) luar.push(kotak(0.06, 3.0, 0.14, 0.2 + i * 0.075, 0.05, DALAM + 0.4, B.kayuLuar));
    const sorot = [];
    luar.forEach((o) => { o.castShadow = true; o.receiveShadow = true; });
    [[1.6, 4.0], [3.4, 4.0], [6.0, 2.9], [12.1, 2.9], [17.9, 2.9], [21.9, 6.1], [26.6, 6.1], [32.4, 6.1], [38.4, 6.1]].forEach(([x, h]) => {
      const m = new THREE.MeshBasicMaterial({ map: TEKSTUR.bulat, color: HANGAT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, h * 1.5), m); b.position.set(x, h * 0.25, DALAM + 0.23); scene.add(b); luar.push(b); sorot.push(m);
      luar.push(kotak(0.08, 0.05, 0.08, x, -0.35, DALAM + 0.45, B.kusen));
    });
    const engsel = new THREE.Group(); engsel.name = 'pintu_engsel'; engsel.position.set(1.8, 0, DALAM + 0.11); scene.add(engsel);
    const daun = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.06), B.kayuGelap); daun.position.set(0.7, 1.3, 0); engsel.add(daun);
    const gagang = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.04), B.kuningan); gagang.position.set(1.25, 1.2, 0.06); daun.add(gagang);
    luar.push(daun); daun.castShadow = true;
    const tanah = bidang(240, 120, B.tanah, PANJANG / 2, -0.35, 20, -Math.PI / 2);
    [kotak(PANJANG + 0.4, 0.04, 2.2, PANJANG / 2, -0.35, DALAM + 1.32, B.teras),
      kotak(2.2, 0.12, 0.5, 2.5, -0.31, DALAM + 0.47, B.teras), kotak(2.2, 0.12, 0.5, 2.5, -0.19, DALAM + 0.3, B.teras)].forEach((k) => { k.receiveShadow = true; });

    const tunggu = [];
    const bayangBahan = new THREE.MeshBasicMaterial({ map: TEKSTUR.bayang, transparent: true, opacity: 0.55, depthWrite: false, color: '#000' });
    const bayang = (w, d, x, y, z, ry = 0) => { const b = bidang(w, d, bayangBahan, x, y + 0.003, z, -Math.PI / 2); b.rotation.z = ry; return b; };
    const taruh = (nama, x, y, z, { putar = 0, ubah } = {}) => {
      tunggu.push(muatModel(M + 'perabot/' + nama + '.glb').then((asal) => {
        if (!asal) return;
        if (ubah && !asal.userData.diubah) { ubah(asal); asal.userData.diubah = true; }
        const o = asal.clone(true);
        o.rotation.y = putar;
        o.updateMatrixWorld(true);
        const k = kotakDari(o);
        const c = k.getCenter(new THREE.Vector3());
        o.position.set(x - c.x, y - k.min.y, z - c.z);
        scene.add(o);
        const s = k.getSize(new THREE.Vector3());
        bayang(s.x * 1.25 + 0.2, s.z * 1.25 + 0.2, x, y, z);
      }));
    };
    const warnaUlang = (peta) => (asal) => asal.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name || '';
      for (const [cocok, w] of peta) if (cocok.test(n)) { o.material = o.material.clone(); o.material.map = null; o.material.color.set(w); o.material.needsUpdate = true; }
    });
    const kasur = warnaUlang([[/selimut/i, '#c9bba5']]);
    const puf = warnaUlang([[/RED/, '#b49c82'], [/GREEN/, '#8a8378'], [/YELLOW/, '#d8cdbb']]);
    const lukis = (seed, w, h, x, y, z, ry = 0) => {
      const g = new THREE.Group();
      const bingkai = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04), B.logam); g.add(bingkai);
      const kanvas = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ name: 'xh_lukisan', map: lukisan(seed), roughness: 0.9 })); kanvas.position.z = 0.021; g.add(kanvas);
      g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    };
    const karpet = (w, d, x, y, z) => { const k = kotak(w, 0.012, d, x, y, z, ulang(B.karpet, w / 1.5, d / 1.5)); return k; };
    const vas = (x, y, z, s = 1, m = B.keramik) => { silinder(0.07 * s, 0.11 * s, 0.34 * s, x, y, z, m, 32); };
    const buku = (x0, x1, y, z) => {
      const r = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(Math.round(x0 * 100 + y * 10));
      const war = ['#6b5a4a', '#2f2b28', '#a8977f', '#8a4f3a', '#ddd3c4', '#44505a'];
      let x = x0;
      while (x < x1 - 0.03) {
        const t = 0.022 + r() * 0.03, h = 0.2 + r() * 0.1;
        kotak(t, h, 0.2, x + t / 2, y, z, new THREE.MeshStandardMaterial({ name: 'xh_buku', color: war[Math.floor(r() * war.length)], roughness: 0.8 }));
        x += t + 0.002;
        if (r() < 0.08) x += 0.1;
      }
    };

    taruh('shusio-w3', 2.5, 0, 0.21);
    for (let i = 0; i < 4; i++) taruh('kyoukai', 8.5 + (i - 1.5) * 0.62, 0, 0.012);
    taruh('guise-3', 8.5, 0, 0.5);
    karpet(3.4, 2.4, 8.65, 0, 1.8);
    taruh('eorde-meja', 8.5, 0.012, 1.85);
    taruh('capra-1s', 10.9, 0, 1.6, { putar: -0.55 });
    taruh('recta-sb', 6.0, 0, 0.21);
    lukis(3, 0.9, 0.62, 6.0, 1.55, 0.02);
    taruh('capra-sig-1s', 6.15, 0, 3.6, { putar: 0.35 });
    taruh('hexter', 6.0, 0, 2.75);
    taruh('nora-meja', 14.4, 0, 2.0);
    [13.75, 14.4, 15.05].forEach((x) => { taruh('lophus-kursi', x, 0, 1.38); taruh('lophus-kursi', x, 0, 2.62, { putar: Math.PI }); });
    taruh('recta-sb', 14.4, 0, 0.21);
    lukis(8, 1.1, 0.75, 14.4, 1.65, 0.02);
    silinder(0.55, 0.55, 0.04, 17.0, 0.72, 2.9, B.marmer, 56); silinder(0.08, 0.28, 0.72, 17.0, 0, 2.9, B.logam, 40);
    taruh('oxima-kursi', 16.35, 0, 2.9, { putar: Math.PI / 2 }); taruh('oxima-kursi', 17.65, 0, 2.9, { putar: -Math.PI / 2 });
    kotak(2.9, 0.9, 0.6, 19.75, 0, 0.3, B.kayuGelap); kotak(2.94, 0.04, 0.64, 19.75, 0.9, 0.32, B.marmer);
    kotak(2.9, 0.03, 0.28, 19.75, 1.5, 0.14, B.kayuGelap); kotak(2.9, 0.03, 0.28, 19.75, 1.9, 0.14, B.kayuGelap);
    kotak(2.1, 1.02, 0.65, 19.75, 0, 2.25, B.kayuGelap); kotak(2.2, 0.05, 0.75, 19.75, 1.02, 2.25, B.marmer);
    [19.1, 19.75, 20.4].forEach((x) => taruh('nora-bar', x, 0, 2.95, { putar: Math.PI }));
    [23.65, 24.85].forEach((x) => taruh('lophus-bar', x, 0, 3.22, { putar: Math.PI }));
    silinder(0.42, 0.42, 0.035, 26.1, 0.72, 3.8, B.marmer, 48); silinder(0.05, 0.22, 0.72, 26.1, 0, 3.8, B.logam);
    taruh('oxima-kursi', 26.1, 0, 4.45, { putar: Math.PI });
    taruh('astral-2', 29.5, 0, 0.45);
    taruh('capra-sig-1s', 28.3, 0, 2.9, { putar: 0.55 });
    taruh('capra-sig-1s', 30.7, 0, 2.9, { putar: -0.55 });
    taruh('rouled', 29.5, 0.012, 1.75);
    karpet(3.0, 2.2, 29.5, 0, 2.0);
    taruh('verk', 34.6, 0, 0.32);
    taruh('upslope', 34.6, 0, 1.15, { putar: Math.PI });
    taruh('trapezo', 36.6, 0, 3.0);
    [36.25, 36.95].forEach((x) => taruh('stax', x, 0, 3.6, { putar: Math.PI }));
    [32.6, 37.4].forEach((x) => kotak(0.42, x < 35 ? 1.1 : 1.0, 0.42, x, LA, 0.7, B.marmer));
    taruh('rhombio', 35.2, LA, 2.4, { ubah: puf });
    lukis(21, 1.3, 0.9, 34.0, LA + 1.7, 0.02); lukis(25, 1.3, 0.9, 36.4, LA + 1.7, 0.02);
    for (let i = 0; i < 4; i++) taruh('kyoukai', 29 + (i - 1.5) * 0.62, LA, 0.012);
    taruh('poel-180', 29.0, LA, 1.05, { ubah: kasur });
    taruh('ashara-54', 27.55, LA, 0.25); taruh('ashara-54', 30.45, LA, 0.25);
    karpet(3.4, 2.4, 29.0, LA, 2.0);
    kotak(0.9, 0.04, 0.45, 31.45, LA + 0.74, 0.23, B.kayuGelap); [31.05, 31.85].forEach((x) => kotak(0.04, 0.74, 0.42, x, LA, 0.23, B.logam));
    taruh('capra-1s', 27.0, LA, 3.3, { putar: 0.5 });
    taruh('poel-160', 23.0, LA, 1.05, { ubah: kasur });
    taruh('qaztac', 21.85, LA, 0.25); taruh('qaztac', 24.15, LA, 0.25);
    karpet(3.0, 2.2, 23.0, LA, 2.0);
    kotak(0.8, 0.04, 0.5, 25.35, LA + 0.74, 0.25, B.kayuGelap); [24.98, 25.72].forEach((x) => kotak(0.04, 0.74, 0.46, x, LA, 0.25, B.kayuGelap));
    taruh('oxima-kursi', 25.35, LA, 0.85, { putar: Math.PI });
    taruh('upslope', 21.0, LA, 3.4, { putar: 0.5 });

    const cahayaRuang = URUT.map((rid) => {
      const [x0, x1, y0, yp] = RUANG[rid];
      const l = new THREE.PointLight(HANGAT, 0, 0, 2);
      l.position.set((x0 + x1) / 2, Math.min(yp - 0.6, y0 + 2.15), 1.7);
      scene.add(l);
      return l;
    });

    const tags = document.querySelector('[data-tags]');
    const kelompok = [];
    await Promise.all(URUT.map(async (rid, ki) => {
      const [, , y0, yp] = RUANG[rid];
      const masuk = [];
      const label = new Map();
      for (const t of LETAK[rid]) {
        const b = cari(t.id);
        const asal = await muatModel(M + 'lampu/' + (MODEL[t.id] || t.id) + '.glb');
        const L = buatLampu(scene, asal, b, t, { y0, yp });
        const nm = 'lampu_' + ki + '_' + masuk.length;
        L.nama = nm; L.grup.name = nm + '_grup';
        if (L.badan) { L.dalam.name = nm + '_dalam'; L.badan.name = nm + '_badan'; L.poros.name = nm + '_poros'; } else L.isi.name = nm + '_isi';
        L.pancar.forEach((m, j) => { m.name = 'xh_pancar_' + ki + '_' + masuk.length + '_' + j; });
        const m = { t, b, L, kunci: kunci(rid, masuk.length), bobot: b.jenis === 'gantung' ? 1 : b.jenis === 'lantai' ? 0.8 : 0.5 };
        masuk.push(m);
        if (!label.has(t.id)) {
          const e = document.createElement('div');
          e.className = 'tag';
          tags.append(e);
          label.set(t.id, { e, b, n: 0, L, lampu: [] });
        }
        label.get(t.id).n += 1;
        label.get(t.id).lampu.push(m);
      }
      label.forEach((o) => {
        const nama = o.b.nama + (o.b.varian ? ' ' + o.b.varian : '');
        o.e.innerHTML = '<b>' + nama + '</b><span>' + (o.n > 1 ? o.n + ' × ' : '') + rp(o.b.harga) + '</span>';
      });
      const dalam = masuk.filter((m) => !m.t.luar);
      const cx = dalam.reduce((a, m) => a + m.t.x, 0) / dalam.length;
      cahayaRuang[ki].position.x = cx;
      kelompok[ki] = { rid, ki, y0, masuk, label: [...label.values()], total: masuk.reduce((a, m) => a + (m.t.mati ? 0 : m.bobot), 0) };
    }));
    await Promise.all(tunggu);

    ctx.ubahTema = () => {
      const d = ctx.warna.dasar;
      scene.background = d.clone();
      B.tanah.color.copy(d).multiplyScalar(0.92);
    };

    const bagianEl = [...document.querySelectorAll('[data-scene]')];
    const kotakTeks = (i) => { const c = bagianEl[i]?.querySelector('.copy'); return c ? c.getBoundingClientRect() : null; };
    const kotakTag = (e, x, y, atas) => {
      const w = e._w || 120, h = e._h ||= e.offsetHeight || 40;
      const cx = clamp(x, w / 2 + 10, innerWidth - w / 2 - 10);
      const top = atas ? y - h : y;
      return { left: cx - w / 2, right: cx + w / 2, top, bottom: top + h };
    };
    const tabrak = (a, daftar) => daftar.some((r) => r && a.right + 6 > r.left && a.left - 6 < r.right && a.bottom + 6 > r.top && a.top - 6 < r.bottom);

    if (new URLSearchParams(location.search).has('debug')) window.__rumah = { kelompok, luar, jendela, engsel, sorot, URUT, RUANG, URUTAN, satuan };
    const BINGKAI = new URLSearchParams(location.search).has('bingkai');

    return {
      terapkan(s, t) {
        if (BINGKAI) t = (s.bagian || 0) * 20 + (s.p || 0) * 9;   // ayunan mengikuti gulir, bukan jam (untuk render per gambar)
        const op = clamp(s.fasad * 1.4);
        const tampakLuar = op > 0.01;
        const pudar = [B.fasad, B.kusen, B.kayuLuar];
        const tembus = op < 0.999;
        pudar.forEach((m) => { m.opacity = op; if (m.transparent !== tembus) { m.transparent = tembus; m.needsUpdate = true; } });
        luar.forEach((b) => { b.visible = tampakLuar; });
        engsel.rotation.y = s.pintu * 1.55;
        const malam = clamp(1 - s.terang);
        sorot.forEach((m) => { m.opacity = op * (0.16 + 0.34 * malam); });
        jendela.forEach((j) => {
          const n = s['n' + j.k] * (0.25 + 0.75 * malam);
          j.m.emissiveIntensity = n * 0.55;
          j.m.opacity = op * (0.62 - 0.32 * n);
        });
        ctx.hemi.intensity = 0.05 + 0.55 * Math.pow(s.terang, 1.3);
        ctx.matahari.intensity = 1.8 * Math.pow(s.terang, 1.6);
        scene.environmentIntensity = 0.03 + 0.3 * Math.pow(s.terang, 1.3);

        kelompok.forEach((g) => {
          let nyalaRuang = 0;
          g.masuk.forEach((m) => {
            const nyala = m.t.mati ? 0 : s[m.kunci] || 0;
            m.L.grup.visible = !m.t.luar || tampakLuar;
            if (!m.t.luar) nyalaRuang += nyala * m.bobot;
            m.L.nyala(nyala);
          });
          cahayaRuang[g.ki].intensity = nyalaRuang * (g.rid === 'staircase' || g.rid === 'foyer' ? 3.4 : 2.4);
          const terpakai = [kotakTeks(s.bagian)];
          g.label.forEach((o, i) => {
            let on = false;
            if (Math.max(...o.lampu.map((m) => s[m.kunci] || 0)) > 0.75) {
              const [x, y, depan] = ctx.proyek(o.L.titik);
              const atas = o.L.dinding || o.b.jenis === 'lantai';
              on = taruhTag(o.e, x, y, atas) && depan;
              if (on) { const k = kotakTag(o.e, x, y, atas); if (tabrak(k, terpakai)) on = false; else terpakai.push(k); }
            }
            o.e.classList.toggle('is-on', on);
            o.e.style.transitionDelay = on ? i * 0.07 + 's' : '0s';
          });
        });
      },
    };
  },
});
