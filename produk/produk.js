import { api, rp, barang, terbang } from '../aset/keranjang.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tenang = document.documentElement.classList.contains('tenang');
const NAMA_KAT = { akrilik: 'Akrilik Cermin', lampu: 'Pencahayaan', track: 'Track Light', listrik: 'Kelistrikan' };

/* ---------- baris barang ---------- */
const baris = new Map($$('.brg').map((el) => [el.dataset.id, el]));
function aturBaris(wadah, n) {
  const kotak = $('.brg__atur', wadah), out = $('output', kotak);
  if (kotak.dataset.n === String(n)) return;
  const hadFokus = kotak.contains(document.activeElement);
  kotak.dataset.n = n;
  if (n) { out.textContent = n; out.classList.remove('is-ganti'); void out.offsetWidth; out.classList.add('is-ganti'); }
  if (hadFokus) (n ? $('[data-lebih]', kotak) : $('[data-tambah]', kotak))?.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tambah], [data-lebih], [data-kurang], [data-hapus]');
  if (!t) return;
  const id = t.closest('[data-id]').dataset.id;
  if (t.matches('[data-tambah]')) { api.tambah(id); terbang(t); }
  else if (t.matches('[data-lebih]')) api.tambah(id);
  else if (t.matches('[data-kurang]')) api.atur(id, api.ambil(id) - 1);
  else api.atur(id, 0);
});

/* ---------- pratinjau di kolom kanan ---------- */
const lapis = $$('.pratinjau__lapis');
let atas = 0, tampil = null;
function pratinjau(id) {
  if (id === tampil || !lapis.length) return;
  tampil = id;
  const b = barang(id), asal = baris.get(id);
  atas = 1 - atas;
  lapis[atas].innerHTML = $('.brg__gbr', asal).innerHTML;
  lapis[atas].classList.add('is-atas'); lapis[1 - atas].classList.remove('is-atas');
  $('.pratinjau__nama').textContent = b.nama; $('.pratinjau__ket').textContent = b.ket; $('.pratinjau__harga').textContent = rp(b.harga);
  $('.pratinjau__kat').textContent = NAMA_KAT[b.kat];
  $$('.brg.is-sorot').forEach((el) => el.classList.remove('is-sorot'));
  asal.classList.add('is-sorot');
}
baris.forEach((el, id) => {
  el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') pratinjau(id); });
  el.addEventListener('focusin', () => pratinjau(id));
});
pratinjau(baris.keys().next().value);

/* ---------- saring dan cari ---------- */
let kat = 'semua', kata = '';
function terapkan() {
  let ada = 0;
  baris.forEach((el) => {
    const cocok = (kat === 'semua' || el.dataset.kat === kat) && (!kata || el.dataset.cari.includes(kata));
    el.hidden = !cocok; if (cocok) ada += 1;
  });
  $$('.grup').forEach((g) => { g.hidden = !$('.brg:not([hidden])', g); });
  $('.toko__nihil').hidden = ada > 0;
  const pertama = $('.brg:not([hidden])');
  if (pertama && baris.get(tampil)?.hidden) pratinjau(pertama.dataset.id);
  dispatchEvent(new Event('scroll')); // judul kelompok yang baru masuk layar ikut dimunculkan
}
function ubah(fn) {
  if (tenang || !document.startViewTransition) return fn();
  const akar = document.documentElement;
  akar.classList.add('saring');
  document.startViewTransition(fn).finished.finally(() => akar.classList.remove('saring'));
}
$$('[data-saring]').forEach((p) => p.addEventListener('click', () => {
  kat = p.dataset.saring;
  $$('[data-saring]').forEach((q) => { const aktif = q === p; q.classList.toggle('is-aktif', aktif); q.setAttribute('aria-pressed', aktif); });
  ubah(terapkan);
}));
let tunda = 0;
$('.cari input').addEventListener('input', (e) => { clearTimeout(tunda); tunda = setTimeout(() => { kata = e.target.value.trim().toLowerCase(); ubah(terapkan); }, 120); });

/* ---------- keranjang ---------- */
const daftar = $('.troli__daftar');
const garis = new Map();
const SILANG = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg>';
function buatGaris(b) {
  const li = document.createElement('li');
  li.className = 'trl is-masuk'; li.dataset.id = b.id;
  const asal = baris.get(b.id);
  li.innerHTML = `<span class="brg__gbr">${$('.brg__gbr', asal).innerHTML}</span>
    <span class="brg__teks"><span class="brg__nama"></span><span class="kecil"></span></span>
    <span class="brg__atur" data-n="1"><span class="langkah"><button type="button" data-kurang aria-label="Kurangi">${$('[data-kurang]', asal).innerHTML}</button><output>1</output><button type="button" data-lebih aria-label="Tambah satu">${$('[data-lebih]', asal).innerHTML}</button></span></span>
    <span class="trl__total"></span><button type="button" class="trl__hapus" data-hapus>${SILANG}</button>`;
  $('.brg__nama', li).textContent = b.nama; $('.kecil', li).textContent = `${b.ket}, ${rp(b.harga)}`;
  $('[data-hapus]', li).setAttribute('aria-label', `Hapus ${b.nama} dari keranjang`);
  return li;
}
let angkaTampil = api.total(), rafAngka = 0;
function hitungTotal(tujuan) {
  const el = $('[data-total]');
  cancelAnimationFrame(rafAngka);
  if (tenang) { angkaTampil = tujuan; el.textContent = rp(tujuan); return; }
  const dari = angkaTampil, mulai = performance.now();
  const langkah = (kini) => {
    const t = Math.min(1, (kini - mulai) / 500), e = 1 - Math.pow(1 - t, 3);
    angkaTampil = dari + (tujuan - dari) * e; el.textContent = rp(angkaTampil);
    if (t < 1) rafAngka = requestAnimationFrame(langkah);
  };
  rafAngka = requestAnimationFrame(langkah);
}
function segarkan() {
  const isi = api.baris(), ada = new Set(isi.map((b) => b.id));
  baris.forEach((el, id) => aturBaris(el, api.ambil(id)));
  garis.forEach((li, id) => {
    if (ada.has(id)) return;
    garis.delete(id);
    if (tenang) return li.remove();
    li.classList.add('is-keluar'); li.addEventListener('animationend', () => li.remove(), { once: true });
  });
  isi.forEach((b) => {
    let li = garis.get(b.id);
    if (!li) { li = buatGaris(b); garis.set(b.id, li); daftar.append(li); }
    const kotak = $('.brg__atur', li), out = $('output', li);
    if (kotak.dataset.n !== String(b.n)) { kotak.dataset.n = b.n; out.textContent = b.n; }
    $('.trl__total', li).textContent = rp(b.harga * b.n);
  });
  const n = api.jumlah(), total = api.total();
  $$('[data-ringkas-jumlah]').forEach((el) => { el.textContent = `${n} barang`; });
  $$('[data-ringkas-total]').forEach((el) => { el.textContent = rp(total); });
  $('.ringkas')?.classList.toggle('is-isi', n > 0);
  $('.kirim__tombol').disabled = n === 0;
  hitungTotal(total);
  bilah();
}
document.addEventListener('keranjang', segarkan);

/* ---------- bilah bawah: muncul bila ada isi dan bagian keranjang belum terlihat ---------- */
const elBilah = $('.bilah');
let keranjangTampak = false;
function bilah() { elBilah.hidden = false; elBilah.classList.toggle('is-tampak', api.jumlah() > 0 && !keranjangTampak); }
new IntersectionObserver((m) => { keranjangTampak = m[0].isIntersecting; bilah(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('#keranjang'));

/* ---------- kirim ---------- */
const form = $('.kirim');
const PESAN = { nama: 'Tulis nama Anda supaya tim kami tahu siapa yang memesan.', kota: 'Tulis kota tujuan supaya ongkos kirim bisa dihitung.' };
function periksa(input) {
  const kosong = !input.value.trim(), wadah = input.closest('.isian');
  wadah.classList.toggle('is-galat', kosong);
  $('.isian__galat', wadah).textContent = kosong ? PESAN[input.name] : '';
  return !kosong;
}
$$('input[required]', form).forEach((el) => el.addEventListener('input', () => { if (el.closest('.is-galat')) periksa(el); }));
try { const s = JSON.parse(sessionStorage.getItem('xh-pemesan') || '{}'); ['nama', 'kota', 'catatan'].forEach((k) => { if (s[k]) form.elements[k].value = s[k]; }); } catch { /* isian kosong */ }
form.addEventListener('input', () => { try { sessionStorage.setItem('xh-pemesan', JSON.stringify({ nama: form.elements.nama.value, kota: form.elements.kota.value, catatan: form.elements.catatan.value })); } catch { /* tanpa simpan */ } });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!api.jumlah()) return;
  const wajib = $$('input[required]', form), lolos = wajib.map(periksa);
  if (lolos.includes(false)) return wajib[lolos.indexOf(false)].focus();
  const url = api.pesanWa({ Nama: form.elements.nama.value.trim(), 'Kota tujuan': form.elements.kota.value.trim(), Catatan: form.elements.catatan.value.trim() });
  form.dataset.url = url;
  if (!window.__ujiKirim) window.open(url, '_blank', 'noopener');
  $('.kirim__lanjut').hidden = false;
});
$('[data-kosongkan]').addEventListener('click', () => { api.kosongkan(); $('.kirim__lanjut').hidden = true; });

segarkan();
if (location.hash === '#keranjang') requestAnimationFrame(() => $('#keranjang').scrollIntoView());
