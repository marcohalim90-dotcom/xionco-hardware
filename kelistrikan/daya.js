import { adegan, rentang, halus, diam, jepit } from '../aset/gulir.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- garis arus ---------- */
const arus = $('.arus'), simpul = $$('.simpul');
function alir() {
  const r = arus.getBoundingClientRect();
  const y = diam ? r.height : jepit(innerHeight * 0.56 - r.top, 0, r.height - 96);
  arus.style.setProperty('--y', `${y.toFixed(1)}px`);
  simpul.forEach((s) => {
    const titik = $('.simpul__label', s).getBoundingClientRect().top - r.top;
    const aktif = y >= titik;
    if (aktif !== s.classList.contains('is-aktif')) { s.classList.toggle('is-aktif', aktif); s.dispatchEvent(new CustomEvent('arus', { detail: aktif })); }
  });
}
let minta = false;
const jadwal = () => { if (!minta) { minta = true; requestAnimationFrame(() => { minta = false; alir(); }); } };
addEventListener('scroll', jadwal, { passive: true }); addEventListener('resize', jadwal); addEventListener('load', jadwal);

/* ---------- 1. modul power track ---------- */
const modul = $$('.modul');
const putar = (m, hidup) => { m.setAttribute('aria-pressed', hidup); };
modul.forEach((m) => m.addEventListener('click', () => { putar(m, m.getAttribute('aria-pressed') !== 'true'); try { navigator.vibrate?.(8); } catch { /* tanpa getar */ } }));
let sudahPutar = false;
$('#power-track').addEventListener('arus', (e) => {
  if (!e.detail || sudahPutar) return; // sekali saja: setelah itu pengunjung yang memegang kendali
  sudahPutar = true;
  modul.forEach((m, i) => setTimeout(() => putar(m, true), diam ? 0 : 500 + i * 260));
});

/* ---------- 2. sakelar ---------- */
const papan = $('.klik-panggung');
const tekan = (el, v, hidup) => { el.setAttribute('aria-pressed', hidup); papan.style.setProperty(v, hidup ? 1 : 0); };
[['.pelat--2', '--n1'], ['.pelat--1', '--n2']].forEach(([s, v]) => {
  const el = $(s);
  el.addEventListener('click', () => { tekan(el, v, el.getAttribute('aria-pressed') !== 'true'); try { navigator.vibrate?.(6); } catch { /* tanpa getar */ } });
});
let sudahKlik = false;
$('#sakelar').addEventListener('arus', (e) => {
  if (!e.detail || sudahKlik) return;
  sudahKlik = true;
  setTimeout(() => tekan($('.pelat--2'), '--n1', true), diam ? 0 : 600);
  if (diam) tekan($('.pelat--1'), '--n2', true);
});

/* ---------- 3. baterai ---------- */
const isi = $('.isi-panggung'), angka = $('.isi__takar output');
adegan($('#baterai'), (p) => {
  const n = diam ? 1 : halus(rentang(p, 0.22, 0.62));
  isi.style.setProperty('--p', n.toFixed(3));
  angka.textContent = `${Math.round(n * 100)}%`;
});
alir();
