export const REL = 1000;
export const BADAN = 26;              // badan connector di antara dua rel
export const LANGKAH = REL + BADAN;   // jarak antar titik sambung
export const BATAS = 200;             // watt terbesar satu power supply

export const LAMPU = {
  'tr-flood-10': { nama: 'Floodlight 10', p: 315, w: 10, jenis: 'flood' },
  'tr-flood-20': { nama: 'Floodlight 20', p: 615, w: 20, jenis: 'flood' },
  'tr-grille-12': { nama: 'Grille 12', p: 230, w: 12, jenis: 'grille' },
  'tr-grille-24': { nama: 'Grille 24', p: 445, w: 24, jenis: 'grille' },
  'tr-folding-6': { nama: 'Folding Grille 6', p: 122, w: 6, jenis: 'folding' },
  'tr-folding-12': { nama: 'Folding Grille 12', p: 230, w: 12, jenis: 'folding' },
  'tr-spot-9': { nama: 'Spotlight', p: 115, w: 9, jenis: 'spot' },
};
export const PSU = { 'tr-ps-100': { nama: 'Power Supply 100', p: 210, w: 100 }, 'tr-ps-200': { nama: 'Power Supply 200', p: 230, w: 200 } };
export const CON = { I: 'tr-con-i', L: 'tr-con-l', T: 'tr-con-t', P: 'tr-con-plus', V: 'tr-con-v90' };
export const NAMA_CON = { I: 'I Connector', L: 'L Connector', T: 'T Connector', P: 'Plus Connector', V: 'V90 Connector' };

export const BENTUK = {
  garis: { nama: 'Garis', sisi: ['Panjang'], awal: [2] },
  l: { nama: 'L', sisi: ['Sisi A', 'Sisi B'], awal: [2, 1] },
  u: { nama: 'U', sisi: ['Kaki A', 'Alas', 'Kaki B'], awal: [1, 2, 1] },
  kotak: { nama: 'Kotak', sisi: ['Panjang', 'Lebar'], awal: [2, 1] },
  t: { nama: 'T', sisi: ['Kiri', 'Kanan', 'Tengah'], awal: [1, 1, 1] },
  plus: { nama: 'Plus', sisi: ['Kiri', 'Kanan', 'Atas', 'Bawah'], awal: [1, 1, 1, 1] },
  dinding: { nama: 'Turun ke dinding', sisi: ['Di plafon', 'Di dinding'], awal: [2, 1] },
};

export const m = (mm, desimal = 1) => (mm / 1000).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: desimal }) + ' m';
const salin = (s) => structuredClone(s);
const kunci = (p) => p.join(',');

/** Rangka dalam satuan kisi: [x, y, turun]. Urutan rel mengikuti jalur, supaya pemisahan mudah dijelaskan. */
export function rangka(bentuk, sisi) {
  const rel = [];
  const jalan = (dari, arah, n, no) => {
    let p = dari;
    for (let i = 0; i < n; i++) { const q = [p[0] + arah[0], p[1] + arah[1], p[2] + arah[2]]; rel.push({ a: p, b: q, sisi: no }); p = q; }
    return p;
  };
  const O = [0, 0, 0], X = [1, 0, 0], Y = [0, 1, 0], x = [-1, 0, 0], y = [0, -1, 0], D = [0, 0, 1];
  const [a, b, c, d] = sisi;
  if (bentuk === 'bebas') sisi.forEach(([p, q]) => rel.push({ a: p, b: q, sisi: 0 }));
  if (bentuk === 'garis') jalan(O, X, a, 0);
  if (bentuk === 'l') jalan(jalan(O, X, a, 0), Y, b, 1);
  if (bentuk === 'u') jalan(jalan(jalan([0, a, 0], y, a, 0), X, b, 1), Y, c, 2);
  if (bentuk === 'kotak') jalan(jalan(jalan(jalan(O, X, a, 0), Y, b, 1), x, a, 0), y, b, 1);
  if (bentuk === 't') { jalan([-a, 0, 0], X, a, 0); jalan(O, X, b, 1); jalan(O, Y, c, 2); }
  if (bentuk === 'plus') { jalan([-a, 0, 0], X, a, 0); jalan(O, X, b, 1); jalan([0, -c, 0], Y, c, 2); jalan(O, Y, d, 3); }
  if (bentuk === 'dinding') jalan(jalan([a, 0, 0], x, a, 0), D, b, 1);
  const peta = new Map();
  rel.forEach((r, i) => [r.a, r.b].forEach((p, u) => { const k = kunci(p); if (!peta.has(k)) peta.set(k, { k, g: p, rel: [] }); peta.get(k).rel.push([i, u]); }));
  const titik = [...peta.values()].filter((t) => t.rel.length > 1).map((t) => {
    const arah = t.rel.map(([i]) => rel[i].b.map((v, n) => v - rel[i].a[n]));
    const sejajar = arah[0].every((v, n) => Math.abs(v) === Math.abs(arah[1][n]));
    const turun = arah.some((v) => v[2]) && !sejajar;
    return { ...t, jenis: t.rel.length === 4 ? 'P' : t.rel.length === 3 ? 'T' : turun ? 'V' : sejajar ? 'I' : 'L' };
  });
  return { rel, titik };
}

/** Arah dinding tempat rel turun, dibaca dari rel plafon yang bertemu rel turun. null bila tidak ada. */
function arahDinding(rel) {
  for (const v of rel) if (v.a[2] !== v.b[2] && Math.min(v.a[2], v.b[2]) === 0) {
    const n = v.a[2] ? v.b : v.a, k = kunci(n), r = rel.find((q) => q.a[2] === q.b[2] && (kunci(q.a) === k || kunci(q.b) === k));
    if (r) { const l = kunci(r.a) === k ? r.b : r.a; return { g: n, arah: [n[0] - l[0], n[1] - l[1], 0] }; }
  }
  return null;
}
const putarTitik = ([x, y, d], k) => { for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [x, y, d]; };

/** Kotak pembatas di plafon (mm, termasuk separuh lebar rel) dan panjang yang turun di dinding. */
function batas(bentuk, sisi, putar) {
  const { rel, titik } = rangka(bentuk, sisi);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, turun = 0;
  for (const r of rel) {
    const a = putarTitik(r.a, putar), b = putarTitik(r.b, putar);
    if (r.a[2] !== r.b[2]) { turun = Math.max(turun, Math.max(r.a[2], r.b[2]) * LANGKAH - BADAN / 2); continue; }
    const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
    for (const [p, s] of [[a, 1], [b, -1]]) {
      const px = p[0] * LANGKAH + dx * s * BADAN / 2, py = p[1] * LANGKAH + dy * s * BADAN / 2;
      x0 = Math.min(x0, px - Math.abs(dy) * 13); x1 = Math.max(x1, px + Math.abs(dy) * 13);
      y0 = Math.min(y0, py - Math.abs(dx) * 13); y1 = Math.max(y1, py + Math.abs(dx) * 13);
    }
  }
  const d = arahDinding(rel); let dinding = null;
  if (d) { // titik V90 menyentuh dinding
    const p = putarTitik(d.g, putar).map((v) => v * LANGKAH), arah = dinding = putarTitik(d.arah, putar);
    x0 = Math.min(x0, p[0] + Math.min(0, arah[0]) * 13); x1 = Math.max(x1, p[0] + Math.max(0, arah[0]) * 13);
    y0 = Math.min(y0, p[1] + Math.min(0, arah[1]) * 13); y1 = Math.max(y1, p[1] + Math.max(0, arah[1]) * 13);
  }
  return { dinding, x0, x1, y0, y1, lx: x1 - x0, ly: y1 - y0, turun, rel, titik };
}

/** Apakah bentuk dan ukuran ini muat di plafon? Bila tidak, sebutkan alasannya. */
export function cekMuat(bentuk, sisi, putar, ruang) {
  const b = batas(bentuk, sisi, putar);
  if (b.lx > ruang.L) return { ok: false, alasan: `Butuh ${m(b.lx, 2)}, panjang plafon Anda ${m(ruang.L, 2)}.` };
  if (b.ly > ruang.W) return { ok: false, alasan: `Butuh ${m(b.ly, 2)}, lebar plafon Anda ${m(ruang.W, 2)}.` };
  if (b.turun > ruang.H) return { ok: false, alasan: `Butuh ${m(b.turun, 2)} ke bawah, tinggi dinding Anda ${m(ruang.H, 2)}.` };
  return { ok: true };
}
/** Letak nyata semua rel dan titik sambung di ruang. Titik nol di tengah plafon; x ke kanan, y ke bawah denah, turun = d. */
export function susun(s) {
  const b = batas(s.bentuk, s.sisi, s.putar);
  const { L, W } = s.ruang;
  let ox = s.pos.x - (b.x0 + b.x1) / 2, oy = s.pos.y - (b.y0 + b.y1) / 2;
  const jepit = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  ox = jepit(ox, -L / 2 - b.x0, L / 2 - b.x1); oy = jepit(oy, -W / 2 - b.y0, W / 2 - b.y1);
  const dinding = b.dinding; // titik V90 selalu di pertemuan plafon dan dinding
  if (dinding?.[0]) ox = dinding[0] < 0 ? -L / 2 - b.x0 : L / 2 - b.x1;
  if (dinding?.[1]) oy = dinding[1] < 0 ? -W / 2 - b.y0 : W / 2 - b.y1;
  const nyata = (g) => { const p = putarTitik(g, s.putar); return [p[0] * LANGKAH + ox, p[1] * LANGKAH + oy, p[2] * LANGKAH]; };
  const rel = b.rel.map((r, i) => {
    const a = nyata(r.a), z = nyata(r.b);
    const u = a.map((v, n) => Math.round((z[n] - v) / LANGKAH));
    return { i, sisi: r.sisi, u, p: a.map((v, n) => v + u[n] * BADAN / 2), dinding: u[2] ? dinding : null };
  });
  const titik = b.titik.map((t) => ({ ...t, p: nyata(t.g) }));
  const kotak = { x0: b.x0 + ox, x1: b.x1 + ox, y0: b.y0 + oy, y1: b.y1 + oy };
  return { rel, titik, kotak, lx: b.lx, ly: b.ly, dinding, turun: b.turun, asal: { x: ox, y: oy }, pos: { x: (kotak.x0 + kotak.x1) / 2, y: (kotak.y0 + kotak.y1) / 2 },
    jarak: { kiri: kotak.x0 + L / 2, kanan: L / 2 - kotak.x1, atas: kotak.y0 + W / 2, bawah: W / 2 - kotak.y1 } };
}

const isiRel = (s, i, kecuali = null) => [
  ...s.lampu.filter((l) => l.rel === i && l !== kecuali).map((l) => ({ ref: l, p: LAMPU[l.tipe].p, pos: l.pos })),
  ...s.psu.filter((q) => q.rel === i && q !== kecuali).map((q) => ({ ref: q, p: PSU[q.tipe].p, pos: q.pos })),
].sort((a, b) => a.pos - b.pos);
const sisa = (isi) => REL - isi.reduce((t, x) => t + x.p, 0);
export const sisaRel = (s, i) => sisa(isiRel(s, i));
export const sisaTotal = (s, n) => { let t = 0; for (let i = 0; i < n; i++) t += sisaRel(s, i); return t; };

/** Letak terdekat dengan `mau` yang masih kosong; null bila tidak ada celah selebar p. */
function celah(isi, p, mau) {
  let kiri = 0, baik = null;
  for (const x of [...isi, { pos: REL + 0, p: 0 }]) {
    const kanan = x.pos - x.p / 2;
    if (kanan - kiri >= p - 0.01) { const q = Math.min(kanan - p / 2, Math.max(kiri + p / 2, mau)); if (baik === null || Math.abs(q - mau) < Math.abs(baik - mau)) baik = q; }
    kiri = x.pos + x.p / 2;
  }
  return baik;
}
/** Selipkan benda; tetangganya digeser bila celahnya kurang tetapi total sisanya cukup. */
function selip(s, i, benda, p, mau) {
  const isi = isiRel(s, i, benda);
  const q = celah(isi, p, mau);
  if (q !== null) { benda.rel = i; benda.pos = q; return true; }
  if (sisa(isi) < p - 0.01) return false;
  const deret = [...isi, { ref: benda, p, pos: mau }].sort((a, b) => a.pos - b.pos);
  let x = 0;
  for (const d of deret) { d.pos = Math.max(d.pos, x + d.p / 2); x = d.pos + d.p / 2; }
  x = REL;
  for (const d of deret.slice().reverse()) { d.pos = Math.min(d.pos, x - d.p / 2); x = d.pos - d.p / 2; }
  benda.rel = i;
  deret.forEach((d) => { d.ref.pos = d.pos; });
  return true;
}
/** Bagi jarak sama rata. Power supply tetap merapat ke ujungnya. */
function ratakan(s, i) {
  const isi = isiRel(s, i);
  if (isi.some((x) => x.ref.tangan)) return;
  let lo = 0, hi = REL;
  const lampu = isi.filter((x) => !(x.ref.tipe in PSU));
  for (const x of isi) if (x.ref.tipe in PSU) {
    if (x.ref.pos <= REL / 2) { x.ref.pos = x.p / 2; lo = x.p; } else { x.ref.pos = REL - x.p / 2; hi = REL - x.p; }
  }
  const jeda = (hi - lo - lampu.reduce((t, x) => t + x.p, 0)) / (lampu.length + 1);
  let x = lo;
  for (const d of lampu) { x += jeda; d.ref.pos = x + d.p / 2; x += d.p; }
}

const wattRel = (s, n) => { const w = Array(n).fill(0); s.lampu.forEach((l) => { w[l.rel] += LAMPU[l.tipe].w; }); return w; };
export const totalWatt = (s) => s.lampu.reduce((t, l) => t + LAMPU[l.tipe].w, 0);
export const psuUntuk = (w) => (w <= 100 ? 'tr-ps-100' : 'tr-ps-200');

/** Kelompok rel yang masih tersambung bila connector di titik `putus` tidak dipasang. */
function jalur(n, titik, putus) {
  const induk = Array.from({ length: n }, (_, i) => i);
  const akar = (i) => { while (induk[i] !== i) i = induk[i] = induk[induk[i]]; return i; };
  for (const t of titik) if (!putus.includes(t.k)) for (let k = 1; k < t.rel.length; k++) induk[akar(t.rel[k][0])] = akar(t.rel[0][0]);
  const peta = new Map();
  for (let i = 0; i < n; i++) { const r = akar(i); if (!peta.has(r)) peta.set(r, []); peta.get(r).push(i); }
  return [...peta.values()];
}
/** Penilai cara memisah: fungsi(daftar nomor titik) -> skor, atau -1 bila melanggar aturan. Dipakai ribuan kali, jadi tanpa alokasi. */
function penilai(n, titik, w, kosong) {
  const induk = new Int16Array(n), berat = new Int32Array(n), lega = new Int32Array(n), putus = new Uint8Array(titik.length);
  const akar = (i) => { while (induk[i] !== i) i = induk[i] = induk[induk[i]]; return i; };
  return (no) => {
    putus.fill(0); for (const i of no) putus[i] = 1;
    for (let i = 0; i < n; i++) { induk[i] = i; berat[i] = 0; lega[i] = 0; }
    let bukanI = 0;
    titik.forEach((t, x) => { if (putus[x]) { if (t.jenis !== 'I') bukanI++; } else for (let k = 1; k < t.rel.length; k++) induk[akar(t.rel[k][0])] = akar(t.rel[0][0]); });
    for (let i = 0; i < n; i++) { const r = akar(i); berat[r] += w[i]; if (kosong[i] > lega[r]) lega[r] = kosong[i]; }
    let nyala = 0, mati = 0, dua = 0, besar = 0, kecil = 1e9;
    for (let i = 0; i < n; i++) if (induk[i] === i) {
      const b = berat[i]; if (!b) { mati++; continue; }
      if (b > BATAS || lega[i] < (b <= 100 ? 210 : 230)) return -1;
      nyala++; if (b > 100) dua++; if (b > besar) besar = b; if (b < kecil) kecil = b;
    }
    return nyala * 1e6 + mati * 1e5 + dua * 1e4 + bukanI * 400 + (besar - kecil);
  };
}
/** Jalur paling sedikit: tiap rangkaian terpisah dihitung sendiri. */
const perluJalur = (n, titik, w) => jalur(n, titik, []).reduce((t, b) => t + Math.max(1, Math.ceil(b.reduce((a, i) => a + w[i], 0) / BATAS)), 0);
function cariPutus(titik, n, w, kosong) {
  const perlu = perluJalur(n, titik, w), awalnya = jalur(n, titik, []).length;
  const nilai = penilai(n, titik, w, kosong), N = titik.length;
  let banyak = 1;
  for (let k = 1; k <= N; k++) {
    banyak = banyak * (N - k + 1) / k;
    if (banyak > 1500) break;
    if (k * 3 + awalnya < perlu) continue;
    let baik = null, skor = Infinity;
    const isi = [];
    const pilih = (mulai) => {
      if (isi.length === k) { const v = nilai(isi); if (v >= 0 && v < skor) { skor = v; baik = [...isi]; } return; }
      for (let i = mulai; i <= N - (k - isi.length); i++) { isi.push(i); pilih(i + 1); isi.pop(); }
    };
    pilih(0);
    if (baik) return baik.map((i) => titik[i].k);
  }
  const tetangga = Array.from({ length: n }, () => []);
  titik.forEach((t) => t.rel.forEach(([i]) => t.rel.forEach(([j]) => { if (i !== j) tetangga[i].push(j); })));
  let baik = null, skor = Infinity;
  for (let benih = 0; benih < Math.min(n, 24); benih++) {
    const milik = Array(n).fill(-1);
    for (let u = 0, no = 0; u < n; u++) {
      const mulai = (benih + u) % n; if (milik[mulai] >= 0) continue;
      let jumlah = 0; const antre = [mulai];
      while (antre.length) { const i = antre.shift(); if (milik[i] >= 0 || jumlah + w[i] > BATAS) continue; milik[i] = no; jumlah += w[i]; antre.push(...tetangga[i]); }
      if (milik[mulai] < 0) return null; // satu rel saja sudah lewat batas
      no++;
    }
    let putus = titik.map((t, x) => (t.rel.some(([i]) => milik[i] !== milik[t.rel[0][0]]) ? x : -1)).filter((x) => x >= 0), v = nilai(putus);
    for (const x of [...putus]) { const c = putus.filter((y) => y !== x), z = nilai(c); if (z >= 0 && (v < 0 || z < v)) { putus = c; v = z; } }
    if (v >= 0 && v < skor) { skor = v; baik = putus; }
  }
  return baik && baik.map((i) => titik[i].k);
}

/** Pasang power supply dan titik pemisah. Mengubah s. Mengembalikan {ok, alasan}. */
export function listrik(s) {
  const { rel, titik } = rangka(s.bentuk, s.sisi);
  const n = rel.length, w = wattRel(s, n), total = totalWatt(s);
  s.putus = s.putus.filter((k) => titik.some((t) => t.k === k));
  if (total <= BATAS) { s.putus = []; s.putusTangan = false; }
  const kosong = Array.from({ length: n }, (_, i) => REL - s.lampu.reduce((t, l) => t + (l.rel === i ? LAMPU[l.tipe].p : 0), 0));
  if (total > BATAS) {
    const v = penilai(n, titik, w, kosong)(s.putus.map((k) => titik.findIndex((t) => t.k === k)));
    const cukup = !s.putus.length || jalur(n, titik, s.putus).length <= perluJalur(n, titik, w);
    if (v < 0 || (!s.putusTangan && !cukup)) {
      const baru = cariPutus(titik, n, w, kosong);
      if (!baru) return { ok: false, alasan: 'Power supply tidak punya tempat lagi. Hapus satu lampu atau tambah 1 meter track.' };
      s.putus = baru; s.putusTangan = false;
    }
  }
  const bagian = jalur(n, titik, s.putus);
  const lama = s.psu; s.psu = [];
  const ujungBebas = (i) => [0, 1].find((u) => !titik.some((t) => t.rel.some((r) => r[0] === i && r[1] === u)));
  for (const b of bagian) {
    const watt = b.reduce((t, i) => t + w[i], 0);
    if (!watt && bagian.length > 1) continue; // jalur tanpa lampu tidak perlu power supply
    const tipe = psuUntuk(watt), p = PSU[tipe].p;
    const dulu = lama.find((q) => b.includes(q.rel));
    const q = { tipe, rel: 0, pos: 0, tangan: dulu?.tangan || false };
    let jadi = false;
    if (dulu) { // tetap di tempatnya, bergeser sedikit bila ukurannya berubah
      const c = celah(isiRel(s, dulu.rel), p, dulu.pos);
      if (c !== null && Math.abs(c - dulu.pos) < 60) { q.rel = dulu.rel; q.pos = c; jadi = true; }
    }
    if (!jadi) {
      const urut = [...b].sort((x, y) => (ujungBebas(x) === undefined) - (ujungBebas(y) === undefined) || x - y);
      const mau = (i) => (ujungBebas(i) === 1 ? REL : 0);
      for (const i of urut) { const c = celah(isiRel(s, i), p, mau(i)); if (c !== null) { q.rel = i; q.pos = c; jadi = true; break; } }
      if (!jadi) for (const i of urut) if (selip(s, i, q, p, mau(i))) { jadi = true; break; }
    }
    if (!jadi) return { ok: false, alasan: `${PSU[tipe].nama} butuh ${p} mm dan tidak punya tempat. Hapus satu lampu atau tambah 1 meter track.` };
    s.psu.push(q);
  }
  return { ok: true };
}

/** Jalur dengan huruf, watt, power supply, dan arah listrik per rel (untuk gambar aliran). */
export function rincianJalur(s) {
  const { rel, titik } = rangka(s.bentuk, s.sisi);
  const w = wattRel(s, rel.length);
  return jalur(rel.length, titik, s.putus).sort((a, b) => a[0] - b[0]).map((b, no) => {
    const psu = s.psu.find((q) => b.includes(q.rel)) || null;
    const aliran = {};
    if (psu) { // jarak listrik dari power supply ke tiap ujung rel
      aliran[psu.rel] = { asal: psu.pos, jarak: 0 };
      const antre = [psu.rel];
      while (antre.length) {
        antre.sort((x, y) => aliran[x].jarak - aliran[y].jarak);
        const i = antre.shift();
        for (const t of titik) if (!s.putus.includes(t.k)) {
          const di = t.rel.find((r) => r[0] === i); if (!di) continue;
          const j0 = aliran[i].jarak + Math.abs((di[1] ? REL : 0) - aliran[i].asal) + BADAN;
          for (const [k, u] of t.rel) if (!(k in aliran) || j0 < aliran[k].jarak - 1) if (k !== i) { aliran[k] = { asal: u ? REL : 0, jarak: j0 }; antre.push(k); }
        }
      }
    }
    return { huruf: String.fromCharCode(65 + no), rel: b, w: b.reduce((t, i) => t + w[i], 0), psu, aliran };
  });
}

let nomor = 1;
const urutan = (s) => { nomor = Math.max(nomor, ...s.lampu.map((l) => l.id + 1), 1); };

export function tambah(s0, tipe, rel = null, pos = null) {
  const L = LAMPU[tipe];
  const s = salin(s0); urutan(s);
  const n = rangka(s.bentuk, s.sisi).rel.length;
  const buat = () => ({ id: nomor++, tipe, rel: 0, pos: 0, arah: 0, miring: L.jenis === 'spot' ? 25 : L.jenis === 'folding' ? 20 : 0, tangan: rel !== null });
  if (rel !== null) {
    const l = buat();
    if (sisaRel(s, rel) < L.p) return { ok: false, s: s0, alasan: `Sisa track ini ${Math.floor(sisaRel(s, rel))} mm. ${L.nama} butuh ${L.p} mm.` };
    selip(s, rel, l, L.p, pos); s.lampu.push(l);
    const h = listrik(s);
    return h.ok ? { ok: true, s, id: l.id } : { ok: false, s: s0, alasan: h.alasan };
  }
  const urut = Array.from({ length: n }, (_, i) => i).filter((i) => sisaRel(s, i) >= L.p).sort((a, b) => sisaRel(s, b) - sisaRel(s, a) || a - b);
  let alasan = `Tidak ada track dengan sisa ${L.p} mm. Tambah 1 meter track atau pilih lampu yang lebih pendek.`;
  for (const i of urut) {
    const c = salin(s), l = buat();
    selip(c, i, l, L.p, REL * 0.6); c.lampu.push(l);
    const h = listrik(c);
    if (h.ok) { for (let k = 0; k < n; k++) ratakan(c, k); return { ok: true, s: c, id: l.id }; }
    alasan = h.alasan;
  }
  const c = salin(s); c.psu = [];
  for (const i of Array.from({ length: n }, (_, k) => k)) {
    const d = salin(c), l = buat();
    if (!selip(d, i, l, L.p, REL * 0.6)) continue;
    d.lampu.push(l);
    if (listrik(d).ok) { for (let k = 0; k < n; k++) ratakan(d, k); return { ok: true, s: d, id: l.id }; }
  }
  return { ok: false, s: s0, alasan };
}
export function hapus(s0, id) {
  const s = salin(s0); s.lampu = s.lampu.filter((l) => l.id !== id); listrik(s);
  return { ok: true, s };
}
export function kurangi(s0, tipe) {
  const l = [...s0.lampu].reverse().find((x) => x.tipe === tipe);
  return l ? hapus(s0, l.id) : { ok: false, s: s0, alasan: 'Lampu ini belum terpasang.' };
}
export function geser(s0, id, rel, pos) {
  const s = salin(s0), l = s.lampu.find((x) => x.id === id), p = LAMPU[l.tipe].p;
  const c = celah(isiRel(s, rel, l), p, pos);
  if (c === null) return { ok: false, s: s0, alasan: `Tidak ada celah ${p} mm di track ini.` };
  l.rel = rel; l.pos = c; l.tangan = true;
  const h = listrik(s);
  return h.ok ? { ok: true, s } : { ok: false, s: s0, alasan: h.alasan };
}
export function geserPsu(s0, no, rel, pos) {
  const s = salin(s0), q = s.psu[no], p = PSU[q.tipe].p;
  const jl = rincianJalur(s0).find((j) => j.rel.includes(q.rel));
  if (!jl.rel.includes(rel)) return { ok: false, s: s0, alasan: 'Power supply harus tetap di jalurnya sendiri.' };
  const c = celah(isiRel(s, rel, q), p, pos);
  if (c === null) return { ok: false, s: s0, alasan: `Tidak ada celah ${p} mm di track ini.` };
  q.rel = rel; q.pos = c; q.tangan = true;
  return { ok: true, s };
}
/** Pindahkan titik pemisah ke titik sambung lain. */
export function pindahPutus(s0, dari, ke) {
  const s = salin(s0);
  if (s.putus.includes(ke)) return { ok: false, s: s0, alasan: 'Titik itu sudah menjadi pemisah.' };
  const { rel, titik } = rangka(s.bentuk, s.sisi);
  const putus = s.putus.map((k) => (k === dari ? ke : k));
  const w = wattRel(s, rel.length);
  const lebih = jalur(rel.length, titik, putus).map((b) => b.reduce((t, i) => t + w[i], 0)).find((x) => x > BATAS);
  if (lebih) return { ok: false, s: s0, alasan: `Satu jalur menjadi ${lebih}W. Batas satu power supply ${BATAS}W.` };
  s.putus = putus; s.putusTangan = true;
  const h = listrik(s);
  if (!h.ok || !s.putus.includes(ke)) return { ok: false, s: s0, alasan: 'Power supply tidak punya tempat bila dipisah di titik itu.' };
  return { ok: true, s };
}
/** Titik sambung berikutnya di arah itu yang sah menjadi pemisah. */
export function geserPutus(s0, dari, arah) {
  const titik = [...susun(s0).titik].sort((a, b) => Math.round(a.p[0] - b.p[0]) || a.p[1] - b.p[1] || a.p[2] - b.p[2]);
  let alasan = 'Sudah di sambungan paling ujung.';
  for (let i = titik.findIndex((t) => t.k === dari) + arah; titik[i]; i += arah) { const h = pindahPutus(s0, dari, titik[i].k); if (h.ok) return h; alasan = h.alasan; }
  return { ok: false, s: s0, alasan };
}

const namaRuas = (e) => [kunci(e[0]), kunci(e[1])].sort().join('|');
const TIDAK_DINDING = 'Track di dinding hanya bisa menyambung lurus dari ujung track di plafon.';
/** Apakah susunan ruas ini bisa dirakit dan muat? */
export function cekSusunan(sisi, ruang) {
  if (new Set(sisi.map(namaRuas)).size < sisi.length) return { ok: false, alasan: 'Sudah ada track di situ.' };
  const { rel, titik } = rangka('bebas', sisi), tegak = rel.filter((r) => r.a[2] !== r.b[2]);
  if (tegak.length) {
    const d = arahDinding(rel); if (!d) return { ok: false, alasan: TIDAK_DINDING };
    const s = d.arah[0] ? 0 : 1, m = d.arah[s];
    for (const r of rel) for (const p of [r.a, r.b]) if (p[s] * m > d.g[s] * m) return { ok: false, alasan: 'Sisi ini sudah menempel di dinding.' };
    for (const r of tegak) {
      const [atas] = [r.a, r.b].sort((x, y) => x[2] - y[2]); if (atas[s] !== d.g[s]) return { ok: false, alasan: TIDAK_DINDING };
      const t = titik.find((q) => q.k === kunci(atas)); if (!t || t.rel.length !== 2) return { ok: false, alasan: TIDAK_DINDING };
      if (!atas[2]) { const l = rel[t.rel.find(([i]) => rel[i] !== r)[0]]; if (l.a[2] !== l.b[2] || l.a[s] === l.b[s]) return { ok: false, alasan: TIDAK_DINDING }; }
    }
  }
  return cekMuat('bebas', sisi, 0, ruang);
}
/** Pasang susunan baru. asalRel[i] = nomor lama rel i (atau -1 bila baru). Rakitan tidak bergeser kecuali terdorong dinding. */
function gantiSusunan(s0, sisi, asalRel, ruang = s0.ruang) {
  const s = salin(s0), a = susun(s0).asal, baru = new Map(asalRel.map((l, i) => [l, i]));
  Object.assign(s, { bentuk: 'bebas', sisi: salin(sisi), putar: 0, ruang: { ...ruang } });
  const lepas = s.lampu.filter((l) => !baru.has(l.rel));
  for (const k of ['lampu', 'psu']) { s[k] = s[k].filter((l) => baru.has(l.rel)); s[k].forEach((l) => { l.rel = baru.get(l.rel); }); }
  const b = batas('bebas', sisi, 0); s.pos = { x: a.x + (b.x0 + b.x1) / 2, y: a.y + (b.y0 + b.y1) / 2 }; s.pos = susun(s).pos;
  const h = listrik(s);
  return h.ok ? { ok: true, s, terlepas: lepas } : { ok: false, s: s0, alasan: h.alasan };
}
const urutRel = (n) => Array.from({ length: n }, (_, i) => i);
export function tambahTrack(s0, ruas) {
  const sisi = [...s0.sisi, ruas], c = cekSusunan(sisi, s0.ruang);
  return c.ok ? gantiSusunan(s0, sisi, [...urutRel(s0.sisi.length), -1]) : { ok: false, s: s0, alasan: c.alasan };
}
/** Rel dipindah bersama lampunya. */
export function pindahTrack(s0, i, ruas) {
  const sisi = s0.sisi.map((e, k) => (k === i ? ruas : e)), c = cekSusunan(sisi, s0.ruang);
  return c.ok ? gantiSusunan(s0, sisi, urutRel(sisi.length)) : { ok: false, s: s0, alasan: c.alasan };
}
/** Buang rel dinding yang tidak lagi tergantung pada rel plafon. */
function tanpaYatim(daftar) {
  for (;;) {
    const d = daftar.filter(({ e }) => { if (e[0][2] === e[1][2]) return true; const [atas] = [...e].sort((x, y) => x[2] - y[2]), k = kunci(atas); return daftar.some((q) => q.e !== e && (kunci(q.e[0]) === k || kunci(q.e[1]) === k)); });
    if (d.length === daftar.length) return d; daftar = d;
  }
}
export function hapusTrack(s0, i) {
  const d = tanpaYatim(s0.sisi.map((e, k) => ({ e, k })).filter((x) => x.k !== i));
  if (!d.length) return { ok: false, s: s0, alasan: 'Paling sedikit satu track.' };
  const h = gantiSusunan(s0, d.map((x) => x.e), d.map((x) => x.k));
  return h.ok ? { ...h, lepas: h.terlepas.length } : h;
}
/** Tempat track berikutnya yang menyambung ke rakitan. a, b, tengah dalam mm di denah; rel dinding digambar rebah ke luar. */
export function calonTrack(s) {
  const g = susun(s), { L, W } = s.ruang, { rel, titik } = rangka('bebas', s.sisi), ada = new Set(s.sisi.map(namaRuas)), hasil = [];
  const mm = (p) => [p[0] * LANGKAH + g.asal.x, p[1] * LANGKAH + g.asal.y], simpul = new Map();
  rel.forEach((r) => [[r.a, r.b], [r.b, r.a]].forEach(([p, q]) => { const k = kunci(p); if (!simpul.has(k)) simpul.set(k, { p, dari: [] }); simpul.get(k).dari.push(q); }));
  for (const { p, dari } of simpul.values()) {
    const ujung = dari.length === 1, arah = ujung && [p[0] - dari[0][0], p[1] - dari[0][1], p[2] - dari[0][2]];
    if (!p[2]) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const q = [p[0] + dx, p[1] + dy, 0], e = [p, q], k = namaRuas(e); if (ada.has(k)) continue;
      const a = mm(p), b = mm(q), tengah = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.abs(tengah[0]) > L / 2 || Math.abs(tengah[1]) > W / 2 || !cekSusunan([...s.sisi, e], s.ruang).ok) continue;
      ada.add(k); hasil.push({ e, a, b, tengah, lurus: ujung && arah[0] === dx && arah[1] === dy });
    }
    if (!ujung) continue;
    const e = [p, [p[0], p[1], p[2] + 1]], d = arah[2] ? g.dinding : arah; if (arah[2] < 0 || !cekSusunan([...s.sisi, e], s.ruang).ok) continue;
    const m = mm(p), i = d[0] ? 0 : 1, tepi = d[i] * (i ? W : L) / 2, titikDi = (t) => { const v = [...m]; v[i] = tepi + d[i] * t * LANGKAH; return v; };
    hasil.push({ e, a: titikDi(p[2]), b: titikDi(p[2] + 1), tengah: titikDi(p[2] || -0.17), dinding: true });
  }
  return hasil;
}
/** Tempat kosong terdekat dari satu titik di denah (mm); boleh terpisah dari rakitan. kecuali = nomor rel yang sedang dipindah. */
export function ruasDekat(s, x, y, kecuali = -1) {
  const { L, W } = s.ruang, a = susun(s).asal, gx = (x - a.x) / LANGKAH, gy = (y - a.y) / LANGKAH, fx = Math.floor(gx), fy = Math.floor(gy);
  if (Math.abs(x) > L / 2 || Math.abs(y) > W / 2) return { ok: false, luar: true, alasan: 'Letakkan track di dalam plafon.' };
  const lain = s.sisi.filter((_, i) => i !== kecuali), simpul = new Set(lain.flat().map(kunci)), mm = (p) => [p[0] * LANGKAH + a.x, p[1] * LANGKAH + a.y];
  const pilihan = [[[fx, fy, 0], [fx + 1, fy, 0]], [[fx, fy + 1, 0], [fx + 1, fy + 1, 0]], [[fx, fy, 0], [fx, fy + 1, 0]], [[fx + 1, fy, 0], [fx + 1, fy + 1, 0]]]
    .map((e, i) => ({ e, j: (i < 2 ? Math.abs(gy - e[0][1]) : Math.abs(gx - e[0][0])) - (e.some((p) => simpul.has(kunci(p))) ? 0.12 : 0) })).sort((p, q) => p.j - q.j);
  let alasan = null;
  for (const { e } of pilihan) {
    const p = mm(e[0]), q = mm(e[1]); if (Math.abs(p[0] + q[0]) / 2 > L / 2 || Math.abs(p[1] + q[1]) / 2 > W / 2) continue;
    const c = cekSusunan([...lain, e], s.ruang); if (c.ok) return { ok: true, e, a: p, b: q }; alasan ??= c.alasan;
  }
  return { ok: false, alasan: alasan || 'Track 1 meter tidak muat di situ.' };
}
/** Sambungan berikutnya untuk tombol tambah: lurus dari ujung dulu, lalu belok. */
export function sambung(s0) {
  const c = calonTrack(s0).filter((x) => !x.dinding), p = c.find((x) => x.lurus) || c[0];
  return p ? tambahTrack(s0, p.e) : { ok: false, s: s0, alasan: 'Plafon sudah penuh. Geser rakitan atau perbesar ukuran plafonnya.' };
}
export function ubahRuang(s0, ruang) {
  const s = salin(s0); s.ruang = { ...ruang };
  if (cekMuat(s.bentuk, s.sisi, s.putar, ruang).ok) { s.pos = susun(s).pos; return { ok: true, s, lepas: 0, susut: false }; }
  const semua = rangka(s0.bentuk, s0.sisi).rel.map((r, k) => ({ e: [r.a, r.b].map((p) => putarTitik(p, s0.putar)), k }));
  const muat = (d) => cekMuat('bebas', d.map((x) => x.e), 0, ruang).ok, putar = semua.map((x) => ({ ...x, e: x.e.map((p) => putarTitik(p, 1)) }));
  const kecilkan = (d) => {
    while (d.length && !muat(d)) {
      const b = batas('bebas', d.map((x) => x.e), 0), i = b.lx > ruang.L ? 0 : b.ly > ruang.W ? 1 : 2, v = d.map((x) => [Math.min(x.e[0][i], x.e[1][i]), Math.max(x.e[0][i], x.e[1][i])]);
      const lo = Math.min(...v.map((x) => x[0])), hi = Math.max(...v.map((x) => x[1])), kiri = v.filter((x) => x[0] === lo && x[1] > lo).length || 1e9, kanan = v.filter((x) => x[1] === hi && x[0] < hi).length || 1e9;
      d = tanpaYatim(d.filter((_, k) => (i < 2 && kiri < kanan ? v[k][0] !== lo : v[k][1] !== hi)));
    }
    return d.length ? d : [{ e: [[0, 0, 0], [1, 0, 0]], k: 0 }];
  };
  const d = muat(putar) ? putar : [kecilkan(semua), kecilkan(putar)].sort((a, b) => b.length - a.length)[0];
  const dasar = { ...salin(s0), lampu: [], psu: [], putus: [], putusTangan: false };
  let h = gantiSusunan(dasar, d.map((x) => x.e), d.map((x) => x.k), ruang), lepas = 0; if (!h.ok) return h;
  let c = h.s; const nomorBaru = new Map(d.map((x, i) => [x.k, i])); urutan(s0);
  for (const l of s0.lampu) {
    let q = nomorBaru.has(l.rel) ? tambah(c, l.tipe, nomorBaru.get(l.rel), l.pos) : { ok: false }; if (!q.ok) q = tambah(c, l.tipe);
    if (q.ok) { c = q.s; Object.assign(c.lampu.find((x) => x.id === q.id), { id: l.id, arah: l.arah, miring: l.miring, tangan: l.tangan }); } else lepas++;
  }
  return { ok: true, s: c, lepas, susut: d.length < semua.length };
}
export function pindah(s0, x, y) { const s = salin(s0); s.pos = { x, y }; s.pos = susun(s).pos; return { ok: true, s }; }

/** Isi rakitan dengan satu jenis lampu; dipakai uji. */
export function isiOtomatis(s0, tipe, perRel) {
  let s = salin(s0); s.lampu = []; s.psu = []; s.putus = []; s.putusTangan = false; listrik(s);
  const n = rangka(s.bentuk, s.sisi).rel.length;
  const sasaran = perRel === 'penuh' ? Infinity : Math.max(1, Math.round(n * perRel));
  for (let i = 0; i < sasaran && i < 400; i++) { const h = tambah(s, tipe); if (!h.ok) break; s = h.s; }
  return { ok: s.lampu.length > 0, s, alasan: 'Lampu ini tidak muat.' };
}

export function daftarBarang(s, harga) {
  const { rel, titik } = rangka(s.bentuk, s.sisi);
  const hit = {}, t = (id, n = 1) => { hit[id] = (hit[id] || 0) + n; };
  t('tr-rail', rel.length);
  for (const k of ['I', 'L', 'T', 'P', 'V']) { const n = titik.filter((x) => x.jenis === k && !s.putus.includes(x.k)).length; if (n) t(CON[k], n); }
  ['tr-ps-100', 'tr-ps-200'].forEach((k) => { const n = s.psu.filter((q) => q.tipe === k).length; if (n) t(k, n); });
  Object.keys(LAMPU).forEach((k) => { const n = s.lampu.filter((l) => l.tipe === k).length; if (n) t(k, n); });
  const baris = Object.entries(hit).map(([id, n]) => ({ id, n, harga: harga(id), jumlah: harga(id) * n }));
  return { baris, total: baris.reduce((a, b) => a + b.jumlah, 0) };
}

export const RUANG = {
  tamu: { nama: 'Ruang tamu', L: 5000, W: 4000, H: 2800 },
  makan: { nama: 'Ruang makan', L: 4000, W: 3400, H: 2800, lukisan: true },
  tidur: { nama: 'Kamar tidur', L: 4000, W: 3600, H: 2800 },
  dapur: { nama: 'Dapur', L: 3800, W: 3000, H: 2700 },
  toko: { nama: 'Toko', L: 8000, W: 5000, H: 3200 },
};
const ISI_AWAL = [['tr-grille-12', 3], ['tr-spot-9', 2]];
/** n rel lurus. isi: lampu contoh, supaya ruangannya sudah terang saat pertama dilihat. */
export function awal(jenis, n = 2, isi = ISI_AWAL) {
  const r = RUANG[jenis];
  let s = { ruang: { jenis, L: r.L, W: r.W, H: r.H }, bentuk: 'bebas', sisi: urutRel(n).map((i) => [[i, 0, 0], [i + 1, 0, 0]]), putar: 0, pos: { x: 0, y: 0 }, lampu: [], psu: [], putus: [], putusTangan: false };
  listrik(s);
  for (const [tipe, n] of isi) for (let i = 0; i < n; i++) { const h = tambah(s, tipe); if (h.ok) s = h.s; }
  const g = susun(s);
  s.lampu.forEach((l) => { if (LAMPU[l.tipe].jenis !== 'spot') return; if (r.lukisan) arahkanKeLukisan(s, l, g); else arahkanKeDinding(s, l, g); });
  return s;
}
/** Sorot lukisan di tengah dinding belakang, setinggi 1,7 m. */
function arahkanKeLukisan(s, l, g) {
  const r = g.rel[l.rel], x = r.p[0] + r.u[0] * l.pos, y = r.p[1] + r.u[1] * l.pos;
  const dx = Math.sign(x) * 200 - x, dy = -s.ruang.W / 2 - y;
  l.arah = (Math.round(Math.atan2(dx * -r.u[1] + dy * r.u[0], dx * r.u[0] + dy * r.u[1]) * 180 / Math.PI) + 360) % 360;
  l.miring = Math.min(75, Math.round(Math.atan2(Math.hypot(dx, dy), s.ruang.H - 1800) * 180 / Math.PI));
}
/** Sudut `arah` (derajat, 0 = searah rel) yang menghadap dinding terdekat. */
export function arahkanKeDinding(s, l, g = susun(s)) {
  const r = g.rel[l.rel]; if (r.u[2]) return;
  const x = r.p[0] + r.u[0] * l.pos, y = r.p[1] + r.u[1] * l.pos, { L, W } = s.ruang;
  const d = [[-1, 0, x + L / 2], [1, 0, L / 2 - x], [0, -1, y + W / 2], [0, 1, W / 2 - y]].sort((a, b) => a[2] - b[2])[0];
  const sejajar = d[0] * r.u[0] + d[1] * r.u[1], tegak = d[0] * -r.u[1] + d[1] * r.u[0];
  l.arah = (Math.round(Math.atan2(tegak, sejajar) * 180 / Math.PI) + 360) % 360; l.miring = 35;
}
