import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAMPU, PSU, REL } from './hitung.js';

const MM = 0.001, SISI = 28;
/** Titik putar kepala, dan jarak dari titik putar ke muka cahaya (mm). Dipakai juga untuk letak sumber cahaya. */
export const SENDI = { flood: [30, 0], grille: [30, 0], folding: [60.5, 24], spot: [56, 98] };

const siapkan = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (k !== 'position' && k !== 'normal') h.deleteAttribute(k); return h; };
const gabung = (daftar) => { const g = mergeGeometries(daftar.map(siapkan)); g.scale(MM, MM, MM); g.computeBoundingSphere(); return g; };
const balok = (x, y, z, p, t, d, r = 0) => (r ? new RoundedBoxGeometry(p, t, d, 3, r) : new THREE.BoxGeometry(p, t, d)).translate(x, y, z);
const tabung = (x, y, z, r, t, r2 = r) => new THREE.CylinderGeometry(r2, r, t, SISI).translate(x, y, z);
const putar = (titik) => new THREE.LatheGeometry(titik.map(([r, y]) => new THREE.Vector2(r, y)), 40);

function persegi(p, d, r, B = THREE.Shape) {
  const s = new B(), a = p / 2, b = d / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s;
}
/** Badan memanjang dengan lubang di mukanya, dari y0 sampai y1, tepinya tumpul. */
function badanBerlubang(p, d, y0, y1, lubang, tumpul = 0.9) {
  const s = persegi(p, d, 1.4); lubang.forEach((l) => s.holes.push(l));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0 - 2 * tumpul, bevelEnabled: true, bevelThickness: tumpul, bevelSize: tumpul, bevelOffset: -tumpul, bevelSegments: 2, curveSegments: 10 });
  return g.rotateX(-Math.PI / 2).translate(0, y0 + tumpul, 0);
}
const mata = (x, r) => { const l = new THREE.Path(); l.absarc(x, 0, r, 0, Math.PI * 2, true); return l; };
/** Pin dan klip di punggung dudukan. Masuk ke alur rel saat terpasang; terlihat saat lampu masih terlepas. */
const punggung = (p) => [-1, 1].flatMap((s) => [balok(s * (p / 2 - 10), 4.6, 5, 4, 3.4, 4), balok(s * (p / 2 - 10), 4.6, -5, 4, 3.4, 4), balok(s * (p / 2 - 25), 5, 0, 8, 2.6, 15, 0.8)]);
/** Reflektor cekung dan LED untuk sederet mata. muka: tinggi permukaan, r: jari-jari lubang. */
function deretMata(n, p, muka, r, dalam) {
  const jarak = (p - 9) / n, x = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * jarak), cawan = [], led = [];
  for (const q of x) {
    cawan.push(putar([[r * 0.36, muka - dalam], [r * 0.6, muka - dalam * 0.86], [r * 0.82, muka - dalam * 0.6], [r * 0.95, muka - dalam * 0.3], [r + 0.1, muka - 1.1]]).translate(q, 0, 0));
    led.push(putar([[0, muka - dalam + 1.6], [r * 0.22, muka - dalam + 1.35], [r * 0.4, muka - dalam + 0.2]]).translate(q, 0, 0));
  }
  return { lubang: x.map((q) => mata(q, r + 0.9)), cawan, led };
}

function bagianLampu(tipe) {
  const { jenis, p, w } = LAMPU[tipe];
  if (jenis === 'flood') {
    const celah = persegi(p - 5, 21.5, 1, THREE.Path);
    return { diam: { badan: gabung([badanBerlubang(p, 26, 6, 30, [celah]), ...punggung(p)]), sinar: gabung([balok(0, 28.2, 0, p - 4.6, 2, 22)]) } };
  }
  if (jenis === 'grille') {
    const m = deretMata(w, p, 30, 7, 12);
    return { diam: { badan: gabung([badanBerlubang(p, 26, 6, 30, m.lubang), ...punggung(p)]), cawan: gabung(m.cawan), sinar: gabung(m.led) } };
  }
  if (jenis === 'folding') {
    const s = new THREE.Shape(), a = p / 2, r = 4;
    s.moveTo(-a, 6); s.lineTo(a, 6); s.lineTo(a, 46 - r); s.absarc(a - r, 46 - r, r, 0, Math.PI / 2); s.lineTo(-a + r, 46); s.absarc(-a + r, 46 - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, 6);
    const atas = new THREE.ExtrudeGeometry(s, { depth: 24, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelOffset: -1, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -12);
    const engsel = [-1, 1].map((k) => balok(k * (p / 2 - 15), 47, 0, 12, 5, 7));
    const m = deretMata(w, p, 24, 7, 12);
    const bulat = new THREE.CylinderGeometry(13, 13, p - 1.6, 36, 1, false, 0, Math.PI).rotateZ(Math.PI / 2); // punggung bulat ke arah plafon
    const cek = new THREE.Box3().setFromBufferAttribute(bulat.attributes.position); if (cek.max.y > 1) bulat.rotateX(Math.PI);
    return { diam: { badan: gabung([atas, ...engsel, ...punggung(p)]) }, kepala: { badan: gabung([bulat, badanBerlubang(p, 26, -0.6, 24, m.lubang)]), cawan: gabung(m.cawan), sinar: gabung(m.led) } };
  }
  const bodi = putar([[0, -12], [19.4, -12], [21, -11.5], [22, -10], [22, 96.6], [21.6, 97.7], [20.8, 98], [20.2, 97.6], [19.6, 95], [18.4, 73]]);
  return {
    diam: { badan: gabung([balok(0, 18, 0, p, 24, 26, 1.2), tabung(0, 42, 0, 5.6, 26), ...punggung(p)]) },
    kepala: { badan: gabung([bodi]), cawan: gabung([putar([[7, 62], [11, 65], [15, 70], [18.5, 76]])]), sinar: gabung([putar([[0, 70], [5, 69.4], [9, 67.6], [11.4, 65.4]])]) },
  };
}

function profilRel() { // penampang 25 x 6 mm: dinding luar, dua alur, panel tengah
  const s = new THREE.Shape(), kanan = [[12.5, 0], [12.5, 5.7], [12.2, 6], [10.2, 6], [9.9, 5.7], [9.9, 4.8], [9.1, 4.8], [9.1, 5.4], [8.7, 5.4], [8.7, 2], [6.9, 2], [6.9, 3.9], [6.5, 4.2]];
  s.moveTo(-12.5, 0); kanan.forEach(([x, y]) => s.lineTo(x, y)); kanan.slice(1).reverse().forEach(([x, y]) => s.lineTo(-x, y)); s.lineTo(-12.5, 0); return s;
}
const kaki = (x, z, arahX) => [-1, 1].map((k) => (arahX ? balok(x, 3.1, k * 8.2, 11, 3.8, 4.4, 1) : balok(k * 8.2, 3.1, z, 4.4, 3.8, 11, 1)));

export function buatPabrik() {
  const simpan = new Map(), ambil = (k, f) => { if (!simpan.has(k)) simpan.set(k, f()); return simpan.get(k); };
  return {
    lampu: (tipe) => ambil(tipe, () => bagianLampu(tipe)),
    rel: () => ambil('rel', () => ({
      badan: gabung([new THREE.ExtrudeGeometry(profilRel(), { depth: REL, bevelEnabled: false }).translate(0, 0, -REL / 2).rotateY(Math.PI / 2)]),
      tembaga: gabung([-1, 1].flatMap((k) => [-1, 1].map((e) => balok(e * (REL / 2 - 3), 2.4, k * 7.8, 6.4, 0.9, 1.2)))), // di foto tembaganya hanya terlihat di ujung rel
    })),
    psu: (tipe) => ambil(tipe, () => {
      const p = PSU[tipe].p;
      return { badan: gabung([badanBerlubang(p, 26, 6, 30, []), ...punggung(p)]), lubang: gabung([balok(-p / 2, 18, 0, 0.8, 10, 10)]) };
    }),
    /** arah: daftar arah kaki di bidang connector, [x, z]. V90 memakai dua pelat. */
    con: (jenis, arah) => ambil('con' + jenis + arah.join('|'), () => {
      const g = jenis === 'P' ? [balok(0, 3, 0, 26, 6, 21, 0.8), balok(0, 2.95, 0, 21, 5.9, 26, 0.8)] : [balok(0, 3, 0, 26, 6, 26, 0.8)];
      for (const [x, z] of arah) g.push(...kaki(x * 17.5, z * 17.5, !!x));
      return gabung(g);
    }),
    pelatDinding: () => ambil('pelat', () => gabung([balok(6.5, 3, 0, 13, 6, 26, 0.8), ...kaki(17.5, 0, true)])),
  };
}
