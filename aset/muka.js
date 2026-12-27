import { adegan, jepit, diam } from './gulir.js';

const lapis = [...document.querySelectorAll('.lapis')];
if (lapis.length && !diam) {
  let minta = false;
  const hitung = () => {
    minta = false;
    const kotak = lapis.map((el) => el.getBoundingClientRect());
    lapis.forEach((el, n) => {
      const berikut = kotak[n + 1];
      const t = berikut ? jepit(1 - (berikut.top - kotak[n].top) / kotak[n].height) : 0;
      el.style.setProperty('--t', t.toFixed(3));
    });
  };
  const jadwal = () => { if (!minta) { minta = true; requestAnimationFrame(hitung); } };
  addEventListener('scroll', jadwal, { passive: true }); addEventListener('resize', jadwal); hitung();
}
const jajar = document.querySelector('.jajar');
adegan(jajar, (p) => jajar.style.setProperty('--p', diam ? 0.5 : p.toFixed(4)));
