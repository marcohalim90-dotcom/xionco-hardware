import { api, rp, terbang, barang } from '../aset/keranjang.js';

const WARNA = [ // rona sama dengan app.js: diukur dari foto produk
  { id: 'silver', nama: 'Silver', rona: [0.95, 0.955, 0.96], dua: true, chip: 'linear-gradient(135deg,#f4f4f1,#acaba2 52%,#dcdbd5)' },
  { id: 'blessing-gold', nama: 'Blessing Gold', rona: [0.686, 0.486, 0.19], dua: true, chip: 'linear-gradient(135deg,#d9c489,#917b4a 52%,#bba26a)' },
  { id: 'rose-gold', nama: 'Rose Gold', rona: [0.761, 0.445, 0.317], chip: 'linear-gradient(135deg,#dcb39c,#98765f 52%,#bf9781)' },
  { id: 'bronze', nama: 'Bronze', rona: [0.423, 0.405, 0.415], chip: 'linear-gradient(135deg,#b3b0aa,#74716c 52%,#96938e)' },
  { id: 'natural-brown', nama: 'Natural Brown', rona: [0.666, 0.405, 0.234], chip: 'linear-gradient(135deg,#d0ac86,#8f7152 52%,#b59270)' },
  { id: 'black', nama: 'Black', rona: [0.041, 0.041, 0.047], chip: 'linear-gradient(135deg,#5a5a5c,#161616 52%,#343436)' },
  { id: 'ocean-blue', nama: 'Ocean Blue', rona: [0.033, 0.383, 1.0], chip: 'linear-gradient(135deg,#6cb2e6,#1f6eab 52%,#3f8fca)' },
  { id: 'emerald-jade', nama: 'Emerald Jade', rona: [0.012, 0.478, 0.628], chip: 'linear-gradient(135deg,#4fc0c6,#057a83 52%,#2a9ea6)' },
  { id: 'inferno-red', nama: 'Inferno Red', rona: [0.937, 0.035, 0.032], chip: 'linear-gradient(135deg,#e8625a,#a7201c 52%,#c93c35)' },
];
const RUANG = [['tamu', 'Ruang tamu'], ['makan', 'Ruang makan'], ['tidur', 'Kamar tidur'], ['studio', 'Studio']];
const BAWAAN = { tamu: { belakang: { w: 0, kolom: 9, penuh: true } }, makan: { kanan: { w: 0, kolom: 9, penuh: true } }, tidur: { lemari: { w: 3, kolom: 9, penuh: true } }, studio: { belakang: { w: 0, kolom: 9, penuh: false } } };
const BATAS = { L: [300, 800], W: [280, 700], H: [240, 360] };
const LW = 122, LH = 244; // cm

const akar = document.querySelector('[data-ruangan]');
const q = (s) => akar.querySelector(s), qq = (s) => [...akar.querySelectorAll(s)];
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kecil = () => matchMedia('(max-width: 820px), (max-aspect-ratio: 4 / 5)').matches;

/** Potongan yang menutup bidang w x h (cm): lembar berdiri dari kiri bawah, sisa kolom dan sisa tinggi dipotong. */
export function potongan(w, h, kolom, penuh) {
  const maks = Math.ceil(w / LW - 0.001), k = jepit(kolom, 1, maks), lebar = Math.min(w, k * LW), x0 = (w - lebar) / 2, tinggi = penuh ? h : Math.min(h, LH), out = [];
  for (let y = 0; y < tinggi - 0.5; y += LH) for (let x = 0; x < lebar - 0.5; x += LW) out.push({ x: x0 + x, y, w: Math.min(LW, lebar - x), h: Math.min(LH, tinggi - y) });
  return { bagian: out, kolom: k, maks, lebar, tinggi };
}
/** Banyak lembar 122 x 244 cm untuk potongan-potongan itu; sisa lembar dipakai lagi bila muat (jarak gergaji 3 mm). */
export function hitungLembar(bagian) {
  const sisa = []; let n = 0; const g = 0.3;
  [...bagian].sort((a, b) => b.w * b.h - a.w * a.h).forEach((p) => {
    let pilih = -1, putar = false, buruk = Infinity;
    sisa.forEach((r, i) => { for (const t of [false, true]) { const a = t ? p.h : p.w, b = t ? p.w : p.h; if (a <= r.w + 0.01 && b <= r.h + 0.01) { const s = Math.min(r.w - a, r.h - b); if (s < buruk) { buruk = s; pilih = i; putar = t; } } } });
    let r; if (pilih < 0) { n++; r = { w: LW, h: LH }; putar = p.w > LW + 0.01; } else r = sisa.splice(pilih, 1)[0];
    const a = putar ? p.h : p.w, b = putar ? p.w : p.h, dw = r.w - a - g, dh = r.h - b - g;
    if (dw * r.h > dh * r.w) { if (dw > 1) sisa.push({ w: dw, h: r.h }); if (dh > 1) sisa.push({ w: a, h: dh }); } else { if (dh > 1) sisa.push({ w: r.w, h: dh }); if (dw > 1) sisa.push({ w: dw, h: b }); }
  });
  return n;
}

const st = { ruang: 'tamu', uk: { L: 520, W: 440, H: 280 }, pilih: 'belakang', pasang: {}, siang: true };
let R3 = null, siapRuang = false, tungguUkur = 0;

const salinBawaan = (j) => Object.fromEntries(Object.entries(BAWAAN[j]).map(([k, v]) => [k, { ...v, tebal: 1 }]));
const daftarBidang = () => (R3 ? R3.bidang() : {});
const ukBidang = (id) => { const b = daftarBidang()[id]; return b ? [Math.round(b.w * 100), Math.round(b.h * 100)] : [1, 1]; };
function susunan(id) { const p = st.pasang[id]; if (!p || p.w < 0) return null; const [w, h] = ukBidang(id); return potongan(w, h, p.kolom, p.penuh); }

/** Total per warna dan tebal: potongan dari bidang berbeda dengan barang yang sama berbagi lembar. */
function daftar() {
  const kel = new Map();
  for (const id of Object.keys(daftarBidang())) { const s = susunan(id); if (!s) continue; const p = st.pasang[id], w = WARNA[p.w], k = `ak-${w.id}-${w.dua ? p.tebal : 1}`; if (!kel.has(k)) kel.set(k, []); kel.get(k).push(...s.bagian); }
  return [...kel].map(([id, b]) => { const n = hitungLembar(b), item = barang(id); return { id, n, nama: item?.nama || id, tebal: id.slice(-1), harga: (item?.harga || 0) * n, satuan: item?.harga || 0 }; });
}

function bangunPanel() {
  q('[data-r-ruang]').innerHTML = RUANG.map(([i, n]) => `<button type="button" data-v="${i}">${n}</button>`).join('');
  q('[data-r-ukuran]').innerHTML = [['L', 'Panjang'], ['W', 'Lebar'], ['H', 'Tinggi']].map(([k, n]) => `<div class="r-ukur"><label for="r-${k}">${n}</label><div class="r-angka"><button type="button" data-k="${k}" data-d="-10" aria-label="Kurangi ${n.toLowerCase()} 10 cm">−</button><input id="r-${k}" data-k="${k}" inputmode="numeric" maxlength="3" autocomplete="off"><button type="button" data-k="${k}" data-d="10" aria-label="Tambah ${n.toLowerCase()} 10 cm">+</button></div></div>`).join('');
  q('[data-r-warna]').innerHTML = WARNA.map((w, i) => `<button type="button" class="swatch" data-v="${i}" style="--chip:${w.chip}" aria-label="${w.nama}"></button>`).join('');
  q('[data-r-ruang]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) gantiRuang(b.dataset.v); });
  const uk = q('[data-r-ukuran]');
  uk.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ubahUkuran(b.dataset.k, st.uk[b.dataset.k] + Number(b.dataset.d)); });
  uk.addEventListener('change', (e) => ubahUkuran(e.target.dataset.k, parseInt(e.target.value.replace(/\D/g, ''), 10) || st.uk[e.target.dataset.k]));
  uk.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  q('[data-r-bidang]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) pilihBidang(b.dataset.v); });
  q('[data-r-warna]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) gantiWarna(Number(b.dataset.v)); });
  q('[data-r-kosong]').addEventListener('click', () => gantiWarna(-1));
  qq('[data-r-kolom]').forEach((b) => b.addEventListener('click', () => { const p = st.pasang[st.pilih], s = susunan(st.pilih); if (!s) return; p.kolom = jepit(s.kolom + Number(b.dataset.rKolom), 1, s.maks); perbaruiCermin(st.pilih); segar(); ulangCahaya(); }));
  q('[data-r-tinggi]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'), p = st.pasang[st.pilih]; if (!b || !p) return; p.penuh = b.dataset.v === '1'; perbaruiCermin(st.pilih); segar(); ulangCahaya(); });
  q('[data-r-tebal]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'), p = st.pasang[st.pilih]; if (!b || !p) return; p.tebal = Number(b.dataset.v); segar(); });
  q('[data-r-waktu]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; st.siang = b.dataset.v === 'siang'; R3?.siang(st.siang); segar(); });
  q('[data-r-tab]').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { akar.dataset.tab = b.dataset.v; segar(); } });
  q('[data-r-masuk]').addEventListener('click', masukKeranjang);
}
const tekan = (wadah, nilai) => { const el = q(wadah); [...el.querySelectorAll('[data-v]')].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(nilai)))); el.dataset.nilai = nilai; };

let angkaLama = 0, jalanAngka = 0;
function hitungNaik(el, ke) { // harga berjalan ke nilai baru
  cancelAnimationFrame(jalanAngka); const dari = angkaLama, t0 = performance.now(); if (tenang || dari === ke) { el.textContent = rp(ke); angkaLama = ke; return; }
  const f = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - Math.pow(1 - p, 3); angkaLama = Math.round(dari + (ke - dari) * e); el.textContent = rp(angkaLama); if (p < 1) jalanAngka = requestAnimationFrame(f); }; jalanAngka = requestAnimationFrame(f);
}
let warnaKirim = 0;
function segar() {
  const wk = st.pasang[st.pilih]?.w; if (wk >= 0 && wk !== warnaKirim) { warnaKirim = wk; document.dispatchEvent(new CustomEvent('warna-ruang', { detail: wk })); }
  tekan('[data-r-ruang]', st.ruang); tekan('[data-r-waktu]', st.siang ? 'siang' : 'malam'); tekan('[data-r-tab]', akar.dataset.tab);
  for (const k of 'LWH') { const i = q(`#r-${k}`); if (document.activeElement !== i) i.value = st.uk[k]; const [a, b] = BATAS[k]; q(`[data-r-ukuran] button[data-k="${k}"][data-d="-10"]`).disabled = st.uk[k] <= a; q(`[data-r-ukuran] button[data-k="${k}"][data-d="10"]`).disabled = st.uk[k] >= b; }
  const bid = daftarBidang(), p = st.pasang[st.pilih], s = susunan(st.pilih), isi = p && p.w >= 0;
  q('[data-r-bidang]').innerHTML = Object.entries(bid).map(([id, b]) => { const x = st.pasang[id], [w, h] = ukBidang(id); return `<button type="button" data-v="${id}" aria-pressed="${id === st.pilih}"><i style="--chip:${x && x.w >= 0 ? WARNA[x.w].chip : 'none'}"></i><span>${b.nama}</span><small>${w} × ${h} cm</small></button>`; }).join('');
  qq('[data-r-warna] .swatch').forEach((b, i) => b.setAttribute('aria-pressed', String(!!isi && p.w === i)));
  q('[data-r-nama]').textContent = isi ? WARNA[p.w].nama : 'Belum dipasang'; q('[data-r-kosong]').disabled = !isi; q('[data-r-atur]').classList.toggle('is-mati', !isi);
  if (s) { q('[data-r-lebar]').textContent = `${Math.round(s.lebar)} cm`; qq('[data-r-kolom]').forEach((b) => { b.disabled = Number(b.dataset.rKolom) < 0 ? s.kolom <= 1 : s.kolom >= s.maks; }); }
  const [, tb] = ukBidang(st.pilih); const pilihTinggi = tb > LH + 1; q('[data-r-tinggi-baris]').hidden = !pilihTinggi; q('[data-r-tinggi] [data-v="1"]').textContent = st.pilih === 'plafon' ? 'Penuh' : 'Sampai plafon'; q('[data-r-tinggi-nama]').textContent = st.pilih === 'plafon' ? 'Panjang pasangan' : 'Tinggi'; tekan('[data-r-tinggi]', isi && p.penuh ? 1 : 0);
  const dua = isi && WARNA[p.w].dua; q('[data-r-tebal-baris]').hidden = !dua; tekan('[data-r-tebal]', isi ? p.tebal : 1);
  const d = daftar(), total = d.reduce((a, x) => a + x.harga, 0), n = d.reduce((a, x) => a + x.n, 0);
  q('[data-r-daftar]').innerHTML = d.map((x) => `<li><span>${x.nama.replace('Akrilik Cermin ', '')}, ${x.tebal} mm</span><b>${x.n} lembar</b></li>`).join('') || '<li><span>Pilih warna untuk salah satu bidang.</span></li>';
  hitungNaik(q('[data-r-total]'), total); q('[data-r-jumlah]').textContent = `${n} lembar`; q('[data-r-masuk]').disabled = !n; q('[data-r-masuk]').textContent = sudahMasuk(d) ? 'Sudah di keranjang' : 'Masukkan ke keranjang';
  letakLabel();
}

const label = new Map();
function letakLabel() {
  if (!R3) return; const w = q('[data-r-label]'), bid = daftarBidang();
  for (const [id, el] of label) if (!bid[id]) { el.remove(); label.delete(id); }
  for (const [id, b] of Object.entries(bid)) {
    let el = label.get(id); if (!el) { el = document.createElement('button'); el.type = 'button'; el.className = 'r-titik'; el.innerHTML = '<i></i><span></span>'; el.addEventListener('click', () => pilihBidang(id)); el.addEventListener('pointerenter', () => R3.sorot(id)); el.addEventListener('pointerleave', () => R3.sorot(null)); w.append(el); label.set(id, el); }
    const nama = el.lastChild; if (nama.textContent !== b.nama) nama.textContent = b.nama; el.classList.toggle('is-pilih', id === st.pilih); el.setAttribute('aria-label', `Pilih ${b.nama.toLowerCase()}`);
    const p = R3.tengah(id), lw = w.clientWidth, lh = w.clientHeight, x = jepit(p.x, 24, lw - 24), y = jepit(p.y, kecil() ? 128 : 100, lh - 24); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.classList.toggle('is-tepi', !p.depan || Math.abs(x - p.x) > 60 || Math.abs(y - p.y) > 220);
  }
}

const cmKeM = (b) => b.map((p) => ({ x: p.x / 100, y: p.y / 100, w: p.w / 100, h: p.h / 100 }));
function perbaruiCermin(id) { const s = susunan(id), b = daftarBidang()[id]; if (!b) return; const p = st.pasang[id]; R3.pasangCermin(id, s ? cmKeM(s.bagian).map((x) => ({ ...x, w: Math.min(x.w, b.w - x.x), h: Math.min(x.h, b.h - x.y) })) : null, s ? WARNA[p.w].rona : [1, 1, 1]); }
let tundaCahaya = 0; const ulangCahaya = () => { clearTimeout(tundaCahaya); tundaCahaya = setTimeout(() => R3?.hitungCahaya(), 260); };
async function pasangRuang({ langsung = true } = {}) {
  siapRuang = false; const ok = await R3.susun(st.ruang, { L: st.uk.L / 100, W: st.uk.W / 100, H: st.uk.H / 100 }); if (!ok) return;
  R3.kosongkanCermin(); if (!daftarBidang()[st.pilih]) st.pilih = Object.keys(daftarBidang())[0]; Object.keys(daftarBidang()).forEach(perbaruiCermin); atur(); siapRuang = true; segar(); const terang = await R3.hitungCahaya({ kasar: true, langsung }); if (terang) { ulangCahaya(); akar.classList.add('is-siap'); }
}
async function gantiRuang(j) {
  if (j === st.ruang && siapRuang) return; st.ruang = j; const [L, W, H] = R3.ukuranBawaan(j); st.uk = { L: Math.round(L * 100), W: Math.round(W * 100), H: Math.round(H * 100) }; st.pasang = salinBawaan(j); st.pilih = Object.keys(st.pasang)[0]; tekan('[data-r-ruang]', j);
  akar.classList.add('is-ganti'); await Promise.all([new Promise((r) => setTimeout(r, tenang ? 0 : 280))]); await pasangRuang(); R3.pandang(st.pilih, true); akar.classList.remove('is-ganti');
}
function ubahUkuran(k, v) { const [a, b] = BATAS[k]; v = jepit(Math.round(v), a, b); st.uk[k] = v; q(`#r-${k}`).value = v; clearTimeout(tungguUkur); tungguUkur = setTimeout(async () => { await pasangRuang(); R3.pandang(st.pilih); }, 90); segar(); }
function pilihBidang(id) { st.pilih = id; if (!st.pasang[id]) akar.dataset.tab = 'warna'; R3.pandang(id); R3.sorot(null); segar(); }
function gantiWarna(i) { let p = st.pasang[st.pilih]; if (!p) p = st.pasang[st.pilih] = { w: -1, kolom: 9, penuh: true, tebal: 1 }; p.w = i; if (i >= 0 && !WARNA[i].dua) p.tebal = 1; perbaruiCermin(st.pilih); segar(); ulangCahaya(); }

const KUNCI = 'xh-ruang-akrilik'; const lama = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || '{}') || {}; } catch { return {}; } };
const sudahMasuk = (d) => { const l = lama(); return d.length > 0 && Object.keys(l).length === d.length && d.every((x) => l[x.id] === x.n && api.ambil(x.id) >= x.n); };
function masukKeranjang(e) {
  const d = daftar(); if (!d.length || sudahMasuk(d)) return; for (const [id, n] of Object.entries(lama())) if (barang(id)) api.atur(id, Math.max(0, api.ambil(id) - n));
  d.forEach((x) => api.tambah(x.id, x.n)); try { localStorage.setItem(KUNCI, JSON.stringify(Object.fromEntries(d.map((x) => [x.id, x.n])))); } catch { /* tetap jalan tanpa simpan */ } terbang(e.currentTarget); segar();
}
document.addEventListener('keranjang', () => { if (siapRuang) segar(); });

function atur() { if (!R3) return; if (kecil()) R3.geser(0, 0); else { const p = q('.r-panel').getBoundingClientRect(), w = innerWidth; R3.geser((w - p.left) / w / 2, 0); } }
function gulir() {
  const r = akar.getBoundingClientRect(), vh = innerHeight, w = innerWidth, buka = jepit(-r.top / vh, 0, 1), pergi = jepit((vh - r.bottom) / (vh * 0.8), 0, 1), tampak = r.top < 0 && r.bottom > 0;
  const t = jepit((buka - 0.12) / 0.8, 0, 1), e = tenang ? (t > 0.4 ? 1 : 0) : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, pin = q('.r-pin');
  if (buka > 0 && e < 1) { const [x0, y0, x1, y1] = window.xhLembar || [w * 0.45, vh * 0.46, w * 0.55, vh * 0.9]; pin.style.clipPath = `inset(${(y0 * (1 - e)).toFixed(1)}px ${((w - x1) * (1 - e)).toFixed(1)}px ${((vh - y1) * (1 - e)).toFixed(1)}px ${(x0 * (1 - e)).toFixed(1)}px)`; } else pin.style.clipPath = '';
  document.documentElement.classList.toggle('demo-penuh', e >= 1 && r.bottom >= vh); document.documentElement.classList.toggle('demo-buka', buka > 0.04); akar.classList.toggle('is-tampak', tampak); akar.classList.toggle('is-buka', e >= 1); akar.classList.toggle('is-masuk', e > 0.86);
  const l = tenang ? 1 : jepit(buka / 0.45, 0, 1) * (1 - pergi); if (R3) { R3.aktifkan(tampak); R3.muncul(l * l * (3 - 2 * l)); }
}
async function mulai() {
  const { buatRuangan } = await import('./ruang3d.js'); const k = q('canvas');
  try { R3 = buatRuangan(k, { ringan: kecil() || matchMedia('(pointer: coarse)').matches, saatUbah: letakLabel, saatPutus: (ya) => akar.classList.toggle('is-putus', ya) }); } catch (err) { console.warn(err); akar.classList.add('is-gagal'); return; }
  if (new URLSearchParams(location.search).has('debug')) window.__ruang = { R3, st, segar, pasangRuang, gantiRuang, gantiWarna, pilihBidang, ubahUkuran };
  st.pasang = salinBawaan(st.ruang); st.pilih = Object.keys(st.pasang)[0]; gulir(); atur(); R3.pandang(st.pilih, true); await pasangRuang(); R3.pandang(st.pilih, true); gulir();
  let turun = null; // seret untuk melihat sekeliling, ketuk untuk memilih bidang
  k.addEventListener('pointerdown', (e) => { turun = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; if (e.pointerType === 'mouse') k.setPointerCapture(e.pointerId); });
  k.addEventListener('pointermove', (e) => { if (!turun) { if (e.pointerType === 'mouse') { const b = k.getBoundingClientRect(); R3.sorot(R3.ketuk(e.clientX - b.left, e.clientY - b.top)); } return; } R3.seret(e.clientX - turun.x, e.pointerType === 'mouse' ? e.clientY - turun.y : 0); turun.x = e.clientX; turun.y = e.clientY; akar.classList.add('is-diseret'); });
  k.addEventListener('pointerup', (e) => { if (turun && Math.hypot(e.clientX - turun.x0, e.clientY - turun.y0) < 8 && performance.now() - turun.t < 500) { const b = k.getBoundingClientRect(), id = R3.ketuk(e.clientX - b.left, e.clientY - b.top); if (id) pilihBidang(id); } turun = null; });
  k.addEventListener('pointercancel', () => { turun = null; }); k.addEventListener('pointerleave', () => { R3.sorot(null); });
}
if (akar && document.documentElement.classList.contains('alur')) {
  const pintu = document.querySelector('.scene [href="#warna"]'); if (pintu) { pintu.setAttribute('href', '#ruangan'); pintu.textContent = 'Coba di ruangan Anda'; }
  akar.hidden = false; akar.dataset.tab = 'ruang'; bangunPanel(); segar();
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); mulai(); } }, { rootMargin: '150% 0px' }).observe(akar);
  addEventListener('scroll', gulir, { passive: true }); addEventListener('resize', () => { atur(); gulir(); if (R3 && siapRuang) R3.pandang(st.pilih); }); gulir();
}
