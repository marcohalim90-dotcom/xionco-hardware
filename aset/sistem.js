
const TEMA = [
  { id: 'bara', nama: 'Bara', warna: ['#0e0e0e', '#6f1009', '#d43810', '#ee872d', '#ebebeb'], porsi: [82, 10, 4, 3, 1] },
  { id: 'senja', nama: 'Senja', warna: ['#5c1142', '#b5305a', '#c37b3a', '#d6313c', '#ec481e'], porsi: [68, 18, 7, 5, 2] },
  { id: 'hutan', nama: 'Hutan', warna: ['#edebe5', '#15261b', '#9e8367', '#213f26', '#886524'], porsi: [65, 15, 9, 7, 4] },
  { id: 'laut', nama: 'Laut', warna: ['#efeae7', '#26a38f', '#d4a287', '#3fd0ba', '#3deccf'], porsi: [65, 24, 6, 3, 2] },
  { id: 'baja', nama: 'Baja', warna: ['#d6d2cc', '#090f16', '#f2bd7c', '#59483a', '#f0ca75'], porsi: [88, 5, 4, 2, 1] },
];
const akar = document.documentElement;
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kueri = new URLSearchParams(location.search);
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- tema ---------- */
const strip = (t) => `<span class="strip" aria-hidden="true">${t.warna.map((w, i) => `<i style="background:${w};flex:${t.porsi[i]} 0 0"></i>`).join('')}</span>`;
const temaKini = () => TEMA.find((t) => t.id === akar.dataset.tema) || TEMA[0];

function pasangTema(id, titik) {
  const terap = () => {
    akar.dataset.tema = id;
    try { localStorage.setItem('xh-tema', id); } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(akar).getPropertyValue('--dasar').trim());
    document.querySelectorAll('.tema__pilih').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    const tombol = document.querySelector('.tema__tombol');
    if (tombol) tombol.innerHTML = `${strip(temaKini())}<span>tema</span>`;
    document.dispatchEvent(new CustomEvent('tema', { detail: id }));
  };
  if (tenang || !document.startViewTransition || kueri.has('snap')) return terap();
  akar.style.setProperty('--tx', `${titik?.x ?? innerWidth - 80}px`);
  akar.style.setProperty('--ty', `${titik?.y ?? 32}px`);
  akar.classList.add('ganti-tema');
  document.startViewTransition(terap).finished.finally(() => akar.classList.remove('ganti-tema'));
}

function bangunTema() {
  const kotak = document.querySelector('.tema');
  if (!kotak) return;
  kotak.innerHTML = `
    <button class="tema__tombol" type="button" aria-expanded="false" aria-controls="panel-tema" aria-label="Setelan tema warna">${strip(temaKini())}<span>tema</span></button>
    <div class="tema__panel" id="panel-tema" role="group" aria-label="Pilih tema warna">
      <div class="tema__judul"><span class="label">Tema warna</span><span class="tema__angka">porsi warna, %</span></div>
      ${TEMA.map((t) => `<button class="tema__pilih" type="button" data-id="${t.id}" aria-pressed="${t.id === temaKini().id}">${strip(t)}<span class="tema__nama">${t.nama}</span><span class="tema__angka">${t.porsi.join('  ')}</span></button>`).join('')}
    </div>`;
  const tombol = kotak.querySelector('.tema__tombol');
  const buka = (ya) => { kotak.classList.toggle('is-buka', ya); tombol.setAttribute('aria-expanded', String(ya)); };
  kotak.addEventListener('click', (e) => {
    if (e.target.closest('.tema__tombol')) return buka(!kotak.classList.contains('is-buka'));
    const pilih = e.target.closest('.tema__pilih');
    if (pilih) pasangTema(pilih.dataset.id, { x: e.clientX, y: e.clientY });
  });
  document.addEventListener('pointerdown', (e) => { if (!kotak.contains(e.target)) buka(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') buka(false); });
  if (kueri.get('panel') === '1') buka(true);
}

/* ---------- navigasi: lekat, sembunyi saat turun, muncul saat naik ---------- */
function bangunNav() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const heroPanggung = document.querySelector('.hero .panggung');
  let lalu = scrollY;
  const perbarui = () => {
    const y = scrollY;
    nav.classList.toggle('is-lekat', y > 8);
    if (!kueri.has('snap')) nav.classList.toggle('is-sembunyi', y > lalu && y > 240 && !document.querySelector('.tema.is-buka'));
    lalu = y;
  };
  addEventListener('scroll', perbarui, { passive: true });
  perbarui();
  nav.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  void heroPanggung;
}

/* ---------- muncul saat digulir ---------- */
function bangunMuncul() {
  const semua = document.querySelectorAll('[data-baris], [data-muncul], [data-buka]');
  if (kueri.has('snap') || !('IntersectionObserver' in window)) return semua.forEach((el) => el.classList.add('is-tampak'));
  let sisa = [...semua], tunggu = false;
  const periksa = () => {
    tunggu = false;
    const batas = innerHeight * 0.9;
    sisa = sisa.filter((el) => {
      if (el.getBoundingClientRect().top > batas) return true;
      el.classList.add('is-tampak'); return false;
    });
    if (!sisa.length) { removeEventListener('scroll', minta); removeEventListener('resize', minta); }
  };
  const minta = () => { if (!tunggu) { tunggu = true; requestAnimationFrame(periksa); } };
  addEventListener('scroll', minta, { passive: true }); addEventListener('resize', minta);
  addEventListener('load', minta); periksa();
}

/* ---------- cahaya panggung dan pendar tombol mengikuti kursor ---------- */
function bangunCahaya() {
  document.querySelectorAll('.panggung').forEach((p) => {
    let tx = 62, ty = 38, x = 62, y = 38, jalan = false;
    const langkah = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      p.style.setProperty('--mx', `${x.toFixed(2)}%`); p.style.setProperty('--my', `${y.toFixed(2)}%`);
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.05) requestAnimationFrame(langkah); else jalan = false;
    };
    const mulai = () => { if (!jalan) { jalan = true; requestAnimationFrame(langkah); } };
    p.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = p.getBoundingClientRect();
      tx = jepit(((e.clientX - r.left) / r.width) * 100, 8, 92); ty = jepit(((e.clientY - r.top) / r.height) * 100, 8, 80);
      mulai();
    });
    p.addEventListener('pointerleave', () => { tx = 62; ty = 38; mulai(); });
  });
  document.querySelectorAll('.tombol--utama, .selubung').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty(el.classList.contains('selubung') ? '--mx' : '--x', `${e.clientX - r.left}px`);
      el.style.setProperty(el.classList.contains('selubung') ? '--my' : '--y', `${e.clientY - r.top}px`);
    });
  });
  const kode = 'AETHER SKY V1  CLOUD K60  CLOUD RX7  VAZRA PW 100  PWS USB  122 X 244 CM  PMMA  FLOOD 10W  GRILLE 12W  SPOT 9W  REL 6 MM  ';
  document.querySelectorAll('.selubung').forEach((el) => { el.dataset.kode = kode.repeat(14); });
}

/* ---------- foto piksel (Codrops: on-scroll pixelated image loading) ---------- */
function bangunPiksel() {
  const TAHAP = [1, 2, 4, 9, 100]; // persen ukuran gambar, sama seperti sumbernya
  document.querySelectorAll('.piksel').forEach((kotak) => {
    const img = kotak.querySelector('img');
    if (!img || tenang || kueri.has('snap')) return kotak.classList.add('is-tajam');
    const kanvas = document.createElement('canvas');
    kotak.append(kanvas);
    const g = kanvas.getContext('2d');
    const gambar = (persen) => {
      const w = kotak.offsetWidth, h = kotak.offsetHeight;
      kanvas.width = w; kanvas.height = h;
      const s = persen / 100, r = img.naturalWidth / img.naturalHeight;
      let lw = w, lh = w / r; if (lh < h) { lh = h; lw = h * r; }
      const ox = (w - lw) / 2, oy = (h - lh) / 2;
      g.imageSmoothingEnabled = s === 1;
      g.clearRect(0, 0, w, h);
      g.drawImage(img, 0, 0, Math.max(1, w * s), Math.max(1, h * s));
      if (s < 1) {
        const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(w * s)); t.height = Math.max(1, Math.round(h * s));
        t.getContext('2d').drawImage(img, ox * s, oy * s, lw * s, lh * s);
        g.clearRect(0, 0, w, h); g.drawImage(t, 0, 0, t.width, t.height, 0, 0, w, h);
      }
    };
    const siap = () => {
      gambar(TAHAP[0]);
      const amat = new IntersectionObserver((m) => {
        if (!m[0].isIntersecting) return;
        amat.disconnect();
        let i = 0;
        const maju = () => { i += 1; if (i >= TAHAP.length - 1) return kotak.classList.add('is-tajam'); gambar(TAHAP[i]); setTimeout(maju, i === 1 ? 300 : 110); };
        setTimeout(maju, 300);
      }, { rootMargin: '0px 0px -20% 0px' });
      amat.observe(kotak);
    };
    if (img.complete && img.naturalWidth) siap(); else img.addEventListener('load', siap, { once: true });
  });
}

/* ---------- kolom lentur (Codrops: elastic grid scroll) ---------- */
function bangunLentur() {
  if (tenang || kueri.has('snap')) return;
  const grup = [...document.querySelectorAll('[data-lentur]')].map((g) => {
    const anak = [...g.children];
    const tengah = (anak.length - 1) / 2;
    return anak.map((el, i) => ({ el, halus: scrollY, laju: 0.2 - Math.abs(i - tengah) * 0.045 }));
  }).flat();
  if (!grup.length) return;
  grup.forEach((k) => k.el.classList.add('lentur'));
  const putar = () => {
    const y = scrollY;
    grup.forEach((k) => {
      k.halus += (y - k.halus) * k.laju;
      const geser = jepit(y - k.halus, -72, 72);
      k.el.style.transform = Math.abs(geser) < 0.1 ? '' : `translate3d(0, ${geser.toFixed(2)}px, 0)`;
    });
    requestAnimationFrame(putar);
  };
  if (innerWidth > 820) requestAnimationFrame(putar);
}

/* ---------- deret seret dengan momentum (Codrops: draggable image strip) ---------- */
function bangunDeret() {
  document.querySelectorAll('.deret').forEach((d) => {
    let tekan = false, awalX = 0, awalGulir = 0, laju = 0, lalu = 0, waktu = 0, pindah = 0, raf = 0;
    d.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      tekan = true; pindah = 0; awalX = lalu = e.clientX; awalGulir = d.scrollLeft; waktu = performance.now(); laju = 0;
      cancelAnimationFrame(raf);
    });
    addEventListener('pointermove', (e) => {
      if (!tekan) return;
      const dx = e.clientX - awalX; pindah = Math.max(pindah, Math.abs(dx));
      if (pindah > 6) d.classList.add('is-seret');
      const kini = performance.now();
      laju = (e.clientX - lalu) / Math.max(1, kini - waktu); lalu = e.clientX; waktu = kini;
      d.scrollLeft = awalGulir - dx;
    });
    addEventListener('pointerup', () => {
      if (!tekan) return;
      tekan = false;
      let sisa = -laju * 1000 * (0.998 / (1 - 0.998)) / 1000;
      const luncur = () => {
        const langkah = sisa * 0.08; sisa -= langkah; d.scrollLeft += langkah;
        if (Math.abs(sisa) > 0.5) raf = requestAnimationFrame(luncur); else d.classList.remove('is-seret');
      };
      if (pindah > 6) raf = requestAnimationFrame(luncur); else d.classList.remove('is-seret');
    });
    d.addEventListener('click', (e) => { if (pindah > 6) e.preventDefault(); }, true);
  });
}

/* ---------- papan nama di kaki: pas selebar grid ---------- */
function bangunPapan() {
  const el = document.querySelector('.kaki__papan');
  if (!el) return;
  const pas = () => {
    el.style.fontSize = '100px';
    const jarak = 0.14 * 100; // jarak huruf terakhir tidak dihitung
    const lebar = el.getBoundingClientRect().width - jarak;
    const wadah = el.parentElement.getBoundingClientRect().width;
    el.style.fontSize = `${Math.floor((wadah / lebar) * 1000) / 10}px`;
  };
  document.fonts.ready.then(pas);
  addEventListener('resize', pas);
}

/* ---------- garis bantu grid dan gulir halus ---------- */
function bangunKisi() {
  if (!kueri.has('grid')) return;
  akar.classList.add('pakai-kisi');
  const kisi = document.createElement('div');
  kisi.className = 'kisi'; kisi.setAttribute('aria-hidden', 'true');
  kisi.innerHTML = `<div class="wadah">${'<i></i>'.repeat(12)}</div>`;
  document.body.append(kisi);
}
async function bangunGulir() {
  if (tenang || kueri.has('nolenis') || kueri.has('snap') || akar.dataset.gulir === 'mandiri') return;
  try {
    const { default: Lenis } = await import('https://unpkg.com/lenis@1.3.26/dist/lenis.mjs');
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    const putar = (t) => { lenis.raf(t); requestAnimationFrame(putar); };
    requestAnimationFrame(putar);
  } catch { /* tanpa Lenis halaman tetap bisa digulir biasa */ }
}

bangunTema(); bangunNav(); bangunPapan(); bangunKisi(); bangunMuncul(); bangunCahaya(); bangunPiksel(); bangunLentur(); bangunDeret(); bangunGulir();
akar.classList.add('siap');
