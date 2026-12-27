import { panggung } from './cahaya.js';
import { adegan, pegas, diam, rentang } from '../aset/gulir.js';
import { rp } from '../aset/keranjang.js';

const D = JSON.parse(document.getElementById('data-lampu').textContent);
const P = D.produk;
const akar = document.documentElement;
const main = document.querySelector('main.lampu');
const sempit = matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
const jepit01 = (v) => Math.min(1, Math.max(0, v));

let seri = 'a';
const layar = {};

/* ---------- satu layar foto: panggung cahaya + tombol lampu ---------- */
function buatLayar(kunci) {
  const sec = document.querySelector(`[data-layar="${kunci}"]`);
  const L = D.layar[kunci];
  const kanvas = sec.querySelector('[data-kanvas]');
  const bingkai = kanvas.parentElement;
  const titik = [...bingkai.querySelectorAll('.titik')];
  const n = L.id.a.length;
  const nilai = new Array(n).fill(0);
  const o = { sec, L, bingkai, titik, n, pg: null, siap: null, px0: bingkai.style.getPropertyValue('--px') };

  o.pegas = nilai.map((_, k) => pegas((x) => {
    nilai[k] = jepit01(x);
    if (o.pg) { o.pg.nyala(k, nilai[k], 'a'); o.pg.nyala(k, nilai[k], 'b'); }
  }, { kaku: 70, redam: 17 }));
  o.atur = (k, v) => o.pegas[k].ke(v);
  o.pasang = (k, v) => o.pegas[k].pasang(v);

  o.sapu = pegas((x) => o.pg && o.pg.sapu(x, 0.12), { kaku: 34, redam: 12, awal: -0.2 });

  o.muat = () => o.siap || (o.siap = (async () => {
    const pg = await panggung(kanvas, { a: L.foto.a, b: L.foto.b }, L.cahaya).catch(() => null);
    if (!pg) return null;
    o.pg = pg;
    nilai.forEach((v, k) => { pg.nyala(k, v, 'a'); pg.nyala(k, v, 'b'); });
    const s0 = L.foto.b && seri === 'b' ? 1.2 : -0.2;
    pg.sapu(s0, 0.12); o.sapu.pasang(s0);
    if (L.foto.b) await pg.siapB();
    requestAnimationFrame(() => bingkai.classList.add('siap'));
    return pg;
  })());

  titik.forEach((t) => t.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    titik.forEach((x) => x.classList.remove('is-lihat')); t.classList.add('is-lihat');
    clearTimeout(t._l); t._l = setTimeout(() => t.classList.remove('is-lihat'), 2600);
  }));

  o.terapkanSeri = () => {
    const s = L.id[seri] ? seri : 'a';
    const letak = L.titik[s] || L.titik.a;
    titik.forEach((t, k) => {
      const id = L.id[s][k], p = P[id], xy = letak[k];
      t.style.setProperty('--x', xy[0] + '%'); t.style.setProperty('--y', xy[1] + '%');
      t.classList.toggle('titik--kiri', xy[0] > 74);
      t.querySelector('[data-nama]').textContent = p.pendek;
      const h = t.querySelector('[data-harga]'); if (h) h.textContent = p.rp;
      t.setAttribute('aria-label', p.nama + ', ' + p.rp);
    });
    if (L.foto.b) o.sapu.ke(seri === 'b' ? 1.2 : -0.2);
  };
  o.terapkanSeri();
  layar[kunci] = o;
  return o;
}

const pengamat = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  Object.values(layar).find((x) => x.sec === e.target)?.muat();
  pengamat.unobserve(e.target);
}), { rootMargin: '120% 0px' });

/* ---------- pembuka ---------- */
const buka = buatLayar('pembuka');
buka.muat().then(() => buka.titik.forEach((t, k) => {
  const nyala = () => { buka.atur(k, 1); t.setAttribute('aria-pressed', 'true'); };
  if (diam) { buka.pasang(k, 1); t.setAttribute('aria-pressed', 'true'); } else setTimeout(nyala, 500 + k * 420);
}));
buka.titik.forEach((t, k) => t.addEventListener('click', () => {
  const on = t.getAttribute('aria-pressed') !== 'true';
  t.setAttribute('aria-pressed', String(on)); buka.atur(k, on ? 1 : 0);
}));

/* ---------- AETHER / VOID ---------- */
function pilihSeri(s) {
  if (s === seri) return;
  seri = s; main.dataset.seri = s;
  document.querySelectorAll('button[data-seri]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.seri === s)));
  Object.values(layar).forEach((o) => o.terapkanSeri());
  segarkanSky(true); ringkas();
}
document.querySelectorAll('button[data-seri]').forEach((b) => b.addEventListener('click', () => pilihSeri(b.dataset.seri)));

/* ---------- kartu keterangan lampu ---------- */
function isiKartu(kartu, id, ganti) {
  const p = P[id];
  const tulis = () => {
    kartu.querySelector('[data-nama]').textContent = p.nama;
    const ket = kartu.querySelector('[data-ket]'); if (ket) ket.textContent = p.ket;
    kartu.querySelector('[data-ukuran]').textContent = [p.ukuran, p.bahan].filter(Boolean).join(', ');
    kartu.querySelector('[data-harga]').textContent = p.rp;
    const b = kartu.querySelector('[data-beli]'); if (b) { b.dataset.beli = id; b.setAttribute('aria-label', 'Tambah ' + p.nama + ' ke keranjang'); }
    kartu.classList.remove('is-ganti');
  };
  if (!ganti || diam) return tulis();
  kartu.classList.add('is-ganti'); clearTimeout(kartu._t); kartu._t = setTimeout(tulis, 220);
}

/* ---------- Sky: hanya lampu yang dipilih yang menyala ---------- */
const sky = buatLayar('sky');
pengamat.observe(sky.sec);
const kartuSky = sky.sec.querySelector('[data-kartu="sky"]');
let pilihSky = 4, lihatSky = -1;
function segarkanSky(ganti) {
  for (let k = 0; k < sky.n; k++) sky.atur(k, k === pilihSky ? 1 : k === lihatSky ? 0.32 : 0);
  sky.titik.forEach((t, k) => t.setAttribute('aria-pressed', String(k === pilihSky)));
  isiKartu(kartuSky, sky.L.id[seri][pilihSky], ganti);
}
sky.titik.forEach((t, k) => {
  t.addEventListener('click', () => { if (k === pilihSky) return; pilihSky = k; lihatSky = -1; segarkanSky(true); ringkas(); });
  t.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || k === pilihSky) return; lihatSky = k; segarkanSky(false); });
  t.addEventListener('pointerleave', () => { if (lihatSky === k) { lihatSky = -1; segarkanSky(false); } });
});
sky.pasang(pilihSky, 1);
segarkanSky(false);

/* ---------- Cloud: gulir menyalakan lampu satu per satu ---------- */
const cloud = buatLayar('cloud');
pengamat.observe(cloud.sec);
const kartuCloud = cloud.sec.querySelector('[data-kartu="cloud"]');
const langkah = cloud.sec.querySelector('[data-langkah]');
const garis = cloud.sec.querySelector('.langkah__garis');
let pilihCloud = 1, nyalaCloud = -1, tampilCloud = -1;
function tampilkanCloud(k, ganti) { if (k === tampilCloud) return; tampilCloud = k; isiKartu(kartuCloud, cloud.L.id.a[k], ganti); }
function pilihLampuCloud(k, ganti = true) {
  pilihCloud = k;
  cloud.titik.forEach((t, j) => { t.classList.toggle('is-pilih', j === k); t.setAttribute('aria-pressed', String(j === k)); });
  tampilkanCloud(k, ganti); ringkas();
}
cloud.titik.forEach((t, k) => t.addEventListener('click', () => pilihLampuCloud(k)));

function geserKe(o, fx) {
  const lebar = o.bingkai.offsetWidth, wadah = o.bingkai.parentElement.clientWidth;
  if (lebar <= wadah + 1) return;
  o.bingkai.style.setProperty('--px', jepit01((fx * lebar - wadah / 2) / (lebar - wadah)).toFixed(4));
}
const MULAI = 0.06, TIAP = 0.135, LAMA = 0.09;
adegan(cloud.sec, (p) => {
  let jml = 0;
  for (let k = 0; k < cloud.n; k++) {
    const v = rentang(p, MULAI + k * TIAP, MULAI + k * TIAP + LAMA);
    cloud.pasang(k, v);
    cloud.titik[k].classList.toggle('is-nyala', v > 0.5);
    if (v > 0.5) jml++;
  }
  if (jml !== nyalaCloud) {
    nyalaCloud = jml; langkah.textContent = jml + ' / ' + cloud.n;
    if (sempit.matches) tampilkanCloud(jml ? jml - 1 : pilihCloud, true);
  }
  garis.style.setProperty('--maju', rentang(p, MULAI, MULAI + (cloud.n - 1) * TIAP + LAMA).toFixed(3));
  if (sempit.matches) {
    const pos = rentang(p, MULAI, MULAI + (cloud.n - 1) * TIAP) * (cloud.n - 1);
    const a = Math.floor(pos), b = Math.min(cloud.n - 1, a + 1), t = pos - a;
    const xa = cloud.L.titik.a[a][0] / 100, xb = cloud.L.titik.a[b][0] / 100;
    geserKe(cloud, xa + (xb - xa) * t);
  } else cloud.bingkai.style.setProperty('--px', cloud.px0);
});

/* ---------- Terra: pilih, nyalakan, redupkan ---------- */
const terra = buatLayar('terra');
pengamat.observe(terra.sec);
const kartuTerra = terra.sec.querySelector('[data-kartu="terra"]');
const saklar = kartuTerra.querySelector('[data-saklar]');
const teksSaklar = kartuTerra.querySelector('[data-saklar-teks]');
const redup = kartuTerra.querySelector('[data-redup]');
const geserRedup = redup.querySelector('input');
const angkaRedup = redup.querySelector('output');
let pilihTerra = 0, hidup = true;
function segarkanTerra() {
  const bisaRedup = P[terra.L.id.a[pilihTerra]].redup;
  redup.hidden = !bisaRedup;
  const kuat = hidup ? (bisaRedup ? Number(geserRedup.value) / 100 : 1) : 0;
  for (let k = 0; k < terra.n; k++) terra.atur(k, k === pilihTerra ? kuat : 0);
  terra.titik.forEach((t, k) => t.setAttribute('aria-pressed', String(k === pilihTerra)));
  saklar.setAttribute('aria-pressed', String(hidup)); teksSaklar.textContent = hidup ? 'Nyala' : 'Mati';
}
terra.titik.forEach((t, k) => t.addEventListener('click', () => {
  if (k === pilihTerra) return;
  pilihTerra = k; hidup = true; isiKartu(kartuTerra, terra.L.id.a[k], true); segarkanTerra(); ringkas();
}));
saklar.addEventListener('click', () => { hidup = !hidup; segarkanTerra(); });
geserRedup.addEventListener('input', () => {
  angkaRedup.textContent = geserRedup.value + '%'; geserRedup.style.setProperty('--isi', geserRedup.value + '%');
  hidup = true; segarkanTerra();
});
terra.pasang(pilihTerra, 1);

/* ---------- ringkasan tiga pilihan ---------- */
const daftarPilihan = document.querySelector('[data-pilihan]');
const jumlahPilihan = document.querySelector('[data-pilihan-jumlah]');
const totalPilihan = document.querySelector('[data-pilihan-total]');
const beliPilihan = document.querySelector('.pilihan [data-beli]');
function ringkas() {
  const ids = [sky.L.id[seri][pilihSky], cloud.L.id.a[pilihCloud], terra.L.id.a[pilihTerra]];
  const tempat = ['Sky', 'Cloud', 'Terra'];
  daftarPilihan.replaceChildren(...ids.map((id, i) => {
    const li = document.createElement('li');
    const im = new Image(44, 44); im.src = P[id].foto; im.alt = ''; im.loading = 'lazy';
    const sp = document.createElement('span');
    const kecil = document.createElement('small'); kecil.textContent = tempat[i];
    const nama = document.createElement('b'); nama.textContent = P[id].pendek;
    sp.append(kecil, nama); li.append(im, sp); return li;
  }));
  jumlahPilihan.textContent = ids.length + ' lampu';
  totalPilihan.textContent = rp(ids.reduce((a, id) => a + P[id].harga, 0));
  beliPilihan.dataset.beli = ids.join(',');
}

pilihLampuCloud(pilihCloud, false);
isiKartu(kartuTerra, terra.L.id.a[pilihTerra], false);
segarkanTerra();
ringkas();

/* ---------- Sky dan Terra di layar sempit: pita foto mulai di lampu yang dipilih ---------- */
function tengahkanPita() {
  if (!sempit.matches) return;
  [[sky, pilihSky], [terra, pilihTerra]].forEach(([o, k]) => {
    const pita = o.bingkai.parentElement, xy = (o.L.titik[seri] || o.L.titik.a)[k];
    pita.scrollLeft = xy[0] / 100 * o.bingkai.offsetWidth - pita.clientWidth / 2;
  });
}
addEventListener('load', tengahkanPita);
sempit.addEventListener('change', tengahkanPita);

/* ---------- rel samping: tampak hanya di Sky, Cloud, Terra ---------- */
const rel = [...document.querySelectorAll('.rel a')];
const bagianRel = rel.map((a) => document.getElementById(a.dataset.rel));
const tampakRel = new Map();
const amatiRel = new IntersectionObserver((es) => {
  es.forEach((e) => tampakRel.set(e.target.id, e.isIntersecting));
  const aktif = bagianRel.find((b) => tampakRel.get(b.id));
  if (aktif) akar.dataset.rel = 'tampak'; else delete akar.dataset.rel;
  rel.forEach((a) => a.setAttribute('aria-current', String(!!aktif && a.dataset.rel === aktif.id)));
}, { rootMargin: '-45% 0px -45% 0px' });
bagianRel.forEach((b) => amatiRel.observe(b));
