import Lenis from 'lenis';
import * as H from './hitung.js';
import { THREE, buatPanggung, lerp, jepit, halus, keluar } from './panggung.js';
import { api, barang, rp, terbang } from '../../aset/keranjang.js';
import { WA_NOMOR } from '../../aset/katalog.js';

const $ = (q, a = document) => a.querySelector(q), $$ = (q, a = document) => [...a.querySelectorAll(q)];
const akar = document.documentElement, kueri = new URLSearchParams(location.search);
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches || kueri.has('snap');
const tikus = matchMedia('(hover: hover) and (pointer: fine)').matches;
const harga = (id) => barang(id).harga;
const koma = (v, d = 1) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const TAMBAH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M8 2v12"/></svg>', KURANG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12"/></svg>', LANJUT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2.500 11.500 8 6 13.500"/></svg>';

let P = null;
try { P = buatPanggung($('#stage'), innerWidth <= 820 || (navigator.deviceMemory || 8) < 4); } catch (e) { console.error(e); }

/** Rakitan pembuka: 6 track dan 9 lampu, supaya cahayanya langsung terlihat. Pengunjung bebas mengubah atau mengosongkannya. */
function contoh() {
  let s = H.awal('tamu', 4, []); for (const e of [[[1, 0, 0], [1, 1, 0]], [[1, 1, 0], [1, 2, 0]]]) { const h = H.tambahTrack(s, e); if (!h.ok) return H.awal('tamu'); s = h.s; }
  for (const [t, rel, pos] of [['tr-spot-9', 0, 520], ['tr-spot-9', 1, 330], ['tr-grille-12', 1, 780], ['tr-grille-12', 2, 280], ['tr-spot-9', 2, 660], ['tr-grille-12', 2, 880], ['tr-spot-9', 3, 720], ['tr-spot-9', 4, 560], ['tr-spot-9', 5, 440]]) { const h = H.tambah(s, t, rel, pos); if (h.ok) s = h.s; }
  s = H.pindah(s, s.pos.x, s.pos.y - 750).s;
  const g = H.susun(s); s.lampu.forEach((l) => { if (H.LAMPU[l.tipe].jenis !== 'spot') return; if (g.rel[l.rel].u[0]) { l.arah = 270; l.miring = 32; } else { l.arah = 90; l.miring = 38; } }); return s; // deret depan menyorot dinding belakang
}
let S = contoh(), G = H.susun(S), J = H.rincianJalur(S);
let ukuranSendiri = false, calon = H.calonTrack(S), siap = 'tr-grille-12', terpilih = null, siang = false, nyala = true, waktu = 'malam', pandang = null, lepasCon = false;
const riwayat = [];
let kotor = true, mulaiAlir = 0;

const pesan = (() => { let t; const el = $('[data-pesan]'); return (teks, lama = 4200) => { el.textContent = teks || ''; el.classList.toggle('is-on', !!teks); clearTimeout(t); if (teks) t = setTimeout(() => el.classList.remove('is-on'), lama); }; })();
const getar = () => { try { navigator.vibrate?.(8); } catch { /* tanpa getar */ } };

/** Terapkan hasil perubahan. catat: simpan untuk Urungkan. seret: gambar ringan, panel menyusul saat dilepas. */
function terap(h, { catat = true, seret = false } = {}) {
  if (!h.ok) { pesan(h.alasan); return false; }
  if (catat) { riwayat.push(S); if (riwayat.length > 60) riwayat.shift(); }
  const putusLama = S.putus.length;
  S = h.s; G = H.susun(S); J = H.rincianJalur(S); if (!seret) calon = H.calonTrack(S);
  if (terpilih && !S.lampu.some((l) => l.id === terpilih)) pilih(null);
  P?.rakitan(S, G, J, seret); kotor = true;
  if (seret) segarHitungan(); else segar();
  if (h.lepas) pesan(`${h.lepas} lampu ikut terlepas. Tekan Urungkan untuk mengembalikan.`);
  else if (h.susut) pesan('Sebagian track dilepas supaya muat di plafon ini.');
  else if (!seret && S.putus.length > putusLama) pesan(`Totalnya lewat 200W, jadi jalur dibagi ${J.length}. Tiap jalur punya power supply sendiri.`, 5200);
  return true;
}
const pilih = (id) => { terpilih = id; P?.pilih(id); kotor = true; segarSorot(); };

const TAMPILAN = [['atas', 'Tampak atas'], ...Object.entries(H.RUANG).map(([k, r]) => [k, r.nama])];
$('[data-ruang]').innerHTML = TAMPILAN.map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('');
const FOTO = Object.fromEntries(Object.keys(H.LAMPU).map((k) => [k, `lampu/${k}.webp`])); // dibuat dari model yang sama: _bangun/foto_lampu_track.mjs
/** Empat jenis lampu; watt-nya dipilih di baris yang sama. */
const JENIS = Object.entries(H.LAMPU).reduce((m, [k, l]) => { const n = l.nama.replace(/ \d+$/, ''); (m[n] ??= []).push(k); return m; }, {}), wattKini = Object.fromEntries(Object.entries(JENIS).map(([n, k]) => [n, k[0]]));
$('[data-lampu]').innerHTML = Object.entries(JENIS).map(([n, isi]) => `<div class="jenis" data-jenis="${n}"><button type="button" class="token" data-k="${isi[0]}"><span class="token__gbr"><img src="${FOTO[isi[0]] || ''}" alt="" draggable="false"></span><span><span class="token__nama">${n}</span><span class="token__n"></span></span></button><div class="watt" role="group" aria-label="Watt ${n}">${isi.map((k) => `<button type="button" data-k="${k}" aria-label="${n} ${H.LAMPU[k].w} watt">${H.LAMPU[k].w}W</button>`).join('')}</div></div>`).join('');

function segarHitungan() {
  const n = G.rel.length, d = H.daftarBarang(S, harga);
  $('[data-rangkuman]').textContent = `${n} track, ${S.lampu.length} lampu, `; $('[data-watt]').textContent = `${H.totalWatt(S)}W, sisa ${koma(H.sisaTotal(S, n) / 1000)} m`; $('[data-harga]').textContent = rp(d.total);
  return d;
}
const namaBarang = (id) => H.LAMPU[id]?.nama || H.PSU[id]?.nama || (id === 'tr-rail' ? 'Track 1 meter' : H.NAMA_CON[Object.keys(H.CON).find((k) => H.CON[k] === id)]);
/** Baris "Tampak atas, Ruang tamu, ...": yang menyala adalah tampilan yang sedang terlihat. */
function segarPandang() {
  document.body.dataset.pandang = pandang || 'atas';
  const v = pandang === 'ruang' ? S.ruang.jenis : 'atas';
  $$('[data-ruang] button').forEach((b) => { const on = b.dataset.k === v; if (on && tegak && b.getAttribute('aria-pressed') !== 'true') { const w = b.parentElement; w.scrollTo({ left: b.offsetLeft - (w.clientWidth - b.offsetWidth) / 2, behavior: tenang ? 'auto' : 'smooth' }); } b.setAttribute('aria-pressed', on); });
  $('[data-waktu]').classList.toggle('is-sembunyi', pandang !== 'ruang'); segarPetunjuk();
}
/** Judul daftar lampu sekaligus petunjuknya, mengikuti keadaan sekarang. */
function segarPetunjuk() {
  const k = tikus ? 'klik' : 'ketuk', K = tikus ? 'Klik' : 'Ketuk';
  $('[data-petunjuk-track]').textContent = `atau ${k} tanda + di plafon`;
  $('[data-petunjuk]').textContent = siap === 'hapus' ? `${K} lampu atau track yang ingin dilepas` : `Pilih lampu, lalu ${k} track`;
}
const UKUR = { L: [2000, 10000], W: [2000, 8000], H: [2400, 4000] };
function segar() {
  const r = S.ruang, d = segarHitungan();
  $$('[data-urung]').forEach((b) => { b.disabled = !riwayat.length; });
  segarPandang();
  for (const k of ['L', 'W', 'H']) { const i = $('#g-' + k); if (document.activeElement !== i) i.value = koma(r[k] / 1000) + ' m'; $$(`[data-ubah="${k}"]`).forEach((b) => b.setAttribute('aria-disabled', b.dataset.d > 0 ? r[k] >= UKUR[k][1] : r[k] <= UKUR[k][0])); }
  $('[data-plafon-teks]').textContent = `${koma(r.L / 1000)} x ${koma(r.W / 1000)} x ${koma(r.H / 1000)} m`;
  $$('[data-kosong]').forEach((b) => { b.disabled = G.rel.length === 1 && !S.lampu.length; });
  $('[data-jumlah-rel]').textContent = G.rel.length; $('[data-jumlah-d="-1"]').setAttribute('aria-disabled', G.rel.length < 2); $('[data-jumlah-d="1"]').setAttribute('aria-disabled', !calon.length);
  const ikut = d.baris.filter((b) => /^tr-(con|ps)/.test(b.id));
  $('[data-otomatis]').textContent = ikut.length ? 'Ikut otomatis: ' + ikut.map((b) => (H.PSU[b.id] ? (b.n > 1 ? b.n + ' ' : '') + H.PSU[b.id].nama : `${b.n} ${namaBarang(b.id)}`)).join(', ') + '.' : 'Connector dan power supply ikut otomatis.';
  segarKeranjang(d);
  segarSiap(); segarListrik(d); segarSorot(); segarDaftar(d);
}
function segarSiap() {
  $$('.jenis').forEach((el) => {
    const n = el.dataset.jenis, isi = JENIS[n], on = isi.includes(siap), jumlah = S.lampu.filter((l) => isi.includes(l.tipe)).length, t = $('.token', el); if (on) wattKini[n] = siap;
    el.classList.toggle('is-pilih', on); t.setAttribute('aria-pressed', on); $('.token__n', el).textContent = jumlah ? jumlah + ' terpasang' : '';
    if (t.dataset.k !== wattKini[n]) { t.dataset.k = wattKini[n]; $('img', t).src = FOTO[wattKini[n]]; }
    $$('.watt button', el).forEach((b) => b.setAttribute('aria-pressed', on && b.dataset.k === siap));
  });
  $('[data-mode-hapus]').setAttribute('aria-pressed', siap === 'hapus');
  segarPetunjuk();
}
const jarakPsu = (q) => { const r = G.rel[q.rel], p = r.p.map((v, i) => v + r.u[i] * q.pos); return r.u[2] ? `${koma(p[2] / 1000, 2)} m di bawah plafon` : `${koma((p[0] + S.ruang.L / 2) / 1000, 2)} m dari dinding kiri dan ${koma((p[1] + S.ruang.W / 2) / 1000, 2)} m dari dinding atas`; };
/** panah kanan di tombol harus menggeser pemisah ke kanan (atau ke bawah) di denah, ke mana pun urutan relnya */
function balik(k) {
  const h = H.geserPutus(S, k, 1), z = h.ok && h.s.putus.find((x) => !S.putus.includes(x)); if (!z) return 1;
  const a = G.titik.find((t) => t.k === k).p, b = G.titik.find((t) => t.k === z).p, dx = b[0] - a[0], dy = b[1] - a[1]; return (Math.abs(dx) >= Math.abs(dy) ? dx : dy) < 0 ? -1 : 1;
}
function segarListrik() {
  const w = H.totalWatt(S);
  $('[data-listrik-teks]').textContent = !S.putus.length && J.length > 1 ? `Totalnya ${w}W di ${J.length} rangkaian yang tidak saling menyambung. Tiap rangkaian punya power supply sendiri.` : J.length > 1 ? `Totalnya ${w}W. Satu power supply paling besar 200W, jadi track dibagi menjadi ${J.length} jalur. Connector sengaja tidak dipasang di pemisahnya.` : `Totalnya ${w}W, cukup dengan satu power supply. Tarik kabel bangunan ke titik yang ditandai.`;
  $('[data-jalur]').innerHTML = J.map((j, no) => `<li class="jalur${no % 2 ? ' jalur--dua' : ''}"><h3>${J.length > 1 ? 'Jalur ' + j.huruf + ', ' : ''}${j.rel.length} meter</h3><span class="angka-besar">${j.w}W</span>${j.psu ? `<span class="meteran"><i style="transform:scaleX(${j.w / H.PSU[j.psu.tipe].w})"></i></span><p class="kecil">${H.PSU[j.psu.tipe].nama}. Kabel bangunan ${jarakPsu(j.psu)}.</p>` : '<p class="kecil">Belum ada lampu, jadi belum perlu power supply.</p>'}</li>`).join('')
    + S.putus.map((k, i) => [k, i, balik(k)]).map(([k, i, r]) => `<li class="pemisah"><span>Pemisah${S.putus.length > 1 ? ' ' + (i + 1) : ''}. Seret di denah, atau geser per sambungan.</span><button type="button" class="bulat bulat--kiri" data-putus="${k}" data-d="${-r}" aria-label="Geser pemisah ke kiri atau ke atas">${LANJUT}</button><button type="button" class="bulat" data-putus="${k}" data-d="${r}" aria-label="Geser pemisah ke kanan atau ke bawah">${LANJUT}</button></li>`).join('');
}
function segarSorot() {
  const el = $('[data-sorot]'), l = S.lampu.find((x) => x.id === terpilih); el.hidden = !l; if (!l) return; if (tegak) $('#simulasi .copy').dataset.tab = 'lampu';
  const j = H.LAMPU[l.tipe].jenis;
  const g = (k, nama, lo, hi, v) => `<div class="geseran"><label for="s-${k}">${nama}</label><output data-baca="s-${k}">${v}°</output><input type="range" id="s-${k}" data-sorot-k="${k}" min="${lo}" max="${hi}" step="1" value="${v}" style="--isi:${(v - lo) / (hi - lo) * 100}%"></div>`;
  el.innerHTML = `<p class="sorot__nama">${H.LAMPU[l.tipe].nama.replace(/ \d+$/, '')} ${H.LAMPU[l.tipe].w}W</p><p class="sorot__ket">Seret di gambar untuk menggesernya.</p>`
    + (j === 'spot' ? g('arah', 'Arah', 0, 360, l.arah) + g('miring', 'Kemiringan', 0, 75, l.miring) : j === 'folding' ? g('miring', 'Kemiringan', -60, 60, l.miring) : '')
    + '<div class="sorot__aksi"><button type="button" class="garis-tombol" data-hapus>Lepas lampu</button><button type="button" class="garis-tombol" data-selesai>Selesai</button></div>';
}
function segarDaftar(d) {
  $('[data-barang]').innerHTML = d.baris.map((b) => `<tr><td>${namaBarang(b.id)}</td><td>${b.n}</td><td>${rp(b.jumlah)}</td></tr>`).join('');
  $('[data-total]').textContent = rp(d.total);
  $('[data-wa]').href = `https://wa.me/${WA_NOMOR}?text=${encodeURIComponent(teksWa(d))}`;
}
function segarKeranjang(d = H.daftarBarang(S, harga)) { const ada = Object.keys(H.LAMPU).some((k) => api.ambil(k)) || api.ambil('tr-rail'); $('[data-keranjang]').textContent = api.rakitanSama(d.baris) ? 'Sudah di keranjang' : ada && dimasukkan ? 'Perbarui keranjang' : 'Masukkan ke keranjang'; }
let dimasukkan = false;
/** Rel, lampu, connector, dan power supply masuk bersama. Menekan lagi menggantikan rakitan lama, tidak menumpuk. */
function masukkan(dari) {
  const d = H.daftarBarang(S, harga); if (!S.lampu.length) { pesan('Pilih lampunya dulu, minimal satu.'); return false; }
  api.rakitan(d.baris); dimasukkan = true; segarKeranjang(d); if (dari) terbang(dari); getar(); return true;
}
function checkout() {
  if (!masukkan()) return;
  try { // bentuk rakitan ikut sebagai catatan pesanan; catatan yang ditulis pembeli sendiri tidak ditimpa
    const s = JSON.parse(sessionStorage.getItem('xh-pemesan') || '{}'), r = S.ruang;
    if (!s.catatan || s.catatan.startsWith('Rakitan track light:')) s.catatan = `Rakitan track light: ${H.RUANG[r.jenis].nama}, plafon ${koma(r.L / 1000)} x ${koma(r.W / 1000)} x ${koma(r.H / 1000)} m, ${G.rel.length} track, luas rakitan ${koma(G.lx / 1000)} x ${koma(G.ly / 1000)} m, ${H.totalWatt(S)}W.`;
    sessionStorage.setItem('xh-pemesan', JSON.stringify(s));
  } catch { /* tanpa catatan */ }
  location.href = '../../produk/#keranjang';
}

const pandu = (() => {
  const el = $('[data-pandu]'), teks = $('p', el), aksi = $('[data-pandu-ke]'), deret = $('[data-ruang]'); let tahap = 0, selesai = false;
  try { selesai = !kueri.has('pandu') && localStorage.getItem('xh-rel-pandu') === '1'; } catch { /* selalu tampil */ }
  const TUJU = { 1: ['tamu', 'Ruang tamu', 'untuk melihat cahayanya di ruangan.', 'Lihat cahayanya di ruangan.'], 2: ['atas', 'Tampak atas', 'untuk mulai merakit.', 'Kembali untuk merakit.'] };
  const tombol = () => $(`[data-k="${TUJU[tahap][0]}"]`, deret);
  const taruh = () => { const r = tombol().getBoundingClientRect(), l = Math.min(innerWidth - 24, tegak ? 400 : 480), x = jepit(r.left - 16, 12, innerWidth - l - 12); el.style.cssText = `left:${x}px;width:${l}px;top:${r.bottom + 14}px;--x:${r.left - x + r.width / 2}px`; };
  const ke = (n) => { tahap = n; el.hidden = !n; if (n) { teks.textContent = tegak ? TUJU[n][3] : `Tekan ${TUJU[n][1]} ${TUJU[n][2]}`; aksi.textContent = TUJU[n][1]; } };
  const tamat = () => { ke(0); selesai = true; try { localStorage.setItem('xh-rel-pandu', '1'); } catch { /* tampil lagi lain kali */ } };
  return {
    cek(b) { if (selesai) return; if (b !== 'simulasi') { if (tahap && b) tamat(); else el.hidden = true; return; } if (!tahap) ke(1); el.hidden = false; taruh(); },
    tekan(k) { if (tahap === 1 && k !== 'atas') ke(2); else if (tahap === 2 && k === 'atas') { tamat(); } },
    lewati: tamat, get tahap() { return tahap; }, get tuju() { return TUJU[tahap]?.[0]; },
  };
})();
function teksWa(d) {
  const r = S.ruang;
  return ['Halo XIONCO Hardware, saya ingin memesan rakitan track light ini:', `Ruang: ${H.RUANG[r.jenis].nama}, plafon ${koma(r.L / 1000)} x ${koma(r.W / 1000)} m, tinggi ${koma(r.H / 1000)} m`,
    `Track: ${G.rel.length} meter, luas rakitan ${koma(G.lx / 1000)} x ${koma(G.ly / 1000)} m`, `Total ${H.totalWatt(S)}W, ${J.filter((j) => j.psu).length} jalur`, '',
    ...d.baris.map((x) => `- ${barang(x.id).nama} x ${x.n} = ${rp(x.jumlah)}`), `Total: ${rp(d.total)}`].join('\n');
}

function keTampilan(k) {
  if (k === (pandang === 'ruang' ? S.ruang.jenis : 'atas')) return pandu.tekan(k);
  alihkan(); pilih(null); pesan(''); pandang = k === 'atas' ? null : 'ruang'; putarPandang = naikPandang = 0; kotor = true; arahTunjuk(null); segarPandang(); pandu.tekan(k);
  if (k === 'atas' || k === S.ruang.jenis) P?.lihatRuang(k !== 'atas');
  if (k === 'atas' || k === S.ruang.jenis) return;
  const R = H.RUANG[k], baku = { jenis: k, L: R.L, W: R.W, H: R.H }; terap(H.ubahRuang(S, !ukuranSendiri && H.cekSusunan(S.sisi, baku).ok ? baku : { ...S.ruang, jenis: k })); P?.lihatRuang(true);
}
/** Ukuran plafon dalam mm, dibulatkan ke 10 cm dan dijaga di batasnya. */
function keUkuran(k, mm) {
  const v = jepit(Math.round(mm / 100) * 100, ...UKUR[k]); if (!Number.isFinite(v)) return segar();
  if (v !== S.ruang[k]) { ukuranSendiri = true; if (pandang === 'ruang') { alihkan(); dorong = 0; } terap(H.ubahRuang(S, { ...S.ruang, [k]: v })); } else segar();
  if (mm !== v && (mm < UKUR[k][0] || mm > UKUR[k][1])) pesan(`Ukurannya antara ${koma(UKUR[k][0] / 1000)} dan ${koma(UKUR[k][1] / 1000)} m.`);
}
const bukaRincian = (v) => { const r = $('[data-rincian]'); if (r.hidden === !v) return; r.hidden = !v; const buka = $$('[data-rincian-buka]'); buka.forEach((b) => b.setAttribute('aria-expanded', v)); (v ? $('h2', r) : buka.find((b) => b.offsetParent) || document.body).focus({ preventScroll: true }); };
function keTab(k) { $('#simulasi .copy').dataset.tab = k; $$('[data-tab-ke]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tabKe === k)); }
document.addEventListener('click', (e) => {
  const t = (q) => e.target.closest(q); let el;
  if ((el = t('[data-ruang] button'))) { keTampilan(el.dataset.k);
  } else if (t('[data-kosong]')) { terap({ ok: true, s: H.ubahRuang(H.awal(S.ruang.jenis, 1, []), S.ruang).s }); pesan(`Mulai dari satu track. ${tikus ? 'Klik' : 'Ketuk'} plafon untuk menambah.`); }
  else if ((el = t('[data-lampu] [data-k]'))) {
    siap = el.dataset.k; arahTunjuk(null); segarSiap();
    if (!e.detail && el.matches('.token')) pasang(H.tambah(S, siap)); // papan ketik: Enter langsung memasang
  }
  else if ((el = t('[data-ubah]'))) keUkuran(el.dataset.ubah, S.ruang[el.dataset.ubah] + +el.dataset.d);
  else if (t('[data-mode-hapus]')) { siap = siap === 'hapus' ? Object.values(wattKini)[1] : 'hapus'; pilih(null); segarSiap(); if (siap === 'hapus') pesan(`${tikus ? 'Klik' : 'Ketuk'} lampu atau track yang ingin dilepas.`); }
  else if ((el = t('[data-tab-ke]'))) keTab(el.dataset.tabKe);
  else if (t('[data-rincian-buka]')) bukaRincian($('[data-rincian]').hidden);
  else if ((el = t('[data-plafon-buka]'))) { const d = $('#atur-plafon'); d.hidden = !d.hidden; el.setAttribute('aria-expanded', !d.hidden); $('[data-plafon-kata]').textContent = d.hidden ? 'Ubah' : 'Tutup'; }
  else if (t('[data-rincian-tutup]')) bukaRincian(false);
  else if (t('[data-selesai]')) pilih(null);
  else if (t('[data-pandu-ke]')) keTampilan(pandu.tuju);
  else if ((el = t('[data-putus]'))) terap(H.geserPutus(S, el.dataset.putus, +el.dataset.d));
  else if ((el = t('[data-waktu] button'))) { if (el.dataset.nilai === waktu) return; alihkan(); waktu = el.dataset.nilai; siang = waktu === 'siang'; nyala = waktu !== 'mati'; segarNyala(); P?.saklar(nyala); P?.siang(siang); kotor = true; }
  else if (t('[data-hapus]')) { terap(H.hapus(S, terpilih)); pesan('Lampu dilepas.'); }
  else if (t('[data-urung]')) { const s = riwayat.pop(); if (s) { terap({ ok: true, s }, { catat: false }); pesan(''); } }
  else if ((el = t('[data-jumlah-d]'))) { if (terap(+el.dataset.jumlahD > 0 ? H.sambung(S) : H.hapusTrack(S, G.rel.length - 1))) getar(); }
  else if (t('[data-checkout]')) checkout();
  else if (t('[data-pandu-lewati]')) pandu.lewati();
  else if ((el = t('[data-coba]'))) { lepasCon = !lepasCon; el.setAttribute('aria-pressed', lepasCon); el.textContent = lepasCon ? 'Pasang connector' : 'Lepas connector'; $('[data-coba-teks]').textContent = lepasCon ? 'Track di kanan mati, walaupun masih menempel di plafon. Pasang lagi untuk menyalakannya.' : 'Kedua track tersambung, jadi semua lampu menyala.'; }
  else if ((el = t('[data-keranjang]'))) { if (masukkan(el)) pesan('Track, lampu, connector, dan power supply sudah masuk keranjang.'); }
  else if (t('[data-simpan]')) simpanDenah();
});
function segarNyala() { $$('[data-waktu] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.nilai === waktu)); }
let awalGeser = null;
document.addEventListener('input', (e) => {
  const i = e.target; if (i.type !== 'range') return;
  i.style.setProperty('--isi', ((i.value - i.min) / (i.max - i.min)) * 100 + '%');
  if (!awalGeser) awalGeser = S;
  if (i.dataset.sorotK) { const s = structuredClone(S), l = s.lampu.find((x) => x.id === terpilih); l[i.dataset.sorotK] = +i.value; terap({ ok: true, s }, { catat: false, seret: true }); $(`[data-baca="${i.id}"]`).textContent = i.value + '°'; }
});
document.addEventListener('change', (e) => {
  const i = e.target;
  if (i.dataset.ukuran) return keUkuran(i.dataset.ukuran, parseFloat(i.value.replace(',', '.')) * (parseFloat(i.value.replace(',', '.')) > 100 ? 10 : 1000));
  if (i.type !== 'range' || !awalGeser) return; riwayat.push(awalGeser); awalGeser = null; const f = e.target.id; terap({ ok: true, s: S }, { catat: false }); $('#' + f)?.focus({ preventScroll: true }); });
document.addEventListener('focusin', (e) => { if (e.target.dataset?.ukuran) e.target.select(); });
document.addEventListener('focusout', (e) => { if (e.target.dataset?.ukuran) setTimeout(segar); });
document.addEventListener('keydown', (e) => {
  const u = e.target.dataset?.ukuran;
  if (u && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); keUkuran(u, S.ruang[u] + (e.key === 'ArrowUp' ? 100 : -100)); e.target.value = koma(S.ruang[u] / 1000) + ' m'; return; }
  if (u) { if (e.key === 'Enter') e.target.blur(); return; }
  if (!terpilih || !bagianRakit() || /INPUT|A/.test(document.activeElement?.tagName)) return;
  const l = S.lampu.find((x) => x.id === terpilih);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); terap(H.geser(S, l.id, l.rel, l.pos + (e.key === 'ArrowLeft' ? -20 : 20))); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); terap(H.hapus(S, l.id)); }
  if (e.key === 'Escape') pilih(null);
});

const adegan = $$('.scene'), nama = adegan.map((a) => a.dataset.scene);
let vw = 1, vh = 1, tegak = false, bidang = { x: 0, y: 0, w: 1, h: 1 }, bidangDenah = bidang, letakBagian = [], kini = 0, dilihat = 0, maju = 0, serah = 1, putarPandang = 0, naikPandang = 0;
const bagianRakit = () => adegan[kini].hasAttribute('data-rakit') && serah > 0.5;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function ukuran() {
  if (!P) return;
  [vw, vh] = P.ukuran(); tegak = innerWidth <= 820 || innerWidth / innerHeight < 0.8; kotor = true;
  const r = $('[data-bingkai]').getBoundingClientRect(); bidang = { x: r.left, y: r.top, w: r.width, h: r.height };
  const a = tegak ? 58 : 76, b = tegak ? (innerHeight <= 720 && innerWidth <= 820 ? 10 : 58) : 62; bidangDenah = { x: r.left, y: r.top + a, w: r.width, h: r.height - a - b };
  letakBagian = adegan.map((s) => { const q = s.getBoundingClientRect(); return [q.top + scrollY, q.height]; }); segarPetunjuk();
}
/** tinggi terlihat sepenuh layar bila benda p x t meter harus muat di bidang, disisakan tepi piksel */
const muatkan = (p, t, tepi, r = bidang) => vh / Math.min((r.w - 2 * tepi) / p, (r.h - 2 * tepi) / t);
const lensa = (f) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) * vh / bidang.h));
function kamDenah() {
  let kx = 0, kz = 0, p = P.L, t = P.W;
  if (G.dinding) { const n = G.turun / 1000, [dx, dy] = G.dinding; if (dx) { p += n; kx = dx * n / 2; } else { t += n; kz = dy * n / 2; } }
  return { t: V(kx, P.H, kz), q: P.arahkan(V(0, 1, 0), V(0, 0, 0), V(0, 0, -1)), h: muatkan(p, t, tegak ? 24 : 44, bidangDenah), f: 9, r: bidangDenah, s: 0.015 };
}
/** Berdiri di depan ruang, lensa digeser ke atas: plafon dan track-nya mengisi separuh atas, garis tegak tetap lurus. */
function kamRuang() {
  const L = P.L, W = P.W, Hh = P.H, y = Math.min(0.9, Hh * 0.33), atas = 0.74, bawah = 0.27, sisi = (atas + bawah) / 2 * bidang.w / bidang.h;
  const jauh = W / 2 + Math.min((Hh - y) / (atas + 0.012), (L / 2 - 0.02) / sisi);
  const dari = V(Math.sin(putarPandang) * jauh, y + naikPandang * 3, W * 0.05 + Math.cos(putarPandang) * (jauh - W * 0.05)), ke = dari.clone().add(V(-Math.sin(putarPandang * 0.9), 0, -Math.cos(putarPandang * 0.9)).multiplyScalar(3));
  const total = (atas + bawah) * vh / bidang.h; return { t: ke, q: P.arahkan(dari, ke), h: total * 3, f: THREE.MathUtils.radToDeg(2 * Math.atan(total / 2)), r: bidang, s: atas / (atas + bawah) - 0.5 };
}
const kamTutor = (x, lebar, bawah = -0.42, samping = 0.25) => { const ke = V(x, P.H - 0.05, 0), f = 24; return { t: ke, q: P.arahkan(ke.clone().add(V(samping, bawah, 1)), ke), h: muatkan(lebar, tegak ? 0.2 : 0.4, tegak ? 8 : 10), f, r: bidang }; };
const T0 = { rel: 1, con: 1, psu: 1, arus: 1, lampu: 1, lepas: 0 };
/** Keadaan panggung di satu bagian pada kemajuan p. d: denah, m: ruang terlihat, a: arus terlihat */
function keadaan(i, p) {
  const g = (a, b) => jepit((p - a) / (b - a));
  switch (nama[i]) {
    case 'rel': return { kam: kamTutor(0, 2.5), d: 0, m: 0, a: 0, tut: { rel: g(0.02, 0.5), con: 0, psu: 0, arus: 0, lampu: 0, lepas: 0 } };
    case 'con': return { kam: kamTutor(0, lerp(0.62, 0.46, p), -0.6, 0.35), d: 0, m: 0, a: 0, tut: { rel: 1, con: g(0.05, 0.55), psu: 0, arus: 0, lampu: 0, lepas: 0 } };
    case 'psu': return { kam: kamTutor(-0.86, lerp(0.86, 0.74, p), -0.45, -0.3), d: 0, m: 0, a: 0, tut: { rel: 1, con: 1, psu: g(0.05, 0.6), arus: 0, lampu: 0, lepas: 0 } };
    case 'arus': return { kam: kamTutor(lerp(-0.5, 0.35, halus(g(0.1, 0.8))), 1.5, -0.55, 0.1), d: 0, m: 0, a: 0, tut: { rel: 1, con: 1, psu: 1, arus: g(0.08, 0.8), lampu: 0, lepas: 0 } };
    case 'tempel': return { kam: kamTutor(0.12, 1.8, -0.55, 0.45), d: 0, m: 0, a: 0, tut: { ...T0, polos: 1, lampu: g(0.04, 0.7) } };
    case 'coba': return { kam: kamTutor(0.12, 2, -0.45, 0.2), d: 0, m: 0, a: 0, tut: { ...T0, lepas: 1 } };
    default: return { kam: pandang === 'ruang' ? kamRuang() : kamDenah(), d: pandang === 'ruang' ? 0 : 1, m: 1, a: nama[i] === 'listrik' ? 1 : 0 };
  }
}
const campurKam = (a, b, t) => ({ t: a.t.clone().lerp(b.t, t), q: a.q.clone().slerp(b.q, t), h: Math.exp(lerp(Math.log(a.h), Math.log(b.h), t)), f: lerp(a.f, b.f, t), s: lerp(a.s || 0, b.s || 0, t), r: { x: lerp(a.r.x, b.r.x, t), y: lerp(a.r.y, b.r.y, t), w: lerp(a.r.w, b.r.w, t), h: lerp(a.r.h, b.r.h, t) } });
function sasaran() {
  let i0 = 0; const gulir = scrollY, kotak = letakBagian.map(([atas, h], i) => { const top = atas - gulir; if (top < innerHeight) i0 = i; return { top, height: h, bottom: top + h }; });
  kotak.forEach((r, i) => { const on = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.95, el = adegan[i]; if (el._in !== on) { el._in = on; el.classList.toggle('is-in', on); } });
  const r = kotak[i0], p = jepit(-r.top / Math.max(r.height - innerHeight, 1)), s = i0 === 0 ? 1 : jepit(1 - r.top / innerHeight);
  if (i0 !== dilihat && (i0 < dilihat || s > 0.02)) { dilihat = i0; if (pandang) alihkan(); pandang = null; P.lihatRuang(false); putarPandang = naikPandang = 0; segarPandang(); pesan(''); document.body.dataset.bagian = nama[i0]; if (terpilih) pilih(null); bukaRincian(false); }
  kini = i0; maju = p; serah = s;
  const kiniK = keadaan(i0, p); if (s >= 1) return { ...kiniK, tutor: !!kiniK.tut };
  const lalu = keadaan(i0 - 1, 1), t = halus(s);
  const tutor = lalu.tut && kiniK.tut ? true : kiniK.tut ? t > 0.5 : lalu.tut ? t < 0.42 : false;
  let tut = kiniK.tut || lalu.tut; if (lalu.tut && kiniK.tut && nama[i0] === 'rel') tut = t < 0.5 ? { ...T0, rel: 1 - t * 2, con: 1 - t * 2, psu: 1 - t * 2, arus: 0, lampu: 1 - t * 2 } : kiniK.tut;
  return { kam: campurKam(lalu.kam, kiniK.kam, t), d: lerp(lalu.d, kiniK.d, lalu.tut && !kiniK.tut ? 1 : t), m: lalu.m === kiniK.m ? kiniK.m : lerp(lalu.m, kiniK.m, jepit((t - 0.35) / 0.65)), a: lerp(lalu.a, kiniK.a, t), tut, tutor };
}
let loncat = false, dorong = 0, pudar = 0, lamaPudar = 0; const PUDAR = 420;
function alihkan() { if (loncat) return; loncat = true; if (P && K && !tenang && !document.hidden) { P.simpan(bidang); pudar = 1; lamaPudar = 0; dorong = 1; } }
let K = null; const lunak = { d: 1, m: 0, a: 0, lepas: 0, alir: 0 };

const wadahLabel = $('[data-label]'), garis = $('[data-ukur]'); let kolam = [];
function tulisLabel(daftar) {
  while (kolam.length < daftar.length) { const el = document.createElement('div'); el.className = 'lb'; wadahLabel.append(el); kolam.push(el); }
  const terpakai = []; // label yang bertabrakan turun satu baris
  kolam.forEach((el, i) => {
    const l = daftar[i]; el.hidden = !l; if (!l) return;
    const kls = 'lb' + (l.kelas ? ' lb--' + l.kelas : ''); if (el.className !== kls) el.className = kls; if (el._isi !== l.isi || el._kls !== kls) { el.innerHTML = l.isi; el._isi = l.isi; el._kls = kls; el._l = el.offsetWidth; el._t = el.offsetHeight; }
    const lebar = el._l, tinggi = el._t, x = jepit(l.x, bidang.x + lebar / 2 + 3, bidang.x + bidang.w - lebar / 2 - 3), y0 = jepit(l.y, bidang.y + tinggi / 2 + 3, bidang.y + bidang.h - tinggi / 2 - 3); let y = y0;
    for (let c = 0; c < 5 && terpakai.some((t) => Math.abs(t.x - x) < (t.l + lebar) / 2 + 4 && Math.abs(t.y - y) < (t.t + tinggi) / 2 + 2); c++) y += (l.y < bidang.y + bidang.h * 0.5 ? -1 : 1) * (tinggi + 4);
    terpakai.push({ x, y, l: lebar, t: tinggi }); if (l.tali) garis.insertAdjacentHTML('beforeend', `<line class="tali" x1="${x}" y1="${y}" x2="${l.tali[0]}" y2="${l.tali[1]}"/>`);
    el.style.transform = `translate(${(x - lebar / 2).toFixed(1)}px,${(y - tinggi / 2).toFixed(1)}px)`;
  });
}
function label() {
  const L = [], g = [], b = nama[kini], r = S.ruang, lx = r.L / 2, ly = r.W / 2;
  const ukur = (a, z, dx, dy, teks, geserX = 0, geserY = 0, kelas) => { const p = [a[0] + dx, a[1] + dy], q = [z[0] + dx, z[1] + dy], dt = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / dt * 5, ny = (q[0] - p[0]) / dt * 5; g.push(`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/><line x1="${p[0] - nx}" y1="${p[1] - ny}" x2="${p[0] + nx}" y2="${p[1] + ny}"/><line x1="${q[0] - nx}" y1="${q[1] - ny}" x2="${q[0] + nx}" y2="${q[1] + ny}"/>`); L.push({ x: (p[0] + q[0]) / 2 + geserX, y: (p[1] + q[1]) / 2 + geserY, isi: teks, kelas }); };
  if (serah > 0.85 && !P_tutor && lunak.d > 0.92) {
    const pl = (x, y) => P.diPlafon(x, y);
    if (b === 'simulasi') { const j = tegak ? 13 : 32; const [dx, dy] = G.dinding || [0, 0], sx = dx < 0 ? 1 : -1, sy = dy < 0 ? 1 : -1; /* ukuran pindah ke sisi yang tidak dipakai dinding */ ukur(pl(-lx, sy * ly), pl(lx, sy * ly), 0, sy * j, koma(r.L / 1000) + ' m', 0, 0, 'ukur'); ukur(pl(sx * lx, -ly), pl(sx * lx, ly), sx * j, 0, koma(r.W / 1000) + ' m', 0, 0, tegak ? 'ukur lb--tegak' : 'ukur'); }
    if (b === 'simulasi' && siap !== 'hapus' && !(seret?.mulai && /lampu|baru|psu|rig/.test(seret.jenis))) { // tempat track berikutnya
      const s = 5; const letakTanda = calon.map((c) => pl(...c.tengah)); if (!seret?.mulai) calon.forEach((c, i) => { const [x, y] = letakTanda[i]; if (!c.dinding && calon.some((d, k) => d.dinding && Math.hypot(letakTanda[k][0] - x, letakTanda[k][1] - y) < 18)) return; g.push(`<path class="sambung" d="M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}"/>`); });
      if (tunjuk?.a) { const p = pl(...tunjuk.a), q = pl(...tunjuk.b); g.push(`<line class="bakal" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" style="stroke-width:${Math.max(8, 0.114 * Math.hypot(q[0] - p[0], q[1] - p[1]))}"/>`); }
    }
    if (b === 'simulasi' && seret?.jenis === 'rig' && seret.mulai) {
      const k = G.kotak, cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2, j = G.jarak, c = (v) => koma(v / 1000, 2) + ' m';
      if (j.kiri > 250) ukur(pl(-lx, cy), pl(k.x0, cy), 0, 0, c(j.kiri)); if (j.kanan > 250) ukur(pl(k.x1, cy), pl(lx, cy), 0, 0, c(j.kanan));
      if (j.atas > 250) ukur(pl(cx, -ly), pl(cx, k.y0), 0, 0, c(j.atas)); if (j.bawah > 250) ukur(pl(cx, k.y1), pl(cx, ly), 0, 0, c(j.bawah));
    }
    if (b === 'listrik') {
      J.forEach((j) => { if (!j.psu) return; const p = P.diRel(j.psu.rel, j.psu.pos), u = G.rel[j.psu.rel].u, d = 34; const x = p[0] + (u[1] ? d + 40 : 0), y = p[1] + (u[1] ? 0 : p[1] > bidang.y + bidang.h * 0.5 ? d : -d); L.push({ x, y, tali: p, kelas: 'terang', isi: J.length > 1 ? 'Kabel jalur ' + j.huruf : 'Kabel bangunan' }); });
      S.putus.forEach((k) => { const i = G.titik.findIndex((t) => t.k === k), t = G.titik[i], p = titikLayar(t), u = G.rel[t.rel[0][0]].u, n = u[0] ? [0, 22] : [22, 0]; g.push(`<line class="pisah" x1="${p[0] - n[0]}" y1="${p[1] - n[1]}" x2="${p[0] + n[0]}" y2="${p[1] + n[1]}"/>`); L.push({ x: p[0] + (u[0] ? 0 : 60), y: p[1] + (u[0] ? 36 : 0), isi: 'pemisah' }); });
    }
  }
  if (tunjuk?.teks && !seret?.mulai) L.push({ x: tunjuk.x, y: tunjuk.y - 34, kelas: 'terang', isi: tunjuk.teks });
  garis.innerHTML = g.join(''); tulisLabel(L);
}
const titikLayar = (t) => { const [i, u] = t.rel[0]; return P.diRel(i, u ? 1013 : -13); };
let P_tutor = true;

let seret = null;
const jarakRuas = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = jepit(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t]; };
function relTerdekat(x, y) {
  let baik = null;
  G.rel.forEach((r) => { let lalu = P.diRel(r.i, 0, 20); for (let s = 1; s <= 10; s++) { const q = P.diRel(r.i, s * 100, 20), [d, t] = jarakRuas(x, y, lalu, q); if (!baik || d < baik.d) baik = { d, rel: r.i, pos: (s - 1 + t) * 100 }; lalu = q; } });
  return baik;
}
function kena(x, y, sentuh) {
  if (!P || !bagianRakit() || P_tutor) return null;
  const b = nama[kini], lega = sentuh ? 24 : 13, isi = [];
  if (b === 'listrik') { for (const k of S.putus) { const p = titikLayar(G.titik.find((t) => t.k === k)); if (Math.hypot(p[0] - x, p[1] - y) < lega + 10) return { jenis: 'pisah', k }; } }
  if (b === 'simulasi') S.lampu.forEach((l) => isi.push({ jenis: 'lampu', id: l.id, rel: l.rel, pos: l.pos, p: H.LAMPU[l.tipe].p }));
  if (b === 'simulasi' || b === 'listrik') S.psu.forEach((q, i) => isi.push({ jenis: 'psu', id: i, rel: q.rel, pos: q.pos, p: H.PSU[q.tipe].p }));
  let baik = null; isi.forEach((o) => { const [d] = jarakRuas(x, y, P.diRel(o.rel, o.pos - o.p / 2, 50), P.diRel(o.rel, o.pos + o.p / 2, 50)); if (d < lega && (!baik || d < baik.d)) baik = { ...o, d }; });
  if (b === 'simulasi') { // yang terdekat dengan jari yang dipegang: tanda tambah, celah kosong di track, atau lampunya
    const r = relTerdekat(x, y), tanda = lunak.d > 0.9 && siap !== 'hapus' ? Math.min(1e9, ...calon.map((c) => { const p = P.diPlafon(...c.tengah); return Math.hypot(p[0] - x, p[1] - y); })) : 1e9;
    if (tanda < r.d) return { jenis: 'rig' };
    if (baik && baik.d < r.d + 4) return baik; if (r.d < lega + 5) return { jenis: 'track', rel: r.rel, pos: r.pos };
    if (lunak.d > 0.9 && diPlafon(x, y)) return { jenis: 'rig' }; // bidang plafon: klik menambah track, seret menggeser seluruh rakitan
    return null;
  }
  if (baik) return baik;
  return null;
}
const diPlafon = (x, y) => { const d = P.keDenah(x, y); return (Math.abs(d[0]) <= S.ruang.L / 2 && Math.abs(d[1]) <= S.ruang.W / 2) || calonDinding(x, y); };
const calonDinding = (x, y) => calon.find((c) => { if (!c.dinding) return false; const p = P.diPlafon(...c.tengah); return Math.hypot(p[0] - x, p[1] - y) < 20; });
/** Track yang akan terpasang bila plafon diklik di titik layar ini. */
const bakalTrack = (x, y) => { const c = calonDinding(x, y); return c ? { ok: true, ...c } : H.ruasDekat(S, ...P.keDenah(x, y)); };
/** Pasang hasil H.tambah; Spotlight baru langsung menghadap dinding terdekat. */
function pasang(h) {
  if (h.ok) { const l = h.s.lampu.find((x) => x.id === h.id); if (H.LAMPU[l.tipe].jenis === 'spot') H.arahkanKeDinding(h.s, l); }
  if (!terap(h)) return false; pilih(null); getar(); return true;
}
let tunjuk = null, kunciTunjuk = '';
function arahTunjuk(e) {
  let b = null;
  if (e && tikus && P && !diPanel(e.target) && nama[kini] === 'simulasi') {
    const x = e.clientX, y = e.clientY, h = kena(x, y, false);
    if (siap === 'hapus') { if (h?.jenis === 'lampu') b = { teks: 'Lepas ' + H.LAMPU[S.lampu.find((l) => l.id === h.id).tipe].nama }; else if (h?.jenis === 'track') b = { teks: 'Lepas track' }; }
    else if (h?.jenis === 'lampu' || h?.jenis === 'psu') b = { teks: 'Seret untuk memindahkan' };
    else if (h?.jenis === 'track') { const q = H.tambah(S, siap, h.rel, Math.round(h.pos / 10) * 10); b = q.ok ? { teks: 'Pasang ' + H.LAMPU[siap].nama, lampu: q.s.lampu.find((l) => l.id === q.id) } : { teks: q.alasan }; }
    else if (h?.jenis === 'rig') { const q = bakalTrack(x, y); if (q.ok) b = { teks: q.dinding ? 'Turun ke dinding' : 'Tambah track', a: q.a, b: q.b }; }
    if (b) { b.x = x; b.y = y; }
  }
  const k = b ? JSON.stringify(b) : ''; if (k === kunciTunjuk) return;
  kunciTunjuk = k; tunjuk = b; P?.bayangan(b?.lampu ? siap : null, b?.lampu); kotor = true;
}
const diPanel = (t) => t.closest?.('.copy, .pil, .pandu, .nav, .kaki, .label-panggung');
function turun(e) {
  if (e.button || !P) return;
  const gbr = e.target.closest?.('.token'), pegangan = e.target.closest?.('.token__gbr');
  if (gbr && (e.pointerType === 'mouse' || pegangan)) { seret = { jenis: 'baru', tipe: gbr.dataset.k, x0: e.clientX, y0: e.clientY, mulai: false, S0: S }; return; }
  if (diPanel(e.target)) return;
  arahTunjuk(null);
  const h = kena(e.clientX, e.clientY, e.pointerType !== 'mouse');
  seret = { jenis: 'kosong', ...h, x0: e.clientX, y0: e.clientY, mulai: false, S0: S, sentuh: e.pointerType !== 'mouse' };
  if (h?.jenis === 'rig') { const d = P.keDenah(e.clientX, e.clientY); seret.dx = G.pos.x - d[0]; seret.dy = G.pos.y - d[1]; }
  if (h?.jenis === 'lampu' && siap !== 'hapus') pilih(h.id);
}
function gerak(e) {
  if (!seret) { const h = tikus && P && !diPanel(e.target) ? kena(e.clientX, e.clientY, false) : null; document.body.classList.toggle('is-raih', /lampu|psu|pisah/.test(h?.jenis)); document.body.classList.toggle('is-tunjuk', nama[kini] === 'simulasi' && /track|rig/.test(h?.jenis)); arahTunjuk(e); return; }
  const x = e.clientX, y = e.clientY;
  if (!seret.mulai) { if (Math.hypot(x - seret.x0, y - seret.y0) < 6) return; if (seret.jenis === 'kosong' && seret.sentuh) return; seret.mulai = true; document.body.classList.add('is-seret'); if (seret.jenis === 'baru') { seret.hantu = document.createElement('div'); seret.hantu.className = 'hantu'; seret.hantu.textContent = H.LAMPU[seret.tipe].nama; document.body.append(seret.hantu); siap = seret.tipe; segarSiap(); } }
  const o = { catat: false, seret: true };
  if (seret.jenis === 'baru') {
    seret.hantu.style.transform = `translate(${x + 14}px,${y + 14}px)`;
    const r = bagianRakit() ? relTerdekat(x, y) : null; seret.h = null;
    if (r && r.d < 70 && !(x > bidang.x + bidang.w)) { const h = H.tambah(seret.S0, seret.tipe, r.rel, r.pos); seret.h = h; if (h.ok) { const l = h.s.lampu.find((q) => q.id === h.id); P.bayangan(seret.tipe, l); seret.hantu.textContent = H.LAMPU[seret.tipe].nama; } else { P.bayangan(seret.tipe, null); seret.hantu.textContent = h.alasan; } }
    else { P.bayangan(seret.tipe, null); seret.hantu.textContent = H.LAMPU[seret.tipe].nama; }
    kotor = true;
  }
  if (seret.jenis === 'lampu' || seret.jenis === 'psu') {
    const r = relTerdekat(x, y); seret.lepas = seret.jenis === 'lampu' && r.d > 95;
    if (seret.lepas) return pesan('Lepaskan di sini untuk melepas lampu.', 900);
    const h = seret.jenis === 'lampu' ? H.geser(S, seret.id, r.rel, r.pos) : H.geserPsu(S, seret.id, r.rel, r.pos);
    if (h.ok) { terap(h, o); seret.tolak = null; } else seret.tolak = h.alasan;
  }
  if (seret.jenis === 'track' && lunak.d > 0.9) { // satu track dipindah bersama lampunya; dibawa ke luar plafon berarti dilepas
    const d = P.keDenah(x, y), r = H.ruasDekat(seret.S0, d[0], d[1], seret.rel); seret.lepas = !!r.luar;
    if (r.luar) { tunjuk = null; kotor = true; return pesan('Lepaskan di sini untuk melepas track.', 900); }
    tunjuk = r.ok ? { a: r.a, b: r.b } : null; seret.ke = r; kotor = true;
  }
  if (seret.jenis === 'rig') { const d = P.keDenah(x, y); terap(H.pindah(S, Math.round((d[0] + seret.dx) / 10) * 10, Math.round((d[1] + seret.dy) / 10) * 10), o); }
  if (seret.jenis === 'pisah') { let baik = null; G.titik.forEach((t) => { const p = titikLayar(t), d = Math.hypot(p[0] - x, p[1] - y); if (!baik || d < baik.d) baik = { d, k: t.k }; }); if (baik && baik.k !== seret.k && !S.putus.includes(baik.k)) { const h = H.pindahPutus(S, seret.k, baik.k); if (h.ok) { terap(h, o); seret.k = baik.k; seret.tolak = null; } else seret.tolak = h.alasan; } }
  if (seret.jenis === 'kosong' && lunak.d < 0.1 && bagianRakit()) { putarPandang = jepit(putarPandang - (x - (seret.xl ?? seret.x0)) * 0.004, -0.75, 0.45); naikPandang = jepit(naikPandang + (y - (seret.yl ?? seret.y0)) * 0.002, -0.14, 0.2); seret.xl = x; seret.yl = y; }
}
function naik(e) {
  if (!seret) return; const q = seret; seret = null; document.body.classList.remove('is-seret'); q.hantu?.remove(); P.bayangan(null); kotor = true;
  tunjuk = null; kunciTunjuk = '';
  if (!q.mulai) {
    if (e.type === 'pointercancel' || !bagianRakit() || nama[kini] !== 'simulasi') { if (q.jenis === 'kosong') pilih(null); return; }
    if (siap === 'hapus') { const h = q.jenis === 'lampu' ? H.hapus(S, q.id) : q.jenis === 'track' ? H.hapusTrack(S, q.rel) : null; if (h) { if (terap(h)) getar(); } else if (q.jenis === 'psu') pesan('Power supply terpasang otomatis, jadi tidak bisa dilepas.'); return; }
    if (q.jenis === 'track') { pasang(H.tambah(S, siap, q.rel, q.pos)); return; }
    if (q.jenis === 'rig') { if (terpilih) return pilih(null); const c = bakalTrack(e.clientX, e.clientY); if (terap(c.ok ? H.tambahTrack(S, c.e) : c)) getar(); return; }
    if (q.jenis === 'kosong') { pilih(null); if (pandang === 'ruang') pesan('Klik track untuk memasang lampu. Track ditambah di Tampak atas.'); } return;
  }
  if (e.type === 'pointercancel') { if (S !== q.S0) terap({ ok: true, s: q.S0 }, { catat: false }); return; }
  if (q.jenis === 'baru') { cegahKlik = true; setTimeout(() => { cegahKlik = false; }, 60); if (q.h) pasang(q.h); return; }
  if (q.jenis === 'track') { if (q.lepas) terap(H.hapusTrack(S, q.rel)); else if (q.ke) { if (q.ke.ok) { if (terap(H.pindahTrack(S, q.rel, q.ke.e))) getar(); } else pesan(q.ke.alasan); } return; }
  if (q.lepas) { riwayat.push(q.S0); terap(H.hapus(S, q.id), { catat: false }); pesan('Lampu dilepas.'); return; }
  if (S !== q.S0) { riwayat.push(q.S0); terap({ ok: true, s: S }, { catat: false }); if (q.jenis !== 'lampu') pilih(null); else segarSorot(); getar(); }
  if (q.tolak) pesan(q.tolak);
}
let cegahKlik = false, gerakTunda = null; // gerakan tikus diolah sekali tiap gambar
document.addEventListener('click', (e) => { if (cegahKlik) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('pointerdown', turun); addEventListener('pointermove', (e) => { gerakTunda = { clientX: e.clientX, clientY: e.clientY, target: e.target }; }); addEventListener('pointerup', (e) => { if (gerakTunda) { gerak(gerakTunda); gerakTunda = null; } naik(e); }); document.addEventListener('pointerleave', () => arahTunjuk(null)); addEventListener('pointercancel', naik);
addEventListener('touchstart', (e) => { const t = e.touches[0]; if (e.touches.length === 1 && !diPanel(e.target) && kena(t.clientX, t.clientY, true)) e.preventDefault(); }, { passive: false });

function denahSvg() {
  const r = S.ruang, sk = 900 / Math.max(r.L, r.W * 1.15), ox = 150, oy = 190, pw = r.L * sk, ph = r.W * sk, X = (v) => ox + (v + r.L / 2) * sk, Y = (v) => oy + (v + r.W / 2) * sk;
  const d = H.daftarBarang(S, harga), o = [], tx = (x, y, s, isi, l = '') => o.push(`<text x="${x}" y="${y}" font-size="${s}" ${l}>${isi}</text>`);
  tx(60, 70, 34, 'Denah track light, tampak atas'); tx(60, 106, 19, `${H.RUANG[r.jenis].nama}, plafon ${koma(r.L / 1000, 2)} x ${koma(r.W / 1000, 2)} m, tinggi ${koma(r.H / 1000, 2)} m. Rakitan ${koma(G.lx / 1000, 2)} x ${koma(G.ly / 1000, 2)} m.`);
  o.push(`<rect x="${ox}" y="${oy}" width="${pw}" height="${ph}" fill="none" stroke="#111" stroke-width="3"/>`);
  const uk = (x1, y1, x2, y2, t) => { const dt = x1 === x2; o.push(`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#777" stroke-width="1.500"/>`, ...[[x1, y1], [x2, y2]].map(([x, y]) => `<path d="${dt ? `M${x - 6} ${y}h12` : `M${x} ${y - 6}v12`}" stroke="#777" stroke-width="1.500"/>`)); const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; tx(mx, my - 6, 17, t, `text-anchor="middle" fill="#444" ${dt ? `transform="rotate(-90 ${mx} ${my})"` : ''}`); };
  uk(ox, oy - 30, ox + pw, oy - 30, koma(r.L / 1000, 2) + ' m'); uk(ox - 40, oy, ox - 40, oy + ph, koma(r.W / 1000, 2) + ' m');
  const k = G.kotak, cy = Y((k.y0 + k.y1) / 2), cx = X((k.x0 + k.x1) / 2);
  if (G.jarak.kiri > 200) uk(ox, cy, X(k.x0), cy, koma(G.jarak.kiri / 1000, 2) + ' m'); if (G.jarak.atas > 200) uk(cx, oy, cx, Y(k.y0), koma(G.jarak.atas / 1000, 2) + ' m');
  const lampuNo = {};
  G.rel.forEach((q) => { // rel di dinding digambar rebah ke luar
    const p = (s) => { const a = q.p.map((v, i) => v + q.u[i] * s); return q.dinding ? [X(q.dinding[0] ? q.dinding[0] * (r.L / 2 + a[2]) : a[0]), Y(q.dinding[1] ? q.dinding[1] * (r.W / 2 + a[2]) : a[1])] : [X(a[0]), Y(a[1])]; };
    const g = (s0, s1, w, f, st = '') => { const a = p(s0), b = p(s1); o.push(`<path d="M${a}L${b}" stroke="${f}" stroke-width="${w}" ${st}/>`); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    g(0, 1000, 6, '#999');
    S.lampu.filter((l) => l.rel === q.i).forEach((l) => { const L = H.LAMPU[l.tipe], c = g(l.pos - L.p / 2, l.pos + L.p / 2, 15, '#222'); lampuNo[l.tipe] ??= Object.keys(lampuNo).length + 1; tx(c[0], c[1] + 4.500, 13, lampuNo[l.tipe], 'text-anchor="middle" fill="#fff"'); });
    S.psu.forEach((z, i) => { if (z.rel !== q.i) return; const c = g(z.pos - H.PSU[z.tipe].p / 2, z.pos + H.PSU[z.tipe].p / 2, 19, '#c2410c'); tx(c[0], c[1] + 5, 14, 'P' + (i + 1), 'text-anchor="middle" fill="#fff"'); });
  });
  G.titik.forEach((t) => { if (S.putus.includes(t.k) && !t.p[2]) { const x = X(t.p[0]), y = Y(t.p[1]), u = G.rel[t.rel[0][0]].u; o.push(`<path d="${u[0] ? `M${x} ${y - 24}v48` : `M${x - 24} ${y}h48`}" stroke="#c2410c" stroke-width="4"/>`); } });
  const turunan = G.turun * sk; let y = oy + ph + 56 + (G.dinding?.[1] > 0 ? turunan : 0);
  S.psu.forEach((q, i) => { tx(60, y, 19, `P${i + 1}: ${H.PSU[q.tipe].nama}. Kabel listrik bangunan masuk di sini, ${jarakPsu(q)}.`); y += 30; });
  if (S.putus.length) { tx(60, y, 19, 'Garis oranye: pemisah jalur. Connector sengaja tidak dipasang di titik ini.'); y += 30; }
  Object.entries(lampuNo).forEach(([t, n]) => { tx(60, y, 19, `${n}: ${H.LAMPU[t].nama}, ${H.LAMPU[t].w}W`); y += 28; });
  y += 20; d.baris.forEach((b) => { tx(60, y, 19, barang(b.id).nama); tx(430, y, 19, b.n + ' buah'); y += 28; });
  tx(60, y + 24, 16, 'XIONCO Hardware. Ukuran dalam meter. Periksa ukuran ruang sebelum memasang.', 'fill="#666"');
  const lebar = Math.max(1100, ox + pw + 60 + (G.dinding?.[0] > 0 ? turunan : 0)), tinggi = y + 60;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${tinggi}" viewBox="0 0 ${lebar} ${tinggi}" font-family="IBM Plex Sans, Segoe UI, Arial, sans-serif" fill="#111"><rect width="100%" height="100%" fill="#fff"/>${o.join('')}</svg>`, lebar, tinggi };
}
async function simpanDenah() {
  const { svg, lebar, tinggi } = denahSvg(), g = new Image(); g.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await g.decode();
  const c = document.createElement('canvas'); c.width = lebar * 2; c.height = tinggi * 2; c.getContext('2d').drawImage(g, 0, 0, c.width, c.height);
  const a = document.createElement('a'); a.download = 'denah-track-light.png'; a.href = c.toDataURL('image/png'); a.click();
}

akar.classList.toggle('no-3d', !P); document.body.dataset.bagian = 'simulasi'; keTab('lampu'); ukuran(); segar(); segarNyala();
if (P) {
  const warna = () => { const g = getComputedStyle(akar); P.warna(g.getPropertyValue('--tanda').trim(), g.getPropertyValue('--teks').trim()); kotor = true; };
  ukuran(); warna(); P.rakitan(S, G, J); document.addEventListener('tema', warna); addEventListener('resize', ukuran); addEventListener('load', ukuran); document.fonts?.ready.then(() => { kolam.forEach((el) => { el._isi = null; }); ukuran(); }); document.addEventListener('keranjang', () => segarKeranjang()); addEventListener('pageshow', () => segarKeranjang());
  let lenis = null; if (tikus && !tenang && !kueri.has('nolenis')) lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); const y = t.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: tenang ? 'auto' : 'smooth' }); }));
  const alat = $('[data-alat]');
  P.pasangKamera(kamRuang()); await P.siapkan(); P.pasangKamera(kamRuang()); P.hangatkan(bidang); P.lihatRuang(false); akar.classList.add('is-siap');
  let lalu = performance.now(), pertama = true, tandaLama = '';
  const bingkai = (t) => {
    requestAnimationFrame(bingkai); const jeda = t - lalu, dt = Math.min(jeda / 1000, 0.05); lalu = t; lenis?.raf(t); if (document.hidden) return;
    if (gerakTunda) { const e = gerakTunda; gerakTunda = null; gerak(e); }
    if (P.antre) { // hitungan cahaya: banyak sekaligus selama gambar lama masih ditahan, satu-satu bila orang sedang merakit
      const tahan = pudar === 1; P.kerja(tenang ? 1e9 : tahan ? 2 : 1); if (tahan && P.antre) return; if (pandang === 'ruang') kotor = true;
    }
    if (pudar) { lamaPudar += Math.min(jeda, 34); const x = jepit(lamaPudar / PUDAR); pudar = x < 1 ? 1 - x * x * (3 - 2 * x) || 0.9999 : 0; P.pudar(pudar); kotor = true; }
    const s = sasaran(), langsung = pertama || tenang || loncat;
    const ikut = langsung ? 1 : 1 - Math.exp(-dt / 0.1), ikut2 = langsung ? 1 : 1 - Math.exp(-dt / 0.14);
    dorong = dorong < 0.002 ? 0 : dorong * Math.exp(-dt / 0.22);
    P_tutor = s.tutor; K = K && !langsung ? campurKam(K, s.kam, ikut) : s.kam;
    lunak.d = s.tutor ? 1 : lerp(lunak.d, s.d, ikut2); lunak.m = lerp(lunak.m, s.m, ikut2); lunak.a = lerp(lunak.a, s.a, ikut2);
    const cobaK = nama[kini] === 'coba' ? (lepasCon ? 1 : 0) : 0; lunak.lepas = lerp(lunak.lepas, cobaK, tenang ? 1 : 1 - Math.exp(-dt / 0.12));
    if (nama[kini] === 'listrik' && serah > 0.6) { if (!mulaiAlir) mulaiAlir = t; } else mulaiAlir = 0;
    lunak.alir = tenang ? 1 : mulaiAlir ? jepit((t - mulaiAlir) / 1600) : lunak.a > 0.02 ? lunak.alir : 0;
    const tanda = [K.t.x, K.t.y, K.t.z, K.q.x, K.q.y, K.q.z, K.q.w, K.h, K.f, K.s || 0, dorong, lunak.d, lunak.m, lunak.a, lunak.lepas, lunak.alir].map((v) => v.toFixed(4)).join() + JSON.stringify(s.tut || 0) + s.tutor + kini + (serah > 0.85) + bidang.w + bidang.h;
    if (tanda !== tandaLama || kotor || P.bergerak) {
      tandaLama = tanda; const segarBayang = kotor || P.bergerak || langsung; kotor = false;
      const d = lunak.d < 0.001 ? 0 : lunak.d > 0.999 ? 1 : lunak.d;
      P.suasana({ d, muncul: s.tutor ? 0 : lunak.m, arus: lunak.a, aliran: keluar(lunak.alir), tutor: s.tutor, dt, langsung, bayang: segarBayang });
      if (s.tutor) P.tutorial({ ...s.tut, lepas: lunak.lepas });
      P.pasangKamera(dorong ? { ...K, h: K.h * (1 - 0.05 * dorong) } : K); P.gambar(bidang); label(); hitungGambar++;
    }
    loncat = pertama = false;
    const rakit = nama[kini] === 'simulasi'; if (alat._ada !== rakit) { alat._ada = rakit; alat.classList.toggle('is-ada', rakit); }
    const u = letakBagian[letakBagian.length - 1], usai = u[0] + u[1] - scrollY < innerHeight * 0.9; if (usai !== akar.classList.contains('is-usai')) akar.classList.toggle('is-usai', usai);
    pandu.cek(rakit ? nama[kini] : '');
    if (!akar.classList.contains('is-ready')) akar.classList.add('is-ready');
  };
  requestAnimationFrame(bingkai);
}
let hitungGambar = 0;
if (kueri.has('uji')) window.__rel = { get S() { return S; }, get G() { return G; }, get J() { return J; }, get n() { return hitungGambar; }, get lunak() { return lunak; }, pandu, P, H, terap, pilih, kena, relTerdekat, denahSvg, bidang: () => bidang, ke(k, p = 0.4) { const a = $('#' + k); scrollTo(0, a.offsetTop + (a.offsetHeight - innerHeight) * p); } };
