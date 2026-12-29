import Lenis from 'lenis';
import * as H from './hitung.js';
import { THREE, buatPanggung, lerp, jepit, halus, keluar } from './panggung.js';
import { api, barang, rp, terbang } from '../aset/keranjang.js';
import { WA_NOMOR } from '../aset/katalog.js';

const $ = (q, a = document) => a.querySelector(q), $$ = (q, a = document) => [...a.querySelectorAll(q)];
const akar = document.documentElement, kueri = new URLSearchParams(location.search);
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches || kueri.has('snap');
const tikus = matchMedia('(hover: hover) and (pointer: fine)').matches;
const harga = (id) => barang(id).harga;
const koma = (v, d = 1) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const TAMBAH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M8 2v12"/></svg>', KURANG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12"/></svg>', LANJUT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2.500 11.500 8 6 13.500"/></svg>';

let P = null;
try { P = buatPanggung($('#stage'), innerWidth <= 820 || (navigator.deviceMemory || 8) < 4); } catch (e) { console.error(e); }

/** Rakitan pembuka = gambar rancangan: tiga track mendatar, satu turun di kanan, empat lampu. */
function contoh() {
  let s = H.awal('tamu', 3, []); s = H.pindah(s, 0, -1350).s;
  const g0 = H.susun(s), kanan = Math.max(...g0.rel.map((r) => r.p[0] + r.u[0] * 1000)), turun = H.calonTrack(s).find((c) => !c.dinding && !c.lurus && c.tengah[0] > kanan - 100 && c.tengah[1] > g0.rel[0].p[1]);
  if (turun) { const h = H.tambahTrack(s, turun.e); if (h.ok) s = h.s; }
  const g = H.susun(s), datar = g.rel.filter((r) => r.u[0]).sort((a, b) => a.p[0] - b.p[0]), tegak = g.rel.find((r) => r.u[1]), di = (r, m) => (r.u[0] < 0 || r.u[1] < 0 ? 1000 - m : m);
  for (const [t, r, m] of [['tr-grille-12', datar[0], 800], ['tr-spot-9', datar[1], 780], ['tr-grille-12', tegak, 430], ['tr-spot-9', tegak, 830]]) { if (!r) continue; const h = H.tambah(s, t, r.i, di(r, m)); if (h.ok) s = h.s; }
  s.lampu.forEach((l) => { if (H.LAMPU[l.tipe].jenis === 'spot') H.arahkanKeDinding(s, l); }); return s;
}
let S = contoh(), G = H.susun(S), J = H.rincianJalur(S);
let tujuRuang = null, ukuranSendiri = false, calon = H.calonTrack(S), siap = 'tr-grille-12', terpilih = null, relPilih = null, tabKini = 'track', siang = false, nyala = true, waktu = 'malam', ubahTerakhir = 0, pandang = null, lepasCon = false;
const riwayat = [];
let kotor = true, mulaiAlir = 0;

const pesan = (() => { let t; const el = $('[data-pesan]'); return (teks, lama = 4200) => { el.textContent = teks || ''; el.classList.toggle('is-on', !!teks); clearTimeout(t); if (teks) t = setTimeout(() => el.classList.remove('is-on'), lama); }; })();
const getar = () => { try { navigator.vibrate?.(8); } catch { /* tanpa getar */ } };

/** Terapkan hasil perubahan. catat: simpan untuk Urungkan. seret: gambar ringan, panel menyusul saat dilepas. */
function terap(h, { catat = true, seret = false } = {}) {
  if (!h.ok) { pesan(h.alasan); return false; }
  if (catat) { riwayat.push(S); if (riwayat.length > 60) riwayat.shift(); }
  const putusLama = S.putus.length;
  S = h.s; G = H.susun(S); J = H.rincianJalur(S); relPilih = null; if (!seret) calon = H.calonTrack(S);
  if (terpilih && !S.lampu.some((l) => l.id === terpilih)) pilih(null);
  P?.rakitan(S, G, J, seret); kotor = true; ubahTerakhir = performance.now();
  if (seret) segarHitungan(); else segar();
  if (h.lepas) pesan(`${h.lepas} lampu ikut terlepas. Tekan Urungkan untuk mengembalikan.`);
  else if (h.susut) pesan('Sebagian track dilepas supaya muat di plafon ini.');
  else if (!seret && S.putus.length > putusLama) pesan(`Totalnya lewat 200W, jadi jalur dibagi ${J.length}. Tiap jalur punya power supply sendiri.`, 5200);
  return true;
}
const pilih = (id) => { terpilih = id; relPilih = null; segarLepas(); P?.pilih(id); kotor = true; segarSorot(); };

const pilihTrack = (i) => { if (terpilih) pilih(null); relPilih = relPilih === i ? null : i; kotor = true; segarLepas(); };
function segarLepas() { const b = $('[data-lepas-track]'); b.hidden = relPilih === null; b.disabled = G.rel.length < 2; }

$('[data-ruang]').innerHTML = Object.entries(H.RUANG).map(([k, r]) => `<button type="button" data-k="${k}" >${r.nama}</button>`).join('');
const FOTO = Object.fromEntries(Object.keys(H.LAMPU).map((k) => [k, `lampu/${k}.webp`]));
/** Empat jenis lampu dalam kisi 2 x 2; watt jenis yang terpilih ada di bawahnya. */
const GUNA = { Floodlight: 'Cahaya rata memanjang', Grille: 'Deretan titik cahaya', 'Folding Grille': 'Arahnya bisa ditekuk', Spotlight: 'Menyorot satu titik' };
const JENIS = Object.entries(H.LAMPU).reduce((m, [k, l]) => { const n = l.nama.replace(/ \d+$/, ''); (m[n] ??= []).push(k); return m; }, {}), wattKini = Object.fromEntries(Object.entries(JENIS).map(([n, k]) => [n, k[0]]));
$('[data-lampu]').innerHTML = `<div class="ubin-deret">${Object.entries(JENIS).map(([n, isi]) => `<button type="button" class="token" data-jenis="${n}" data-k="${isi[0]}" aria-label="${n}"><span class="token__gbr"><img src="${FOTO[isi[0]] || ''}" alt="" draggable="false"></span><span class="token__nama">${n}</span><span class="token__guna">${GUNA[n] || ''}</span></button>`).join('')}</div><div class="baris"><span class="daya">Daya</span><span class="daya-guna" data-guna></span><div class="segmen" role="group" aria-label="Daya lampu" data-watt-pilih></div></div><p data-petunjuk></p>`;

function segarHitungan() {
  const n = G.rel.length, d = H.daftarBarang(S, harga);
  $('[data-rakitan-isi]').textContent = `${n} track, ${S.lampu.length} lampu, ${H.totalWatt(S)}W`; $('[data-harga]').textContent = rp(d.total);
  return d;
}
const namaBarang = (id) => H.LAMPU[id]?.nama || H.PSU[id]?.nama || (id === 'tr-rail' ? 'Track 1 meter' : H.NAMA_CON[Object.keys(H.CON).find((k) => H.CON[k] === id)]);
/** Bar alat menandai pandangan sekarang, panel menandai ruangannya. */
function segarPandang() {
  document.body.dataset.pandang = pandang || 'atas';
  const r = tujuRuang || S.ruang.jenis;
  $$('[data-ruang] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === r));
  $$('[data-pandang-ke]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pandangKe === (pandang || 'atas')));
  segarPetunjuk();
}
/** Judul daftar lampu sekaligus petunjuknya, mengikuti keadaan sekarang. */
function segarPetunjuk() {
  $('[data-petunjuk-track]').textContent = tikus ? 'Arahkan kursor ke plafon, lalu klik. Satu track panjangnya 1 meter.' : 'Ketuk plafon di samping track yang ada. Satu track panjangnya 1 meter.';
  $('[data-petunjuk]').textContent = `${tikus ? 'Klik' : 'Ketuk'} track untuk memasang.`;
}
const UKUR = { L: [2000, 10000], W: [2000, 8000], H: [2400, 4000] };
function segar() {
  const r = S.ruang, d = segarHitungan();
  $$('[data-urung]').forEach((b) => { b.disabled = !riwayat.length; });
  segarPandang();
  for (const k of ['L', 'W', 'H']) { const i = $('#g-' + k); if (document.activeElement !== i) i.value = koma(r[k] / 1000) + ' m'; $$(`[data-ubah="${k}"]`).forEach((b) => b.setAttribute('aria-disabled', b.dataset.d > 0 ? r[k] >= UKUR[k][1] : r[k] <= UKUR[k][0])); }
  $$('[data-kosong]').forEach((b) => { b.disabled = G.rel.length === 1 && !S.lampu.length; });
  $('[data-jumlah-rel]').textContent = G.rel.length; $('[data-jumlah-d="-1"]').setAttribute('aria-disabled', G.rel.length < 2); $('[data-jumlah-d="1"]').setAttribute('aria-disabled', !calon.length);
  const ikut = d.baris.filter((b) => /^tr-(con|ps)/.test(b.id));
  $('[data-otomatis]').textContent = ikut.length ? 'Ikut otomatis: ' + ikut.map((b) => (H.PSU[b.id] ? (b.n > 1 ? b.n + ' ' : '') + H.PSU[b.id].nama : `${b.n} ${namaBarang(b.id)}`)).join(', ') + '.' : '';
  segarKeranjang(d);
  segarSiap(); segarListrik(d); segarSorot(); segarDaftar(d);
}
let jenisKini = 'Grille';
function segarSiap() {
  $$('.token').forEach((t) => {
    const n = t.dataset.jenis, isi = JENIS[n], on = isi.includes(siap); if (on) { wattKini[n] = siap; jenisKini = n; }
    t.setAttribute('aria-pressed', on); if (t.dataset.k !== wattKini[n]) { t.dataset.k = wattKini[n]; $('img', t).src = FOTO[wattKini[n]]; }
  });
  const isi = JENIS[jenisKini], w = $('[data-watt-pilih]'); $('[data-guna]').textContent = GUNA[jenisKini] || '';
  if (w.dataset.j !== jenisKini) { w.dataset.j = jenisKini; w.innerHTML = isi.map((k) => `<button type="button" data-k="${k}" aria-label="${jenisKini} ${H.LAMPU[k].w} watt">${H.LAMPU[k].w}W</button>`).join(''); }
  $$('button', w).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === siap));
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
  const el = $('[data-sorot]'), l = S.lampu.find((x) => x.id === terpilih); el.hidden = !l; if (!l) return;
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
  location.href = '../produk/#keranjang';
}

const pandu = (() => {
  const el = $('[data-pandu]'), teks = $('p', el); let tahap = 0, selesai = false;
  try { selesai = !kueri.has('pandu') && localStorage.getItem('xh-rel-pandu') === '1'; } catch { /* selalu tampil */ }
  const TUJU = { 1: ['ruang', 'Lihat cahayanya di ruangan'], 2: ['atas', 'Kembali untuk merakit'] };
  const taruh = () => { const r = $(`[data-pandang-ke="${TUJU[tahap][0]}"]`).getBoundingClientRect(), l = el.offsetWidth, x = jepit(r.left + r.width / 2 - l / 2, 12, innerWidth - l - 12); el.style.cssText = `left:${x}px;top:${r.bottom + 14}px;--x:${r.left - x + r.width / 2}px`; };
  const ke = (n) => { tahap = n; el.hidden = !n; if (n) teks.textContent = TUJU[n][1]; };
  const tamat = () => { ke(0); selesai = true; try { localStorage.setItem('xh-rel-pandu', '1'); } catch { /* tampil lagi lain kali */ } };
  return {
    cek(b) { if (selesai) return; if (b !== 'simulasi') { if (tahap && b) tamat(); else el.hidden = true; return; } if (!tahap) ke(1); el.hidden = false; taruh(); },
    tekan(k) { if (tahap === 1 && k !== 'atas') ke(2); else if (tahap === 2 && k === 'atas') { tamat(); } },
    lewati: tamat, get tahap() { return tahap; },
  };
})();
function teksWa(d) {
  const r = S.ruang;
  return ['Halo XIONCO Hardware, saya ingin memesan rakitan track light ini:', `Ruang: ${H.RUANG[r.jenis].nama}, plafon ${koma(r.L / 1000)} x ${koma(r.W / 1000)} m, tinggi ${koma(r.H / 1000)} m`,
    `Track: ${G.rel.length} meter, luas rakitan ${koma(G.lx / 1000)} x ${koma(G.ly / 1000)} m`, `Total ${H.totalWatt(S)}W, ${J.filter((j) => j.psu).length} jalur`, '',
    ...d.baris.map((x) => `- ${barang(x.id).nama} x ${x.n} = ${rp(x.jumlah)}`), `Total: ${rp(d.total)}`].join('\n');
}

/** k: 'atas', 'ruang' (ruangan yang sekarang), atau nama ruangan. Kamera selalu bergerak, tidak pernah berganti gambar. */
function keTampilan(k) {
  const lalu = pandang, ruang = k === 'atas' ? null : k === 'ruang' ? S.ruang.jenis : k; pandu.tekan(k);
  if ((k === 'atas') === !lalu && (!ruang || ruang === (tujuRuang || S.ruang.jenis))) return;
  pilih(null); pesan(''); arahTunjuk(null); pandang = ruang ? 'ruang' : null; putarPandang = naikPandang = 0; kotor = true;
  const ganti = ruang && ruang !== S.ruang.jenis; tujuRuang = ganti ? ruang : null;
  if (ganti && !lalu) { gantiRuang(); terbangkan(); } // dari tampak atas: ruangannya belum terlihat, jadi langsung ditukar
  else terbangkan(ganti ? gantiRuang : null);
  segarPandang(); P?.lihatRuang(!!ruang);
}
/** Rakitan ikut pindah ke ruang baru; ukuran plafon baku ruang itu dipakai selama rakitannya muat dan pengunjung belum mengubahnya. */
function gantiRuang() {
  const k = tujuRuang; if (!k) return; tujuRuang = null;
  const R = H.RUANG[k], baku = { jenis: k, L: R.L, W: R.W, H: R.H }; terap(H.ubahRuang(S, !ukuranSendiri && H.cekSusunan(S.sisi, baku).ok ? baku : { ...S.ruang, jenis: k }));
}
/** Ukuran plafon dalam mm, dibulatkan ke 10 cm dan dijaga di batasnya. */
function keUkuran(k, mm) {
  const v = jepit(Math.round(mm / 100) * 100, ...UKUR[k]); if (!Number.isFinite(v)) return segar();
  if (v !== S.ruang[k]) { ukuranSendiri = true; if (pandang === 'ruang') alihkan(); terap(H.ubahRuang(S, { ...S.ruang, [k]: v })); } else segar();
  if (mm !== v && (mm < UKUR[k][0] || mm > UKUR[k][1])) pesan(`Ukurannya antara ${koma(UKUR[k][0] / 1000)} dan ${koma(UKUR[k][1] / 1000)} m.`);
}
const bukaRincian = (v) => { const r = $('[data-rincian]'); if (r.hidden === !v) return; r.hidden = !v; const buka = $$('[data-rincian-buka]'); buka.forEach((b) => b.setAttribute('aria-expanded', v)); (v ? $('h2', r) : buka.find((b) => b.offsetParent) || document.body).focus({ preventScroll: true }); };
function keTab(k) { tabKini = k; if (relPilih !== null) pilih(null); arahTunjuk(null); kotor = true; $('#simulasi .copy').dataset.tab = k; $$('.tab [data-tab-ke]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tabKe === k)); }
document.addEventListener('click', (e) => {
  const t = (q) => e.target.closest(q); let el;
  if ((el = t('[data-ruang] button'))) { keTampilan(el.dataset.k);
  } else if (t('[data-kosong]')) { terap({ ok: true, s: H.ubahRuang(H.awal(S.ruang.jenis, 1, []), S.ruang).s }); pesan(`Mulai dari satu track. ${tikus ? 'Klik' : 'Ketuk'} plafon untuk menambah.`); }
  else if ((el = t('[data-lampu] [data-k]'))) {
    siap = el.dataset.k; arahTunjuk(null); segarSiap();
    if (!e.detail && el.matches('.token')) pasang(H.tambah(S, siap)); // papan ketik: Enter langsung memasang
  }
  else if ((el = t('[data-ubah]'))) keUkuran(el.dataset.ubah, S.ruang[el.dataset.ubah] + +el.dataset.d);
  else if (t('[data-lepas-track]')) { if (relPilih !== null && terap(H.hapusTrack(S, relPilih))) { segarLepas(); getar(); } }
  else if ((el = t('[data-tab-ke]'))) { bukaRincian(false); keTab(el.dataset.tabKe); }
  else if (t('[data-rincian-buka]')) bukaRincian($('[data-rincian]').hidden);
  else if (t('[data-rincian-tutup]')) bukaRincian(false);
  else if (t('[data-selesai]')) pilih(null);
  else if ((el = t('[data-pandang-ke]'))) keTampilan(el.dataset.pandangKe);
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
  if (relPilih !== null && (e.key === 'Delete' || e.key === 'Backspace') && bagianRakit()) { e.preventDefault(); if (terap(H.hapusTrack(S, relPilih))) segarLepas(); return; }
  if (relPilih !== null && e.key === 'Escape') return pilihTrack(relPilih);
  if (!terpilih || !bagianRakit() || /INPUT|A/.test(document.activeElement?.tagName)) return;
  const l = S.lampu.find((x) => x.id === terpilih);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); terap(H.geser(S, l.id, l.rel, l.pos + (e.key === 'ArrowLeft' ? -20 : 20))); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); terap(H.hapus(S, l.id)); }
  if (e.key === 'Escape') pilih(null);
});

const adegan = $$('.scene'), nama = adegan.map((a) => a.dataset.scene);
let vw = 1, vh = 1, tegak = false, bidang = { x: 0, y: 0, w: 1, h: 1 }, bidangDenah = bidang, bidangPenuh = bidang, bidangGambar = bidang, letakBagian = [], kini = 0, dilihat = 0, maju = 0, serah = 1, putarPandang = 0, naikPandang = 0, satuan = 1;
const bagianRakit = () => adegan[kini].hasAttribute('data-rakit') && serah > 0.5;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function ukuran() {
  if (!P) return;
  [vw, vh] = P.ukuran(); tegak = innerWidth <= 820 || innerWidth / innerHeight < 0.8; kotor = true;
  const r = $('[data-bingkai]').getBoundingClientRect(); bidang = { x: r.left, y: r.top, w: r.width, h: r.height };
  bidangGambar = tegak && nama[dilihat] !== 'simulasi' ? { x: 0, y: r.top, w: vw, h: r.height } : bidang; // panggung = kotak bersudut bulat, sama di kedua pandangan
  satuan = parseFloat(getComputedStyle($('[data-bingkai]')).fontSize) || 1; const a = tegak ? 26 : 50 * satuan, b = tegak ? 6 : 25 * satuan, k = tegak ? 26 : 74 * satuan;
  bidangPenuh = bidangDenah = { x: r.left + k, y: r.top + a, w: r.width - 2 * k, h: r.height - a - b };
  letakBagian = adegan.map((s) => { const q = s.getBoundingClientRect(); return [q.top + scrollY, q.height]; }); segarPetunjuk();
}
/** tinggi terlihat sepenuh layar bila benda p x t meter harus muat di bidang, disisakan tepi piksel */
const muatkan = (p, t, tepi, r = bidang, tepiT = tepi) => vh / Math.min((r.w - 2 * tepi) / p, (r.h - 2 * tepiT) / t);
const lensa = (f) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) * vh / bidang.h));
function kamDenah(b = bidangDenah) {
  let kx = 0, kz = 0, p = P.L, t = P.W;
  if (G.dinding) { const n = G.turun / 1000, [dx, dy] = G.dinding; if (dx) { p += n; kx = dx * n / 2; } else { t += n; kz = dy * n / 2; } }
  return { t: V(kx, P.H, kz), q: P.arahkan(V(0, 1, 0), V(0, 0, 0), V(0, 0, -1)), h: muatkan(p, t, 0, b), f: 9, r: b };
}
/** Berdiri di depan ruang, lensa digeser ke atas: plafon dan track-nya mengisi separuh atas, garis tegak tetap lurus. */
function kamRuang() {
  const L = P.L, W = P.W, Hh = P.H, y = Math.min(tegak ? 0.9 : 1.15, Hh * (tegak ? 0.33 : 0.41)), lebarnya = 0.74, bawah = 0.27, dasar = bawah + (lebarnya + bawah) * (bidangGambar.y + bidangGambar.h - bidang.y - bidang.h) / bidang.h, sisi = (lebarnya + bawah) / 2 * bidang.w / bidang.h;
  const jauh = W / 2 + Math.min((Hh - y) / (lebarnya + 0.012), (L / 2 - 0.02) / sisi, y / (dasar + 0.01));
  const atas = jepit((Hh - y) / Math.max(0.5, jauh - G.kotak.y1 * 0.001) + 0.05, 0.42, lebarnya); // mendekat ke rakitan: track paling depan selalu masih terlihat, dinding belakang mengisi gambar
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
    default: return { kam: pandang === 'ruang' ? kamRuang() : kamDenah(nama[i] === 'simulasi' ? bidangDenah : bidangPenuh), d: pandang === 'ruang' ? 0 : 1, m: 1, a: nama[i] === 'listrik' ? 1 : 0 };
  }
}
const campurKam = (a, b, t) => ({ t: a.t.clone().lerp(b.t, t), q: a.q.clone().slerp(b.q, t), h: Math.exp(lerp(Math.log(a.h), Math.log(b.h), t)), f: lerp(a.f, b.f, t), s: lerp(a.s || 0, b.s || 0, t), r: { x: lerp(a.r.x, b.r.x, t), y: lerp(a.r.y, b.r.y, t), w: lerp(a.r.w, b.r.w, t), h: lerp(a.r.h, b.r.h, t) } });
function sasaran() {
  let i0 = 0; const gulir = scrollY, kotak = letakBagian.map(([atas, h], i) => { const top = atas - gulir; if (top < innerHeight) i0 = i; return { top, height: h, bottom: top + h }; });
  kotak.forEach((r, i) => { const on = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.95, el = adegan[i]; if (el._in !== on) { el._in = on; el.classList.toggle('is-in', on); } });
  const r = kotak[i0], p = jepit(-r.top / Math.max(r.height - innerHeight, 1)), s = i0 === 0 ? 1 : jepit(1 - r.top / innerHeight);
  if (i0 !== dilihat && (i0 < dilihat || s > 0.02)) { dilihat = i0; if (pandang) terbangkan(); pandang = tujuRuang = null; P.lihatRuang(false); putarPandang = naikPandang = 0; segarPandang(); pesan(''); document.body.dataset.bagian = nama[i0]; ukuran(); if (terpilih) pilih(null); bukaRincian(false); }
  kini = i0; maju = p; serah = s;
  const kiniK = keadaan(i0, p); if (s >= 1) return { ...kiniK, tutor: !!kiniK.tut };
  const lalu = keadaan(i0 - 1, 1), t = halus(s);
  const tutor = lalu.tut && kiniK.tut ? true : kiniK.tut ? t > 0.5 : lalu.tut ? t < 0.42 : false;
  let tut = kiniK.tut || lalu.tut; if (lalu.tut && kiniK.tut && nama[i0] === 'rel') tut = t < 0.5 ? { ...T0, rel: 1 - t * 2, con: 1 - t * 2, psu: 1 - t * 2, arus: 0, lampu: 1 - t * 2 } : kiniK.tut;
  return { kam: campurKam(lalu.kam, kiniK.kam, t), d: lerp(lalu.d, kiniK.d, lalu.tut && !kiniK.tut ? 1 : t), m: lalu.m === kiniK.m ? kiniK.m : lerp(lalu.m, kiniK.m, jepit((t - 0.35) / 0.65)), a: lerp(lalu.a, kiniK.a, t), tut, tutor };
}
let laju = null; const LAMA = tikus ? 1000 : 1100, NAIK = 0.8, masukKeluar = halus;
function terbangkan(tukar = null) { if (P && K && !tenang) laju = { K, d: lunak.d, t: 0, tukar, dua: !!tukar }; else tukar?.(); }
/** Satu langkah terbang; mengembalikan kamera dan kadar denah saat ini. */
function langkahTerbang(s, ms) {
  const b = laju; b.t = Math.min(1, b.t + ms / (b.dua ? LAMA * 1.45 : LAMA));
  if (b.dua) { // naik, tukar, turun
    if (b.t < 0.5) { const e = masukKeluar(b.t * 2); return { K: campurKam(b.K, campurKam(s.kam, kamDenah(), NAIK), e), d: lerp(b.d, NAIK, e) }; }
    if (b.tukar) { const f = b.tukar; b.tukar = null; f(); s.kam = kamRuang(); }
    const e = masukKeluar(b.t * 2 - 1), h = { K: campurKam(campurKam(s.kam, kamDenah(), NAIK), s.kam, e), d: lerp(NAIK, s.d, e) }; if (b.t >= 1) laju = null; return h;
  }
  const e = masukKeluar(b.t), h = { K: campurKam(b.K, s.kam, e), d: lerp(b.d, s.d, e) }; if (b.t >= 1) laju = null; return h;
}
let loncat = false, pudar = 0, lamaPudar = 0; const PUDAR = 420;
function alihkan() { if (loncat || laju) return; loncat = true; if (P && K && !tenang && !document.hidden) { P.simpan(bidangGambar); pudar = 1; lamaPudar = 0; } }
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
    if (b === 'simulasi') { const [dx, dy] = G.dinding || [0, 0], sx = dx > 0 ? -1 : 1, sy = dy < 0 ? 1 : -1; /* ukuran pindah ke sisi yang tidak dipakai dinding */ ukur(pl(-lx, sy * ly), pl(lx, sy * ly), 0, sy * (tegak ? 13 : 30 * satuan), koma(r.L / 1000) + ' m', 0, 0, 'ukur'); ukur(pl(sx * lx, -ly), pl(sx * lx, ly), sx * (tegak ? 13 : 36 * satuan), 0, koma(r.W / 1000) + ' m', 0, 0, tegak ? 'ukur lb--tegak' : 'ukur'); }
    const ruas = (a, z, kelas) => { const p = pl(...a), q = pl(...z), dt = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / dt * 7, ny = (q[0] - p[0]) / dt * 7; g.push(`<g class="${kelas}"><line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>${[p, q].map((o) => `<line x1="${o[0] - nx}" y1="${o[1] - ny}" x2="${o[0] + nx}" y2="${o[1] + ny}"/>`).join('')}</g>`); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1])]; };
    if (b === 'simulasi' && tunjuk?.a) { const [x, y, datar] = ruas(tunjuk.a, tunjuk.b, 'bakal'); L.push({ x: x + (datar ? 0 : 26), y: y - (datar ? 18 : 0), isi: '1 m', kelas: 'bakal' }); } // track berikutnya, mengikuti kursor
    if (b === 'simulasi' && relPilih !== null && G.rel[relPilih]) { const o = G.rel[relPilih], z = o.p.map((v, i) => v + o.u[i] * 1000), t = (q) => (o.dinding ? [q[0] + o.dinding[0] * q[2], q[1] + o.dinding[1] * q[2]] : [q[0], q[1]]); ruas(t(o.p), t(z), 'dipilih'); }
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
    const r = relTerdekat(x, y), tanda = lunak.d > 0.9 && tabKini === 'track' ? Math.min(1e9, ...calon.map((c) => { const p = P.diPlafon(...c.tengah); return Math.hypot(p[0] - x, p[1] - y); })) : 1e9;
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
    if (h?.jenis === 'track' && tabKini === 'lampu') { const q = H.tambah(S, siap, h.rel, Math.round(h.pos / 10) * 10); b = q.ok ? { lampu: q.s.lampu.find((l) => l.id === q.id) } : { teks: q.alasan }; }
    else if (h?.jenis === 'rig' && tabKini === 'track') { const q = bakalTrack(x, y); if (q.ok) b = { teks: q.dinding ? 'Turun ke dinding' : '', a: q.a, b: q.b }; }
    if (b) { b.x = x; b.y = y; }
  }
  const k = b ? JSON.stringify(b) : ''; if (k === kunciTunjuk) return;
  kunciTunjuk = k; tunjuk = b; P?.bayangan(b?.lampu ? siap : null, b?.lampu); kotor = true;
}
const diPanel = (t) => t.closest?.('.copy, .hasil, .kepala, .pandu, .nav, .kaki, .label-panggung');
function turun(e) {
  if (e.button || !P) return;
  const gbr = e.target.closest?.('.token'), pegangan = e.target.closest?.('.token__gbr');
  if (gbr && (e.pointerType === 'mouse' || pegangan)) { seret = { jenis: 'baru', tipe: gbr.dataset.k, x0: e.clientX, y0: e.clientY, mulai: false, S0: S }; return; }
  if (diPanel(e.target)) return;
  arahTunjuk(null);
  const h = kena(e.clientX, e.clientY, e.pointerType !== 'mouse');
  seret = { jenis: 'kosong', ...h, x0: e.clientX, y0: e.clientY, mulai: false, S0: S, sentuh: e.pointerType !== 'mouse' };
  if (h?.jenis === 'rig') { const d = P.keDenah(e.clientX, e.clientY); seret.dx = G.pos.x - d[0]; seret.dy = G.pos.y - d[1]; }
  if (h?.jenis === 'lampu') pilih(h.id);
}
function gerak(e) {
  if (!seret) { const h = tikus && P && !diPanel(e.target) ? kena(e.clientX, e.clientY, false) : null; document.body.classList.toggle('is-raih', /lampu|psu|pisah/.test(h?.jenis)); document.body.classList.toggle('is-tunjuk', nama[kini] === 'simulasi' && (h?.jenis === 'track' ? tabKini !== 'plafon' : h?.jenis === 'rig' && tabKini === 'track')); arahTunjuk(e); return; }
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
    if (q.jenis === 'track') { if (tabKini === 'lampu') pasang(H.tambah(S, siap, q.rel, q.pos)); else if (tabKini === 'track' && !pandang) pilihTrack(q.rel); return; }
    if (q.jenis === 'rig') { if (terpilih || relPilih !== null) return pilih(null); if (tabKini !== 'track') { if (tabKini === 'lampu') pesan(`${tikus ? 'Klik' : 'Ketuk'} tepat di garis track untuk memasang lampu.`); return; } const c = bakalTrack(e.clientX, e.clientY); if (terap(c.ok ? H.tambahTrack(S, c.e) : c)) getar(); return; }
    if (q.jenis === 'kosong') { pilih(null); } return;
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

akar.classList.toggle('no-3d', !P); document.body.dataset.bagian = 'simulasi'; keTab('track'); ukuran(); segar(); segarNyala();
if (P) {
  const warna = () => { const g = getComputedStyle(akar); P.warna(g.getPropertyValue('--tanda').trim(), g.getPropertyValue('--teks').trim()); kotor = true; };
  ukuran(); warna(); P.rakitan(S, G, J); document.addEventListener('tema', warna); addEventListener('resize', ukuran); addEventListener('load', ukuran); document.fonts?.ready.then(() => { kolam.forEach((el) => { el._isi = null; }); ukuran(); }); document.addEventListener('keranjang', () => segarKeranjang()); addEventListener('pageshow', () => segarKeranjang());
  let lenis = null; if (tikus && !tenang && !kueri.has('nolenis')) lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); const y = t.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: tenang ? 'auto' : 'smooth' }); }));
  P.pasangKamera(kamRuang()); await P.siapkan(); P.pasangKamera(kamRuang()); P.hangatkan(bidangGambar); P.lihatRuang(false); akar.classList.add('is-siap');
  let lalu = performance.now(), pertama = true, tandaLama = '';
  const bingkai = (t) => {
    requestAnimationFrame(bingkai); const jeda = t - lalu, dt = Math.min(jeda / 1000, 0.05); lalu = t; lenis?.raf(t); if (document.hidden) return;
    if (gerakTunda) { const e = gerakTunda; gerakTunda = null; gerak(e); }
    if (!pandang && !P.siap && !seret && !laju && t - ubahTerakhir > 350) P.lihatRuang(true); // cahaya ruangan disiapkan selagi pengunjung berhenti sebentar
    if (P.antre && !seret) { // hitungan cahaya: banyak sekaligus selama gambar lama masih ditahan, satu-satu bila orang sedang merakit
      const tahan = pudar === 1; P.kerja(tenang ? 1e9 : tahan ? 2 : 1); if (tahan && P.antre) return; if (pandang === 'ruang') kotor = true;
    }
    if (pudar) { lamaPudar += Math.min(jeda, 34); const x = jepit(lamaPudar / PUDAR); pudar = x < 1 ? 1 - x * x * (3 - 2 * x) || 0.9999 : 0; P.pudar(pudar); kotor = true; }
    const s = sasaran(), langsung = pertama || tenang || loncat;
    const ikut = langsung ? 1 : 1 - Math.exp(-dt / 0.1), ikut2 = langsung ? 1 : 1 - Math.exp(-dt / 0.14);
    const u3 = laju ? langkahTerbang(s, Math.min(jeda, 34)) : null;
    P_tutor = s.tutor; K = u3 ? u3.K : K && !langsung ? campurKam(K, s.kam, ikut) : s.kam;
    lunak.d = s.tutor ? 1 : u3 ? u3.d : lerp(lunak.d, s.d, ikut2); lunak.m = lerp(lunak.m, s.m, ikut2); lunak.a = lerp(lunak.a, s.a, ikut2);
    const cobaK = nama[kini] === 'coba' ? (lepasCon ? 1 : 0) : 0; lunak.lepas = lerp(lunak.lepas, cobaK, tenang ? 1 : 1 - Math.exp(-dt / 0.12));
    if (nama[kini] === 'listrik' && serah > 0.6) { if (!mulaiAlir) mulaiAlir = t; } else mulaiAlir = 0;
    lunak.alir = tenang ? 1 : mulaiAlir ? jepit((t - mulaiAlir) / 1600) : lunak.a > 0.02 ? lunak.alir : 0;
    const tanda = [K.t.x, K.t.y, K.t.z, K.q.x, K.q.y, K.q.z, K.q.w, K.h, K.f, K.s || 0, lunak.d, lunak.m, lunak.a, lunak.lepas, lunak.alir].map((v) => v.toFixed(4)).join() + JSON.stringify(s.tut || 0) + s.tutor + kini + (serah > 0.85) + bidang.w + bidang.h;
    if (tanda !== tandaLama || kotor || P.bergerak) {
      tandaLama = tanda; const segarBayang = kotor || P.bergerak || langsung; kotor = false;
      const d = lunak.d < 0.001 ? 0 : lunak.d > 0.999 ? 1 : lunak.d;
      P.pasangKamera(K); P.suasana({ d, muncul: s.tutor ? 0 : lunak.m, arus: lunak.a, aliran: keluar(lunak.alir), tutor: s.tutor, dt, langsung, bayang: segarBayang });
      if (s.tutor) P.tutorial({ ...s.tut, lepas: lunak.lepas });
      P.gambar(bidangGambar); label(); hitungGambar++;
    }
    loncat = pertama = false;
    const rakit = nama[kini] === 'simulasi';
    const u = letakBagian[letakBagian.length - 1], usai = u[0] + u[1] - scrollY < innerHeight * 0.9; if (usai !== akar.classList.contains('is-usai')) akar.classList.toggle('is-usai', usai);
    pandu.cek(rakit ? nama[kini] : '');
    if (!akar.classList.contains('is-ready')) akar.classList.add('is-ready');
  };
  requestAnimationFrame(bingkai);
}
let hitungGambar = 0;
if (kueri.has('uji')) window.__rel = { get S() { return S; }, get G() { return G; }, get J() { return J; }, get n() { return hitungGambar; }, get lunak() { return lunak; }, pandu, P, H, terap, pilih, kena, relTerdekat, denahSvg, bidang: () => bidang, ke(k, p = 0.4) { const a = $('#' + k); scrollTo(0, a.offsetTop + (a.offsetHeight - innerHeight) * p); } };
