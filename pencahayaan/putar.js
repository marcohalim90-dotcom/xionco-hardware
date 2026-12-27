import Lenis from 'lenis';

const query = new URLSearchParams(location.search);
const root = document.documentElement;
const DIR = './gambar/';

async function mulaiPutar() {
  let D;
  try { D = await (await fetch(DIR + 'data.json', { cache: 'no-cache' })).json(); } catch { return false; }
  if (!D || !D.n) return false;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
  const canvas = document.getElementById('stage');
  const g = canvas.getContext('2d');
  const sections = [...document.querySelectorAll('[data-scene]')];
  const hero = sections[0];
  const tegak = () => innerWidth <= 820 || innerWidth / innerHeight < 0.8;
  const kecil = () => tegak() && D.lo;

  const img = new Array(D.n).fill(null);
  const siap = new Uint8Array(D.n);
  const gagal = new Uint8Array(D.n);
  let antre = [], jalan = 0;
  const src = (i) => DIR + (kecil() ? 'lo/' : '') + String(i).padStart(3, '0') + '.webp';
  const muat = (i) => {
    if (img[i]) return;
    const m = new Image(); m.decoding = 'async'; img[i] = m; jalan++;
    m.onload = () => { siap[i] = 1; jalan--; pompa(); perlu = true; };
    m.onerror = () => { jalan--; img[i] = null; gagal[i] = (gagal[i] || 0) + 1; if (gagal[i] < 4) setTimeout(() => { antre.push(i); pompa(); }, 600 * gagal[i]); pompa(); };
    m.src = src(i);
  };
  const pompa = () => { while (jalan < 6 && antre.length) muat(antre.shift()); };
  const susun = (pusat) => {
    antre = [];
    for (let d = 0; d < D.n; d++) { for (const i of [pusat + d, pusat - d]) if (i >= 0 && i < D.n && !img[i] && !antre.includes(i)) antre.push(i); }
    pompa();
  };
  const terdekat = (i) => { for (let d = 0; d < D.n; d++) { if (siap[i - d]) return i - d; if (siap[i + d]) return i + d; } return -1; };

  const TB = D.bagian || null;
  if (TB) sections.forEach((s, i) => { if (TB[i]) s.style.height = (TB[i] * 100).toFixed(1) + 'vh'; });
  const satuan = () => hero.offsetHeight / (TB ? TB[0] : 1.5);  // tinggi layar dalam piksel
  const nomor = (yv) => {
    const Y = D.y; if (yv <= Y[0]) return 0; if (yv >= Y[D.n - 1]) return D.n - 1;
    let a = 0, b = D.n - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (Y[m] <= yv) a = m; else b = m; }
    return a + (yv - Y[a]) / Math.max(Y[b] - Y[a], 1e-6);
  };

  let W = 1, H = 1, dpr = 1, perlu = true;
  const ukur = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    perlu = true;
  };
  ukur();
  addEventListener('resize', ukur);
  const tata = (f) => {
    const iw = D.w, ih = D.h, s = Math.max(W / iw, H / ih);
    const w = iw * s, h = ih * s;
    let x = (W - w) / 2, y = (H - h) / 2;
    if (tegak()) {
      const a = Math.floor(f), t = f - a, b = Math.min(a + 1, D.n - 1);
      const bx = D.bidik[a][0] + (D.bidik[b][0] - D.bidik[a][0]) * t;
      x = clamp(W / 2 - bx * w, W - w, 0);
    }
    return { x, y, w, h };
  };
  let tampil = -1;
  const lukis = (k) => {
    const ia = terdekat(k);
    if (ia < 0) return false;
    const r = tata(k);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalAlpha = 1; g.drawImage(img[ia], r.x, r.y, r.w, r.h);
    tampil = ia === k ? k : -1;
    return true;
  };

  const wadah = document.querySelector('[data-tags]');
  const label = D.label.map(([ki, i, html]) => { const e = document.createElement('div'); e.className = 'tag'; e.innerHTML = html; wadah.append(e); return { ki, i, e }; });
  const kotakTeks = (i) => { const c = sections[i]?.querySelector('.copy'); return c ? c.getBoundingClientRect() : null; };
  const tabrak = (a, daftar) => daftar.some((r) => r && a.right + 6 > r.left && a.left - 6 < r.right && a.bottom + 6 > r.top && a.top - 6 < r.bottom);
  const taruhLabel = (f, bagian) => {
    const a = Math.floor(f), t = f - a, b = Math.min(a + 1, D.n - 1);
    const r = tata(f);
    const TA = D.tags[a], TB = D.tags[b], N = D.nyala[a];
    const terpakai = [];
    label.forEach((o, k) => {
      let on = false;
      const ta = TA[k], tb = TB[k];
      if (bagian === o.ki + 1 && N[o.ki] > 0.75 && ta[2] && tb[2]) {
        const x = r.x + (ta[0] + (tb[0] - ta[0]) * t) * r.w, y = r.y + (ta[1] + (tb[1] - ta[1]) * t) * r.h;
        const atas = !!ta[3];
        const w = (o.e._w ||= o.e.offsetWidth || 120), h = (o.e._h ||= o.e.offsetHeight || 40);
        const cx = clamp(x, w / 2 + 10, W - w / 2 - 10);
        o.e.style.transform = `translate(${cx.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${atas ? '-100%' : '0'})`;
        on = x > -40 && x < W + 40 && y > 40;
        if (on) {
          if (!terpakai.length) terpakai.push(kotakTeks(bagian));
          const top = atas ? y - h : y;
          const kk = { left: cx - w / 2, right: cx + w / 2, top, bottom: top + h };
          if (tabrak(kk, terpakai)) on = false; else terpakai.push(kk);
        }
      }
      if (o.e.classList.contains('is-on') !== on) {
        o.e.classList.toggle('is-on', on);
        o.e.style.transitionDelay = on ? (o.i * 0.07) + 's' : '0s';
      }
    });
  };

  let lenis = null;
  if (finePointer && !reduceMotion && !query.has('nolenis')) lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.querySelector(a.getAttribute('href')); if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { duration: 1.4 }); else t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }));
  let terlihat = true;
  const kaki = document.querySelector('.kaki');
  if (kaki) new IntersectionObserver(([e]) => { terlihat = !(e.isIntersecting && e.intersectionRatio > 0.98); }, { threshold: [0, 0.98, 1] }).observe(kaki);

  let pos = nomor(scrollY / satuan()), pusatMuat = -1;
  const bingkai = (time) => {
    requestAnimationFrame(bingkai);
    if (lenis) lenis.raf(time);
    if (document.hidden || !terlihat) return;
    const vh = innerHeight;
    let bagian = 0;
    sections.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      if (r.top < vh) bagian = i;
      s.classList.toggle('is-in', r.top < vh * 0.55 && r.bottom > vh * 0.8);
    });
    const tuju = nomor(scrollY / satuan());
    const ikut = reduceMotion || query.has('snap') ? 1 : 0.2;
    const baru = Math.abs(tuju - pos) < 0.002 ? tuju : pos + (tuju - pos) * ikut;
    const pusat = Math.round(baru);
    if (pusatMuat < 0 || Math.abs(pusat - pusatMuat) > 3) { pusatMuat = pusat; susun(pusat); }
    pos = baru;
    if (pusat !== tampil || perlu) {
      if (lukis(pusat)) { perlu = false; if (!root.classList.contains('is-ready')) root.classList.add('is-ready'); }
    }
    taruhLabel(pusat, bagian);
  };
  requestAnimationFrame(bingkai);
  if (query.has('debug')) window.__putar = { D, get pos() { return pos; }, siap };
  return true;
}

if (query.has('sumber') || !(await mulaiPutar())) await import('./rumah.js');
