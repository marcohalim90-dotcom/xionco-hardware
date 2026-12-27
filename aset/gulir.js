export const kurangi = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const diam = kurangi || new URLSearchParams(location.search).has('snap');
export const jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const rentang = (p, a, b) => jepit((p - a) / (b - a));
export const halus = (t) => t * t * (3 - 2 * t);
export const keluar = (t) => 1 - Math.pow(1 - t, 3);
export const campur = (a, b, t) => a + (b - a) * t;

const daftar = [];
let minta = false;
function hitung() {
  minta = false;
  for (const d of daftar) {
    const r = d.el.getBoundingClientRect();
    const jarak = r.height - innerHeight;
    const p = diam ? 1 : jarak <= 0 ? jepit((innerHeight - r.top) / (innerHeight + r.height)) : jepit(-r.top / jarak);
    const tampak = r.bottom > -200 && r.top < innerHeight + 200;
    if (Math.abs(p - d.p) > 0.0004 || tampak !== d.tampak) { d.p = p; d.tampak = tampak; d.fn(p, d.el, tampak); }
  }
}
const jadwal = () => { if (!minta) { minta = true; requestAnimationFrame(hitung); } };
addEventListener('scroll', jadwal, { passive: true });
addEventListener('resize', jadwal);
addEventListener('load', jadwal);

/** el: bagian tinggi dengan anak lekat. fn(p, el, tampak): p = 0..1 sepanjang bagian itu. */
export function adegan(el, fn) {
  if (!el) return;
  daftar.push({ el, fn, p: -1, tampak: null });
  jadwal();
}

/** Pegas teredam: panggil .ke(target) kapan saja, nilai mengikuti dengan kecepatan yang terbawa. */
export function pegas(ubah, { kaku = 170, redam = 22, awal = 0 } = {}) {
  let x = awal, v = 0, t = awal, jalan = false, lalu = 0;
  const langkah = (kini) => {
    const dt = Math.min(0.032, (kini - lalu) / 1000 || 0.016); lalu = kini;
    v += (-kaku * (x - t) - redam * v) * dt; x += v * dt;
    ubah(x, v);
    if (Math.abs(v) > 0.002 || Math.abs(x - t) > 0.0008) requestAnimationFrame(langkah); else { x = t; v = 0; jalan = false; ubah(x, 0); }
  };
  const mulai = () => { if (!jalan) { jalan = true; lalu = performance.now(); requestAnimationFrame(langkah); } };
  return {
    ke(n, kecepatan) { t = n; if (kecepatan !== undefined) v = kecepatan; if (diam) { x = n; v = 0; ubah(x, 0); } else mulai(); },
    pasang(n) { x = t = n; v = 0; ubah(x, 0); },
    get nilai() { return x; }, get tujuan() { return t; },
  };
}

/** Proyeksi momentum ala gulir: ke mana sebuah lemparan akan berhenti. */
export const proyeksi = (kecepatan, laju = 0.994) => (kecepatan / 1000) * laju / (1 - laju);
