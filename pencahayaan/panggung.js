import * as THREE from 'three';
import Lenis from 'lenis';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export { THREE };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
export const antara = (p, a, b) => smooth((p - a) / (b - a));
export const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
export const LAMPU = JSON.parse(document.getElementById('data-lampu').textContent);
export const cari = (id) => LAMPU.find((b) => b.id === id);
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const query = new URLSearchParams(location.search);
const root = document.documentElement;
export const layar = { tegak: innerWidth <= 820 || innerWidth / innerHeight < 0.8 };
export const HANGAT = new THREE.Color('#ffc58a');

const acak = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
function kanvas(w, h, gambar, ulang = true, warna = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  gambar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (warna) t.colorSpace = THREE.SRGBColorSpace;
  if (ulang) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export const TEKSTUR = {
  bulat: kanvas(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.42)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }, false),
  bayang: kanvas(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,0.9)'); r.addColorStop(0.55, 'rgba(0,0,0,0.45)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }, false),
  kayu: kanvas(1024, 1024, (g, w, h) => {
    const r = acak(7);
    const n = 8, ph = h / n;
    for (let i = 0; i < n; i++) {
      let x = -r() * 600;
      while (x < w) {
        const pj = 520 + r() * 420;
        const l = 0.86 + r() * 0.2;
        g.fillStyle = `rgb(${Math.round(150 * l)},${Math.round(112 * l)},${Math.round(78 * l)})`;
        g.fillRect(x, i * ph, pj, ph);
        for (let k = 0; k < 26; k++) {
          const y = i * ph + r() * ph;
          g.strokeStyle = `rgba(${r() < 0.5 ? '60,38,22' : '210,170,120'},${0.05 + r() * 0.09})`;
          g.lineWidth = 0.6 + r() * 1.8;
          g.beginPath(); g.moveTo(x, y);
          g.bezierCurveTo(x + pj * 0.3, y + (r() - 0.5) * 8, x + pj * 0.7, y + (r() - 0.5) * 8, x + pj, y + (r() - 0.5) * 6);
          g.stroke();
        }
        g.fillStyle = 'rgba(40,26,16,0.55)'; g.fillRect(x, i * ph, 2, ph);
        x += pj;
      }
      g.fillStyle = 'rgba(40,26,16,0.5)'; g.fillRect(0, i * ph, w, 2);
    }
  }),
  batu: kanvas(1024, 1024, (g, w, h) => {
    const r = acak(11);
    g.fillStyle = '#d9cfc0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '120,100,80' : '250,244,232'},${r() * 0.06})`;
      g.fillRect(r() * w, r() * h, 20 + r() * 120, 1 + r() * 3);
    }
    g.strokeStyle = 'rgba(90,75,60,0.35)'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); }
  }),
  marmer: kanvas(1024, 1024, (g, w, h) => {
    const r = acak(23);
    g.fillStyle = '#ece8e1'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(110,104,98,${0.05 + r() * 0.18})`; g.lineWidth = 0.5 + r() * 2.4;
      g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y);
      while (y < h) { x += (r() - 0.5) * 90; y += 40 + r() * 70; g.lineTo(x, y); }
      g.stroke();
    }
  }),
  sudut: kanvas(4, 256, (g, w, h) => {
    const r = g.createLinearGradient(0, h, 0, 0);
    r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.35, 'rgba(0,0,0,0.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }, false),
  karpet: kanvas(512, 512, (g, w, h) => {
    const r = acak(31);
    g.fillStyle = '#b9ab98'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,80,68' : '230,222,208'},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
  }),
};
export function lukisan(seed) {
  return kanvas(512, 640, (g, w, h) => {
    const r = acak(seed);
    const palet = ['#d8cbb6', '#b98b67', '#7d5a45', '#2c2724', '#e9e1d3', '#a39a8c'];
    g.fillStyle = palet[Math.floor(r() * 2) * 4]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = palet[Math.floor(r() * palet.length)];
      g.globalAlpha = 0.6 + r() * 0.4;
      g.beginPath();
      if (r() < 0.5) g.arc(r() * w, r() * h, 60 + r() * 200, 0, Math.PI * 2);
      else g.rect(r() * w * 0.6, r() * h * 0.6, 80 + r() * 260, 120 + r() * 300);
      g.fill();
    }
    g.globalAlpha = 1;
  }, false);
}

const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
const pemuat = new GLTFLoader().setDRACOLoader(draco);
const simpanan = new Map();
export function muatModel(url) {
  const coba = (k) => pemuat.loadAsync(url).then((g) => g.scene)
    .catch(() => (k < 4 ? new Promise((r) => setTimeout(r, 400 * (k + 1))).then(() => coba(k + 1)) : null));
  if (!simpanan.has(url)) simpanan.set(url, coba(0));
  return simpanan.get(url);
}
export function salin(asal) {
  const s = asal.clone(true);
  s.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.frustumCulled = true; } });
  return s;
}

export async function mulai({ BASE, SCENES, siapkan }) {
  const canvas = document.getElementById('stage');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { root.classList.add('no-webgl', 'is-ready'); return; }
  const dpr = Math.min(devicePixelRatio || 1, layar.tegak ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // nada diatur di OutputPass

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 400);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const hemi = new THREE.HemisphereLight('#fff3e4', '#3b3029', 1);
  const matahari = new THREE.DirectionalLight('#ffd2a6', 1);
  matahari.position.set(-14, 16, 22);
  scene.add(hemi, matahari, matahari.target);
  matahari.target.position.set(22, 0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  matahari.castShadow = true;
  matahari.shadow.mapSize.set(layar.tegak ? 1024 : 2048, layar.tegak ? 1024 : 2048);
  Object.assign(matahari.shadow.camera, { left: -26, right: 26, top: 16, bottom: -16, near: 5, far: 90 });
  matahari.shadow.bias = -0.0004;
  matahari.shadow.normalBias = 0.02;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 1.0);
  composer.addPass(bloom);
  const keluaran = new OutputPass();
  composer.addPass(keluaran);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.05;

  const view = { w: 1, h: 1, portrait: false };
  const warna = {};
  const lampuSemua = [];
  const ctx = { THREE, scene, camera, renderer, view, warna, lampuSemua, hemi, matahari, pemuat: muatModel };

  const baca = (n) => new THREE.Color(getComputedStyle(root).getPropertyValue(n).trim() || '#000');
  const tema = () => {
    warna.dasar = baca('--dasar');
    warna.teks = baca('--teks');
    scene.background = warna.dasar.clone();
    ctx.ubahTema?.();
  };
  ctx.tema = tema;
  document.addEventListener('tema', tema);

  ctx.proyek = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * view.w, (-p.y * 0.5 + 0.5) * view.h, p.z < 1]; };

  const resize = () => {
    view.w = canvas.clientWidth || innerWidth;
    view.h = canvas.clientHeight || innerHeight;
    view.portrait = view.w <= 820 || view.w / view.h < 0.8;
    layar.tegak = view.portrait;
    renderer.setSize(view.w, view.h, false);
    composer.setSize(view.w, view.h);
    bloom.resolution.set(view.w / 2, view.h / 2);
    camera.aspect = view.w / view.h;
  };
  resize();
  addEventListener('resize', resize);

  const adegan = await siapkan(ctx);
  tema();

  const sections = [...document.querySelectorAll('[data-scene]')];
  const KEYS = Object.keys(BASE);
  const sceneState = (i, p) => ({ ...BASE, ...SCENES[sections[i].dataset.scene](p) });
  function targetState() {
    const vh = innerHeight;
    let index = 0;
    const rects = sections.map((s, i) => { const r = s.getBoundingClientRect(); if (r.top < vh) index = i; return r; });
    rects.forEach((r, i) => sections[i].classList.toggle('is-in', r.top < vh * 0.55 && r.bottom > vh * 0.8));
    const r = rects[index];
    const hold = clamp(-r.top / Math.max(r.height - vh, 1));
    const now = sceneState(index, hold);
    now.bagian = index;
    now.p = hold;
    const handOff = index === 0 ? 1 : clamp(1 - r.top / vh);
    if (handOff >= 1) return now;
    const before = sceneState(index - 1, 1);
    const t = smooth(handOff);
    const out = { bagian: index, p: hold };
    KEYS.forEach((k) => { out[k] = lerp(before[k], now[k], t); });
    return out;
  }

  let lenis = null;
  if (finePointer && !reduceMotion && !query.has('nolenis')) lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { duration: 1.4 }); else t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  let terlihat = true;
  const kaki = document.querySelector('.kaki');
  if (kaki) new IntersectionObserver(([e]) => { terlihat = !(e.isIntersecting && e.intersectionRatio > 0.98); }, { threshold: [0, 0.98, 1] }).observe(kaki);

  const state = { ...BASE };
  const target = new THREE.Vector3();
  let last = performance.now();
  let first = true;
  const frame = (time) => {
    requestAnimationFrame(frame);
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (lenis) lenis.raf(time);
    if (document.hidden || !terlihat) return;
    const goal = targetState();
    const follow = reduceMotion || first || query.has('snap') ? 1 : 1 - Math.exp(-dt / 0.16);
    first = false;
    KEYS.forEach((k) => { state[k] += (goal[k] - state[k]) * follow; });
    state.bagian = goal.bagian;
    state.p = goal.p;
    const ease = reduceMotion ? 1 : 1 - Math.exp(-dt / 0.25);
    pointer.sx += (pointer.x - pointer.sx) * ease;
    pointer.sy += (pointer.y - pointer.sy) * ease;
    const alive = reduceMotion ? 0 : 1;

    const yaw = THREE.MathUtils.degToRad(state.putar + alive * pointer.sx * 2.5);
    const pitch = THREE.MathUtils.degToRad(state.angguk - alive * pointer.sy * 1.2);
    const jarak = state.jarak;
    target.set(state.tx, state.ty, state.tz);
    camera.position.set(
      target.x + jarak * Math.sin(yaw) * Math.cos(pitch),
      target.y + jarak * Math.sin(pitch),
      target.z + jarak * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(target);
    camera.fov = state.fov;
    const ox = view.portrait ? 0 : state.ox;
    const oy = view.portrait ? state.oy : 0;
    camera.setViewOffset(view.w, view.h, -ox * view.w, oy * view.h, view.w, view.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    adegan.terapkan(state, time / 1000, dt);
    composer.render(dt);
    if (!root.classList.contains('is-ready')) root.classList.add('is-ready');
  };
  requestAnimationFrame(frame);
  if (query.has('debug')) window.__panggung = { state, camera, scene, ctx, renderer, bloom };
}

export function taruhTag(el, x, y, atas = true) {
  const w = (el._w ||= el.offsetWidth || 120);
  const cx = clamp(x, w / 2 + 10, innerWidth - w / 2 - 10);
  el.style.transform = `translate(${cx.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${atas ? '-100%' : '0'})`;
  return x > -40 && x < innerWidth + 40 && y > 40;
}
