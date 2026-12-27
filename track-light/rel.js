import { adegan, pegas, proyeksi, jepit, rentang, diam } from '../aset/gulir.js';
import { rp, barang } from '../aset/keranjang.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- 1. rakit ---------- */
const panggung = $('.rakit__panggung'), rel = $('.rakit__rel'), wadah = $('.rakit__lampu');
const kotak = () => wadah.getBoundingClientRect();
const lampu = $$('.rk-lampu').map((el) => {
  const l = { el, id: el.dataset.id, x: Number(el.dataset.x), pasang: false, seret: false, geser: 0, pegang: 0, riwayat: [] };
  l.pegas = pegas((v) => { l.x = v; gambar(l); }, { kaku: 210, redam: 24, awal: l.x });
  return l;
});
function gambar(l) {
  l.el.style.setProperty('--x', (l.x * kotak().width).toFixed(1));
  l.el.setAttribute('aria-valuenow', Math.round(jepit(l.x) * 100));
}
function ringkas() {
  const terpasang = lampu.filter((l) => l.pasang);
  const total = barang('tr-rail').harga + terpasang.reduce((a, l) => a + barang(l.id).harga, 0);
  $('.rakit__isi').textContent = `1 rel, ${terpasang.length} lampu`;
  $('.rakit__total').textContent = rp(total);
  $('.rakit__beli').dataset.beli = ['tr-rail', ...terpasang.map((l) => l.id)].join(',');
  lampu.forEach((l) => {
    const t = $(`[data-pasang="${l.id}"]`);
    t.setAttribute('aria-pressed', l.pasang); t.closest('.laci').classList.toggle('is-pasang', l.pasang);
  });
}
function pasang(l, hidup) {
  if (l.pasang === hidup) return;
  l.pasang = hidup;
  gambar(l);
  l.el.classList.toggle('is-pasang', hidup);
  l.el.tabIndex = hidup ? 0 : -1;
  if (hidup && !diam) setTimeout(() => { rel.classList.remove('is-klik'); void rel.offsetWidth; rel.classList.add('is-klik'); try { navigator.vibrate?.(8); } catch { /* tanpa getar */ } }, 170);
  ringkas();
}
let atas = 1;
const karet = (lebih) => (lebih * 0.55) / (1 + 0.55 * lebih * 6); // makin jauh dari ujung rel makin berat
lampu.forEach((l) => {
  const { el } = l;
  el.addEventListener('pointerdown', (e) => {
    if (!l.pasang || e.button > 0) return;
    el.setPointerCapture(e.pointerId);
    const r = kotak();
    l.seret = true; l.geser = 0; l.awal = e.clientX; l.pegang = e.clientX - (r.left + l.x * r.width);
    l.riwayat = [{ t: e.timeStamp, x: e.clientX }];
    el.classList.add('is-seret'); el.style.zIndex = ++atas; // yang terakhir dipegang tampil di depan
  });
  el.addEventListener('pointermove', (e) => {
    if (!l.seret) return;
    const r = kotak();
    let f = (e.clientX - l.pegang - r.left) / r.width;
    if (f < 0) f = -karet(-f); else if (f > 1) f = 1 + karet(f - 1);
    l.geser = Math.max(l.geser, Math.abs(e.clientX - l.awal));
    l.pegas.pasang(f);
    l.riwayat.push({ t: e.timeStamp, x: e.clientX }); if (l.riwayat.length > 5) l.riwayat.shift();
  });
  const lepasJari = (e) => {
    if (!l.seret) return;
    l.seret = false; el.classList.remove('is-seret');
    if (e.type === 'pointercancel') return l.pegas.ke(jepit(l.x));
    if (l.geser < 6) return pasang(l, false); // ketukan tanpa geser = lepas dari rel
    const a = l.riwayat[0], b = l.riwayat[l.riwayat.length - 1], dt = Math.max(1, b.t - a.t);
    const laju = e.timeStamp - b.t > 80 ? 0 : ((b.x - a.x) / dt) * 1000; // px per detik; jari yang sudah berhenti = 0
    const r = kotak();
    l.pegas.ke(jepit(l.x + proyeksi(laju) / r.width, 0, 1), laju / r.width);
  };
  el.addEventListener('pointerup', lepasJari); el.addEventListener('pointercancel', lepasJari);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); l.pegas.ke(jepit(l.pegas.tujuan + (e.key === 'ArrowLeft' ? -0.04 : 0.04), 0, 1)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pasang(l, false); $(`[data-pasang="${l.id}"]`).focus(); }
  });
  el.addEventListener('click', (e) => e.preventDefault());
});
$$('[data-pasang]').forEach((t) => t.addEventListener('click', () => { const l = lampu.find((m) => m.id === t.dataset.pasang); pasang(l, !l.pasang); }));
addEventListener('resize', () => lampu.forEach(gambar));
if (innerWidth <= 820) [0.2, 0.42, 0.62, 0.92].forEach((x, i) => lampu[i].pegas.pasang(x)); // rel pendek: jarak antar lampu dirapatkan
lampu.forEach((l) => { l.el.tabIndex = -1; gambar(l); });
ringkas();
const awal = () => lampu.filter((l, i) => innerWidth > 820 || i !== 1);
if (diam) { panggung.classList.add('is-hidup'); awal().forEach((l) => pasang(l, true)); }
else {
  const amat = new IntersectionObserver(([m]) => {
    if (!m.isIntersecting) return;
    amat.disconnect();
    panggung.classList.add('is-hidup');
    awal().forEach((l, i) => setTimeout(() => pasang(l, true), 750 + i * 240));
  }, { threshold: 0.4 });
  amat.observe(panggung);
}

/* ---------- 2. papan yang menggantung ---------- */
const jalur = $('.gantungan__jalur'), papan = $$('.gt');
if (jalur && !diam) {
  let pLalu = 0;
  const ayun = pegas((v) => papan.forEach((el) => el.style.setProperty('--ayun', `${v.toFixed(3)}deg`)), { kaku: 60, redam: 7 });
  adegan($('.gantungan'), (p) => {
    const jarak = Math.max(0, jalur.scrollWidth - innerWidth);
    jalur.style.transform = `translate3d(${(-p * jarak).toFixed(1)}px,0,0)`;
    const dp = p - pLalu; pLalu = p;
    ayun.pasang(jepit(ayun.nilai + dp * 190, -5, 5)); ayun.ke(0);
  });
}

/* ---------- 3. 6 mm ---------- */
const enam = $('.enam');
adegan(enam, (p) => enam.style.setProperty('--p', diam ? 1 : rentang(p, 0.16, 0.5).toFixed(3)));
