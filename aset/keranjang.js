import { KATALOG, WA_NOMOR } from './katalog.js';

const KUNCI = 'xh-keranjang';
export const barang = (id) => KATALOG.find((b) => b.id === id);
export const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

let isi = {};
try { isi = JSON.parse(localStorage.getItem(KUNCI) || '{}') || {}; } catch { isi = {}; }
for (const id of Object.keys(isi)) if (!barang(id) || !(isi[id] > 0)) delete isi[id];

const KUNCI_RAKIT = 'xh-rakitan';
let rakit = {};
try { rakit = JSON.parse(localStorage.getItem(KUNCI_RAKIT) || '{}') || {}; } catch { rakit = {}; }
const simpanRakit = () => { for (const id of Object.keys(rakit)) { rakit[id] = Math.min(rakit[id], isi[id] || 0); if (!(rakit[id] > 0)) delete rakit[id]; } try { localStorage.setItem(KUNCI_RAKIT, JSON.stringify(rakit)); } catch { /* tetap jalan tanpa simpan */ } };

const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(isi)); } catch { /* tetap jalan tanpa simpan */ } };
const kabar = () => document.dispatchEvent(new CustomEvent('keranjang', { detail: api }));

export const api = {
  ambil: (id) => isi[id] || 0,
  atur(id, n) { n = Math.max(0, Math.min(999, Math.round(n))); if (!barang(id)) return; if (n) isi[id] = n; else delete isi[id]; simpan(); simpanRakit(); segarkan(); kabar(); },
  tambah(id, n = 1) { api.atur(id, api.ambil(id) + n); },
  /** Masukkan satu rakitan [{id, n}]. Rakitan sebelumnya diganti; barang lain di keranjang tidak disentuh. */
  rakitan(daftar) {
    simpanRakit(); for (const [id, n] of Object.entries(rakit)) { isi[id] -= n; if (!(isi[id] > 0)) delete isi[id]; }
    rakit = {}; for (const { id, n } of daftar) if (barang(id)) { isi[id] = Math.min(999, (isi[id] || 0) + n); rakit[id] = n; }
    simpan(); simpanRakit(); segarkan(); kabar();
  },
  rakitanSama: (daftar) => daftar.length === Object.keys(rakit).length && daftar.every(({ id, n }) => rakit[id] === n),
  kosongkan() { isi = {}; simpan(); simpanRakit(); segarkan(); kabar(); },
  baris: () => Object.keys(isi).map((id) => ({ ...barang(id), n: isi[id] })),
  jumlah: () => Object.values(isi).reduce((a, b) => a + b, 0),
  total: () => Object.keys(isi).reduce((a, id) => a + barang(id).harga * isi[id], 0),
  pesanWa(tambahan = {}) {
    const baris = api.baris().map((b, i) => `${i + 1}. ${b.nama} (${b.ket}) x ${b.n} = ${rp(b.harga * b.n)}`);
    const teks = ['Halo XIONCO Hardware, saya ingin memesan:', ...baris, `Subtotal: ${rp(api.total())}`,
      ...Object.entries(tambahan).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)].join('\n');
    return `https://wa.me/${WA_NOMOR}?text=${encodeURIComponent(teks)}`;
  },
};
window.XH = api;

const tombol = document.querySelector('.troli-tombol');
function segarkan() {
  if (!tombol) return;
  const n = api.jumlah();
  tombol.dataset.isi = n ? '1' : '0';
  tombol.querySelector('[data-jumlah]').textContent = n;
  tombol.setAttribute('aria-label', n ? `Keranjang, ${n} barang` : 'Keranjang kosong');
}
segarkan();
addEventListener('storage', (e) => { if (e.key === KUNCI) { try { isi = JSON.parse(e.newValue || '{}') || {}; } catch { isi = {}; } try { rakit = JSON.parse(localStorage.getItem(KUNCI_RAKIT) || '{}') || {}; } catch { rakit = {}; } segarkan(); kabar(); } });

const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Titik kecil terbang dari tombol ke keranjang di navbar, lalu angka berdenyut. */
export function terbang(dari) {
  if (!tombol || tenang || !dari) return denyut();
  const a = dari.getBoundingClientRect(), b = tombol.getBoundingClientRect();
  if (b.bottom < 0) return denyut();
  const t = document.createElement('i'); t.className = 'terbang'; document.body.append(t);
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  const tengah = { x: (x0 + x1) / 2, y: Math.min(y0, y1) - 60 };
  t.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)` }, { transform: `translate(${tengah.x}px,${tengah.y}px) scale(1.3)`, offset: 0.5 },
    { transform: `translate(${x1}px,${y1}px) scale(0.4)` }], { duration: 620, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }).onfinish = () => { t.remove(); denyut(); };
}
function denyut() { if (!tombol) return; tombol.classList.remove('is-denyut'); void tombol.offsetWidth; tombol.classList.add('is-denyut'); }

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-beli]');
  if (!el) return;
  e.preventDefault();
  const ids = el.dataset.beli.split(',').map((s) => s.trim()).filter(Boolean);
  if (!ids.length) return;
  ids.forEach((id) => api.tambah(id, Number(el.dataset.n) || 1));
  terbang(el);
  el.classList.add('is-masuk'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('is-masuk'), 1600);
  try { navigator.vibrate?.(8); } catch { /* tidak ada getar */ }
});
