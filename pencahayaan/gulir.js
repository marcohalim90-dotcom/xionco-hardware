import * as THREE from 'three';
import Lenis from 'lenis';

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

const CADANGAN = { gantung: [40, 20, 40], dinding: [12, 30, 6], lantai: [30, 150, 30] }; // lampu tanpa ukuran toko
const HANGAT = new THREE.Color('#ffd7a3');

function teksturBulat() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const BULAT = teksturBulat();

const bahanBerkas = (kuat = 0.24) => new THREE.ShaderMaterial({
  uniforms: { uN: { value: 0 }, uWarna: { value: HANGAT.clone() }, uKuat: { value: kuat } },
  vertexShader: /* glsl */ `varying float vT; varying vec3 vN; varying vec3 vV;
    void main() { vT = uv.y; vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`,
  fragmentShader: /* glsl */ `uniform float uN; uniform vec3 uWarna; uniform float uKuat; varying float vT; varying vec3 vN; varying vec3 vV;
    void main() { float tepi = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); float a = pow(vT, 1.7) * tepi * uN * uKuat; gl_FragColor = vec4(uWarna, a); }`,
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
});

export function mulai({ BASE, SCENES, siapkan }) {
  const canvas = document.getElementById('stage');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { root.classList.add('no-webgl', 'is-ready'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 300);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.6);
  const arah = new THREE.DirectionalLight(0xffffff, 1.1);
  arah.position.set(-3, 6, 5);
  scene.add(hemi, arah);

  const view = { w: 1, h: 1, portrait: false };
  const warna = {};
  const bahan = {
    badan: new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 }),
    kira: new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, opacity: 0.22, depthWrite: false }),
    garisKira: new THREE.LineDashedMaterial({ dashSize: 0.04, gapSize: 0.03, transparent: true, opacity: 0.8 }),
    kabel: new THREE.MeshBasicMaterial(),
    lantai: new THREE.MeshBasicMaterial(),
    dinding: new THREE.MeshBasicMaterial(),
    perabot: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    orang: new THREE.MeshBasicMaterial(),
  };
  const lampuSemua = [];
  const ctx = { THREE, scene, camera, renderer, view, warna, bahan, gelap: true, lampuSemua, terang: 1 };

  const baca = (n) => new THREE.Color(getComputedStyle(root).getPropertyValue(n).trim() || '#000');
  const tema = () => {
    warna.dasar = baca('--dasar');
    warna.teks = baca('--teks');
    const lum = warna.dasar.r * 0.3 + warna.dasar.g * 0.59 + warna.dasar.b * 0.11;
    ctx.gelap = lum < 0.35;
    scene.background = warna.dasar.clone();
    const campur = (k) => warna.dasar.clone().lerp(warna.teks, k);
    bahan.lantai.color.copy(campur(ctx.gelap ? 0.05 : 0.07));
    bahan.dinding.color.copy(campur(ctx.gelap ? 0.025 : 0.035));
    bahan.badan.color.copy(campur(ctx.gelap ? 0.42 : 0.5));
    bahan.kira.color.copy(campur(0.5));
    bahan.garisKira.color.copy(campur(0.6));
    bahan.kabel.color.copy(campur(0.45));
    bahan.perabot.color.copy(campur(ctx.gelap ? 0.12 : 0.16));
    bahan.orang.color.copy(campur(ctx.gelap ? 0.16 : 0.2));
    const tambah = ctx.gelap ? THREE.AdditiveBlending : THREE.NormalBlending;
    lampuSemua.forEach((l) => l.campur(tambah));
  };
  ctx.tema = tema;
  tema();
  document.addEventListener('tema', () => { tema(); });

  ctx.buatLampu = (b, opsi) => { const l = buatLampu(ctx, b, opsi); lampuSemua.push(l); l.campur(ctx.gelap ? THREE.AdditiveBlending : THREE.NormalBlending); return l; };
  ctx.kotak = (w, h, d, x, y, z, m = bahan.perabot) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y + h / 2, z); scene.add(k); return k; };
  ctx.orang = (x, z) => {
    const g = new THREE.Group();
    const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.02, 6, 16), bahan.orang);
    badan.position.y = 0.17 + 0.51 + 0.02;
    const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), bahan.orang);
    kepala.position.y = 1.59;
    g.add(badan, kepala);
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  };
  ctx.proyek = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * view.w, (-p.y * 0.5 + 0.5) * view.h, p.z < 1]; };

  const adegan = siapkan(ctx);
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

  const resize = () => {
    view.w = canvas.clientWidth || innerWidth;
    view.h = canvas.clientHeight || innerHeight;
    view.portrait = view.w <= 820 || view.w / view.h < 0.8;
    layar.tegak = view.portrait;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
  };
  resize();
  addEventListener('resize', resize);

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

  const state = { ...BASE };
  const target = new THREE.Vector3();
  let last = performance.now();
  let first = true;
  const frame = (time) => {
    requestAnimationFrame(frame);
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (lenis) lenis.raf(time);
    if (document.hidden) return;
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
    const jarak = state.jarak * (view.portrait ? state.pj : 1);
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
    hemi.intensity = 0.35 + 1.25 * state.terang;
    arah.intensity = 0.2 + 0.9 * state.terang;

    adegan.terapkan(state, time / 1000, dt);
    renderer.render(scene, camera);
    if (!root.classList.contains('is-ready')) root.classList.add('is-ready');
  };
  requestAnimationFrame(frame);
  if (query.has('debug')) window.__panggung = { state, camera, scene, ctx };
}

function buatLampu(ctx, b, { plafon = 2.8 } = {}) {
  const { bahan } = ctx;
  const [cw, ch, cd] = CADANGAN[b.jenis];
  const w = (b.w || cw) / 100, h = (b.h || ch) / 100, d = (b.d || cd) / 100;
  const pasti = b.pasti && b.w;
  const grup = new THREE.Group();
  const badan = new THREE.Group();
  grup.add(badan);
  const nyalaBahan = new THREE.MeshBasicMaterial({ color: 0x777777, side: THREE.DoubleSide });
  const kolamBahan = new THREE.MeshBasicMaterial({ map: BULAT, color: HANGAT, transparent: true, depthWrite: false, opacity: 0 });
  const haloBahan = new THREE.SpriteMaterial({ map: BULAT, color: HANGAT, transparent: true, depthWrite: false, opacity: 0 });
  const jenis = b.bentuk || 'batang';
  const berkas = bahanBerkas(jenis === 'batang' ? 0.11 : 0.22);

  const tambahBadan = (geo, ke = badan) => {
    const m = new THREE.Mesh(geo, pasti ? bahan.badan : bahan.kira);
    ke.add(m);
    if (!pasti) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), bahan.garisKira);
      e.computeLineDistances();
      e.position.copy(m.position);
      e.rotation.copy(m.rotation);
      ke.add(e);
      return [m, e];
    }
    return [m];
  };
  const halo = new THREE.Sprite(haloBahan);
  const L = { b, grup, badan, w, h, d, n: 0, kabel: 0, plafon, isi: 1 };

  if (b.jenis === 'gantung') {
    const kabel = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 6).translate(0, -0.5, 0), bahan.kabel);
    grup.add(kabel);
    L.kabel = Math.min((b.kabel || 80) / 100, plafon - h - 0.9);
    let bawahY = -h;
    let sumber;
    if (jenis === 'batang') {
      tambahBadan(new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0));
      sumber = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, d * 0.8).rotateX(Math.PI / 2), nyalaBahan);
    } else if (jenis === 'piring') {
      tambahBadan(new THREE.CylinderGeometry(w / 2, w / 2, h, 48).translate(0, -h / 2, 0));
      sumber = new THREE.Mesh(new THREE.CircleGeometry(w / 2 * 0.94, 48).rotateX(Math.PI / 2), nyalaBahan);
    } else {
      const atas = jenis === 'kap' ? w / 2 * 0.42 : w / 2 * 0.9;
      tambahBadan(new THREE.CylinderGeometry(atas, w / 2, h, 48, 1, true).translate(0, -h / 2, 0));
      tambahBadan(new THREE.CircleGeometry(atas, 32).rotateX(-Math.PI / 2));
      sumber = new THREE.Mesh(new THREE.CircleGeometry(w / 2 * 0.9, 48).rotateX(Math.PI / 2), nyalaBahan);
      bawahY = -h * 0.82;
    }
    sumber.position.y = bawahY - 0.002;
    badan.add(sumber);
    const sebar = jenis === 'batang' ? 0.22 : 0.36;
    let geo;
    if (jenis === 'batang') {
      geo = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true).rotateY(Math.PI / 4);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const atas = pos.getY(i) > 0;
        pos.setX(i, Math.sign(pos.getX(i)) * (w / 2 + (atas ? 0 : sebar)));
        pos.setZ(i, Math.sign(pos.getZ(i)) * (d / 2 + (atas ? 0 : sebar)));
      }
      geo.computeVertexNormals();
    } else {
      geo = new THREE.CylinderGeometry(w / 2 * 0.9, w / 2 * 0.9 + sebar, 1, 40, 1, true);
    }
    geo.translate(0, -0.5, 0);
    const kerucut = new THREE.Mesh(geo, berkas);
    kerucut.position.y = bawahY;
    badan.add(kerucut);
    const kolam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), kolamBahan);
    grup.add(kolam);
    halo.position.y = bawahY;
    badan.add(halo);
    const s = Math.max(w, d) * 1.05 + 0.25;
    halo.scale.set(s, s * 0.5, 1);
    L.setKabel = (m) => {
      L.kabel = m;
      kabel.scale.y = Math.max(m, 0.001);
      badan.position.y = -m;
      const turun = Math.max(plafon - m + bawahY, 0.05);
      kerucut.scale.y = turun;
      kolam.position.y = -plafon + 0.003;
      kolam.scale.set(w + sebar * 2.6 + 0.4, 1, d + sebar * 2.6 + 0.4);
    };
    L.setKabel(L.kabel);
    L.tinggiBawah = () => plafon - L.kabel - h; // tinggi badan bawah dari lantai
    L.atur = (n) => { berkas.uniforms.uN.value = n; kolamBahan.opacity = n * 0.5; haloBahan.opacity = n * 0.4; };
  } else if (b.jenis === 'dinding') {
    tambahBadan(new THREE.BoxGeometry(w, h, d).translate(0, 0, d / 2));
    const muka = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, h * 0.97).translate(0, h * 0.97 / 2, 0), nyalaBahan);
    muka.position.set(0, -h * 0.97 / 2, d + 0.002);
    badan.add(muka);
    const basuh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), kolamBahan);
    basuh.position.z = 0.004;
    basuh.scale.set(w + 0.7, h + 0.8, 1);
    grup.add(basuh);
    halo.position.z = d + 0.02;
    const s = Math.max(w, h) * 0.5 + 0.3;
    halo.scale.set(s, s, 1);
    badan.add(halo);
    L.setIsi = (f) => { L.isi = f; muka.scale.y = Math.max(f, 0.001); };
    L.atur = (n) => { kolamBahan.opacity = n * 0.38; haloBahan.opacity = n * 0.22; basuh.scale.y = (h + 0.8) * (0.4 + 0.6 * L.isi); };
  } else {
    const kh = clamp(h * 0.2, 0.14, 0.36), kr = w / 2;
    const rb = clamp(kr * 0.9, 0.12, 0.2);
    tambahBadan(new THREE.CylinderGeometry(rb, rb, 0.025, 32).translate(0, 0.0125, 0));
    tambahBadan(new THREE.CylinderGeometry(0.011, 0.011, h - kh, 8).translate(0, (h - kh) / 2, 0));
    tambahBadan(new THREE.CylinderGeometry(kr * 0.78, kr, kh, 40, 1, true).translate(0, h - kh / 2, 0));
    const sumber = new THREE.Mesh(new THREE.CircleGeometry(kr * 0.92, 40).rotateX(Math.PI / 2), nyalaBahan);
    sumber.position.y = h - kh + 0.002;
    badan.add(sumber);
    const geo = new THREE.CylinderGeometry(kr * 0.9, kr * 0.9 + 0.35, 1, 40, 1, true).translate(0, -0.5, 0);
    const kerucut = new THREE.Mesh(geo, berkas);
    kerucut.position.y = h - kh;
    kerucut.scale.y = h - kh;
    badan.add(kerucut);
    const kolam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), kolamBahan);
    kolam.position.y = 0.004;
    kolam.scale.set(kr * 2 + 1.3, 1, kr * 2 + 1.3);
    grup.add(kolam);
    halo.position.y = h - kh * 0.6;
    const s = kr * 2 + 0.6;
    halo.scale.set(s, s, 1);
    badan.add(halo);
    L.atur = (n) => { berkas.uniforms.uN.value = n * 0.8; kolamBahan.opacity = n * 0.55; haloBahan.opacity = n * 0.6; };
  }

  const gelapWarna = new THREE.Color(0x555555);
  L.nyala = (n) => {
    L.n = n;
    nyalaBahan.color.copy(gelapWarna).lerp(HANGAT, clamp(n));
    L.atur(clamp(n) * (ctx.terangLampu ?? 1));
  };
  L.campur = (mode) => {
    kolamBahan.blending = mode; haloBahan.blending = mode; berkas.blending = mode;
    kolamBahan.needsUpdate = haloBahan.needsUpdate = berkas.needsUpdate = true;
    gelapWarna.copy(bahan.badan.color).multiplyScalar(0.7);
    L.nyala(L.n);
  };
  L.nyala(0);
  ctx.scene.add(grup);
  return L;
}

export function garisUkur(line, label, a, b, offset) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * offset, ny = (dx / len) * offset;
  line.style.width = len.toFixed(1) + 'px';
  line.style.transform = `translate(${(a[0] + nx).toFixed(1)}px, ${(a[1] + ny).toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`;
  label.style.transform = `translate(${((a[0] + b[0]) / 2 + nx * 2.2).toFixed(1)}px, ${((a[1] + b[1]) / 2 + ny * 2.2).toFixed(1)}px) translate(-50%, -50%)`;
}

export function taruhTag(el, x, y, atas = true) {
  const w = (el._w ||= el.offsetWidth || 120);
  const cx = clamp(x, w / 2 + 10, innerWidth - w / 2 - 10);
  el.style.transform = `translate(${cx.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${atas ? '-100%' : '0'})`;
  return x > -40 && x < innerWidth + 40 && y > 40;
}

export function tulis(el, teks) { if (el && el.textContent !== teks) el.textContent = teks; }
