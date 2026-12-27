import * as THREE from 'three';
import Lenis from 'lenis';

const W = 1.22;
const H = 2.44;
const query = new URLSearchParams(location.search);
const EYE = 1.22;
const FLOOR = -EYE;
const BOX_MIN = new THREE.Vector3(-9.93, FLOOR, -21.74);
const BOX_MAX = new THREE.Vector3(11.71, 8.54, 4.9);
const PHOTO = new THREE.Vector4(788 / 1536, 1 - 590 / 1024, 853 / 1536, 853 / 1024); // pusat u, v dan panjang fokus u, v
const PUTAR = Number(query.get('putar')) || 0; // untuk memeriksa: putaran tambahan (derajat)
const kelasAwal = document.documentElement.classList;
const ALUR = kelasAwal.contains('alur') || query.has('alur');
const UJI = query.has('uji') || ALUR;
if (UJI) document.documentElement.classList.add('uji');
if (ALUR) document.documentElement.classList.add('alur');
const WIDE = Number(query.get('k')) || 0.4; // < 1 = pantulan lebih lebar (mata pantulan didekatkan ke lembar)
const SPOT = new THREE.Vector3(0, FLOOR, -WIDE * 4.2); // tempat lembar berdiri: mata pantulan jatuh tepat di kamera foto
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

const TONES = [
  { name: 'Silver', tint: [0.95, 0.955, 0.96], two: true, chip: 'linear-gradient(135deg,#f4f4f1,#acaba2 52%,#dcdbd5)', text: 'Pantulan netral seperti cermin kaca biasa.' },
  { name: 'Blessing Gold', tint: [0.686, 0.486, 0.19], two: true, chip: 'linear-gradient(135deg,#d9c489,#917b4a 52%,#bba26a)', text: 'Pantulan emas dengan nuansa hangat.' },
  { name: 'Rose Gold', tint: [0.761, 0.445, 0.317], chip: 'linear-gradient(135deg,#dcb39c,#98765f 52%,#bf9781)', text: 'Pantulan merah muda dengan sentuhan tembaga.' },
  { name: 'Bronze', tint: [0.423, 0.405, 0.415], chip: 'linear-gradient(135deg,#b3b0aa,#74716c 52%,#96938e)', text: 'Pantulan abu-abu asap bernuansa gelap.' },
  { name: 'Natural Brown', tint: [0.666, 0.405, 0.234], chip: 'linear-gradient(135deg,#d0ac86,#8f7152 52%,#b59270)', text: 'Pantulan cokelat madu yang hangat.' },
  { name: 'Black', tint: [0.041, 0.041, 0.047], chip: 'linear-gradient(135deg,#5a5a5c,#161616 52%,#343436)', text: 'Pantulan hitam pekat dengan permukaan mengilap.' },
  { name: 'Ocean Blue', tint: [0.033, 0.383, 1.0], chip: 'linear-gradient(135deg,#6cb2e6,#1f6eab 52%,#3f8fca)', text: 'Pantulan biru laut yang terang.' },
  { name: 'Emerald Jade', tint: [0.012, 0.478, 0.628], chip: 'linear-gradient(135deg,#4fc0c6,#057a83 52%,#2a9ea6)', text: 'Pantulan dengan rona hijau toska.' },
  { name: 'Inferno Red', tint: [0.937, 0.035, 0.032], chip: 'linear-gradient(135deg,#e8625a,#a7201c 52%,#c93c35)', text: 'Pantulan merah terang yang menyala.' }
];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
const BASE = { rig: 0, yaw: 0, lean: 1.5, bend: -0.04, twist: 0, film: 1, hf: 0.686, fov: 0, cr: 0, ch: 1.3, cn: 4.2, tx: 0, ty: 0.52, ox: 0.19, oy: 0.145, pf: 0.66, dims: 0, ly: 0 }; // oy dan pf hanya dipakai di layar tegak
const SCENES = {
  hero: (p) => ({ yaw: lerp(-10, 8, p), pf: 0.58, oy: 0.185 }),
  belakang: (p) => ({ yaw: lerp(168, 126, p), film: 0 }),
  film: (p) => ({ yaw: lerp(10, -4, p), film: smooth((p - 0.06) / 0.86) }),
  lentur: (p) => ({ yaw: lerp(-14, 2, p), bend: lerp(-0.1, -0.7, smooth(p)), twist: lerp(0, 0.14, p), lean: 1 }),
  tebal: (p) => ({ rig: -40, yaw: 0, lean: 0, bend: 0, fov: 20, cr: lerp(-0.705, -0.695, p), ch: 2.42, cn: lerp(0.078, 0.066, p), tx: -0.5, ty: 0.9945, ox: 0.1, oy: 0.04 }),
  warna: (p) => ({ yaw: lerp(-10, 6, p), pf: 0.56, oy: 0.19 }),
  ukuran: () => ({ yaw: 0, lean: 0, bend: 0, hf: 0.552, ty: 0.5, dims: 1 }),
  pesan: () => ({ yaw: 12, bend: -0.1 })
};
const SCENES_ALUR = {
  hero: (p) => ({ yaw: lerp(0, 10, p), hf: lerp(0.8, 0.74, p), ox: 0, ly: lerp(-0.38, 0, smooth(p)), pf: 0.53, oy: 0.155 }),
  belakang: (p) => ({ yaw: lerp(180, 148, p), hf: 0.7, ox: -0.2, pf: 0.66 }),
  film: (p) => ({ yaw: lerp(-20, -6, p), hf: 1.3, ox: 0.25, ly: 0.04, ch: 0.85, cn: 3.6, ty: 0.56, film: smooth((p - 0.06) / 0.86), pf: 0.4 }),
  lentur: (p) => ({ yaw: lerp(-28, 8, p), hf: 0.58, ox: 0, ly: -0.28, bend: lerp(-0.1, -0.95, smooth(p)), twist: lerp(0, 0.18, p), lean: 1, pf: 0.75 }),
  tebal: SCENES.tebal,
  warna: (p) => ({ yaw: lerp(-26, 22, p), hf: 0.58, ox: -0.21, pf: 0.82, oy: 0.19 }),
  ukuran: () => ({ yaw: 0, lean: 0, bend: 0, hf: 0.44, ty: 0.5, ox: 0, ly: -0.19, dims: 1, pf: 0.72 }),
  pesan: () => ({ yaw: 14, bend: -0.12, hf: 0.66, ox: 0.2 })
};
const TATA = { hero: ['atas', 'muat'], belakang: ['kanan', 'geser'], film: ['kiri', 'garis'], lentur: ['atas', 'kata'], tebal: ['kiri', 'garis'], warna: ['kanan', 'garis'], ukuran: ['atas', 'garis'], pesan: ['kiri', 'garis'] };
const KEYS = Object.keys(BASE);

const root = document.documentElement;
const canvas = document.getElementById('stage');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  root.classList.add('no-webgl', 'is-ready');
}
if (!renderer) root.classList.remove('alur'); // tanpa 3D tidak ada gulir yang memunculkan teks alur uji

const VIS = [
  PHOTO.z * BOX_MAX.x / (1 - PHOTO.x), // dinding kanan
  PHOTO.z * -BOX_MIN.x / PHOTO.x, // dinding kiri (jendela)
  PHOTO.w * -BOX_MIN.y / PHOTO.y, // lantai
  PHOTO.w * BOX_MAX.y / (1 - PHOTO.y) // plafon
].map((d) => (d * 1.05 + 0.15).toFixed(3));
const ROOM_GLSL = /* glsl */ `
uniform sampler2D uRoom; uniform vec3 uBoxMin; uniform vec3 uBoxMax; uniform vec4 uPhoto;
const vec4 VIS = vec4(${VIS.join(', ')});
float pingpong(float x, float L) { float m = mod(x, 2.0 * L); return L - abs(m - L); }
vec2 roomUv(vec3 P, vec3 R) {
  vec3 inv = 1.0 / (abs(R) + 0.00001) * sign(R + 0.0000001);
  vec3 t3 = (mix(uBoxMin, uBoxMax, step(0.0, R)) - P) * inv;
  float t = max(min(t3.x, min(t3.y, t3.z)), 0.0);
  vec3 h = P + R * t;
  float back = -uBoxMin.z - 0.1;
  if (t3.x <= t3.y && t3.x <= t3.z) {
    float dv = R.x > 0.0 ? VIS.x : VIS.y;
    float d = -h.z;
    if (d < dv) h.z = -(dv + pingpong(dv - d, back - dv));
  } else if (t3.y <= t3.z) {
    float dv = R.y > 0.0 ? VIS.w : VIS.z;
    float d = -h.z;
    if (R.y > 0.0) {
      if (d < dv) d = dv + pingpong(dv - d, back - dv);
      float xm = uPhoto.x * d / uPhoto.z * 0.96;
      float xp = (1.0 - uPhoto.x) * d / uPhoto.z * 0.96;
      h.x = clamp(h.x, -xm, xp);
    } else {
      bool near = d < dv;
      if (near) d = dv + mod(d - dv, 2.2);
      if ((near || d < 11.0) && abs(h.x) > 1.8) h.x = -1.8 + mod(h.x + 1.8, 3.6);
      else {
        float xm = uPhoto.x * d / uPhoto.z * 0.96;
        float xp = (1.0 - uPhoto.x) * d / uPhoto.z * 0.96;
        float span = xm + xp;
        if (h.x > xp) h.x = xp - mod(h.x - xp, span);
        else if (h.x < -xm) h.x = -xm + mod(-xm - h.x, span);
      }
    }
    h.z = -d;
  } else if (R.z > 0.0) {
    float s = h.x - uBoxMin.x;
    h = vec3(uBoxMax.x - 0.01, h.y, -(VIS.x + pingpong(s, back - VIS.x)));
  }
  vec2 uv = uPhoto.xy + uPhoto.zw * h.xy / max(-h.z, 0.25);
  return clamp(uv, 0.002, 0.998);
}
vec3 roomColor(vec3 P, vec3 R, float soft) {
  vec2 uv = roomUv(P, R);
  vec2 gx = dFdx(uv) * soft; vec2 gy = dFdy(uv) * soft;
  gx *= min(1.0, 0.004 * soft / (length(gx) + 0.000001));
  gy *= min(1.0, 0.004 * soft / (length(gy) + 0.000001));
  return textureGrad(uRoom, uv, gx, gy).rgb;
}
`;
const AMBIENT = 'vec3(0.36, 0.33, 0.31)'; // rata-rata cahaya ruangan, untuk sisi belakang dan tepi lembar

function build() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 60);
  const room = { value: null };
  const latar = () => {
    scene.background = new THREE.Color(getComputedStyle(root).getPropertyValue('--panggung').trim() || '#030303');
  };
  latar();
  document.addEventListener('tema', latar);

  const sheet = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, 1, 72, 96, 1),
    new THREE.ShaderMaterial({
      uniforms: {
        uRoom: room, uBoxMin: { value: BOX_MIN }, uBoxMax: { value: BOX_MAX }, uPhoto: { value: PHOTO }, uEye: { value: new THREE.Vector3() },
        uBend: { value: 0 }, uTwist: { value: 0 }, uThick: { value: 0.001 },
        uTint: { value: new THREE.Color(...TONES[0].tint) }, uIri: { value: 0 }, uFilm: { value: 1 },
        uWave: { value: 0.003 }, uSoft: { value: 8 }, uMirror: { value: 0 }, uFloor: { value: FLOOR }, uUji: { value: UJI ? 1 : 0 }
      },
      vertexShader: /* glsl */ `
        const float W = ${W.toFixed(3)}; const float H = ${H.toFixed(3)};
        uniform float uBend; uniform float uTwist; uniform float uThick; uniform float uMirror; uniform float uFloor;
        varying vec3 vWorld; varying vec3 vNrm; varying vec2 vSUv; varying float vFace; varying float vDepth; varying float vLift;
        void main() {
          vec3 p = position;
          vFace = normal.z;
          vDepth = p.z + 0.5;
          vSUv = vec2(p.x / W + 0.5, p.y / H + 0.5);
          float a = p.x * uBend;
          vec3 c = vec3(p.x, 0.0, 0.0); vec3 nf = vec3(0.0, 0.0, 1.0); vec3 tg = vec3(1.0, 0.0, 0.0);
          if (abs(uBend) > 0.0001) {
            c = vec3(sin(a) / uBend, 0.0, (1.0 - cos(a)) / uBend);
            nf = vec3(-sin(a), 0.0, cos(a));
            tg = vec3(cos(a), 0.0, sin(a));
          }
          vec3 q = c + nf * (p.z * uThick);
          q.y = p.y + H * 0.5;
          vec3 n = nf * normal.z + tg * normal.x + vec3(0.0, normal.y, 0.0);
          float tw = uTwist * (p.y / H);
          float ct = cos(tw); float st = sin(tw);
          q = vec3(ct * q.x + st * q.z, q.y, -st * q.x + ct * q.z);
          n = vec3(ct * n.x + st * n.z, n.y, -st * n.x + ct * n.z);
          vec4 w = modelMatrix * vec4(q, 1.0);
          vWorld = w.xyz;
          vNrm = normalize(mat3(modelMatrix) * n);
          vLift = w.y - uFloor;
          if (uMirror > 0.5) w.y = 2.0 * uFloor - w.y; // bayangan di lantai mengilap
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        const float W = ${W.toFixed(3)}; const float H = ${H.toFixed(3)};
        varying vec3 vWorld; varying vec3 vNrm; varying vec2 vSUv; varying float vFace; varying float vDepth; varying float vLift;
        uniform float uMirror; uniform float uUji;
        uniform vec3 uTint; uniform float uFilm; uniform float uWave; uniform float uSoft; uniform vec3 uEye;
        ${ROOM_GLSL}
        void main() {
          vec3 N = normalize(vNrm);
          vec3 V = normalize(vWorld - uEye); // mata pantulan, lihat WIDE
          vec3 amb = ${AMBIENT} * (0.75 + 0.25 * N.y);
          vec3 grey = vec3(dot(amb, vec3(0.3333))); // sisi belakang abu-abu netral
          vec3 col;
          if (vFace > 0.5) {
            vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
            vec3 B = cross(N, T);
            float wx = sin(vSUv.y * 9.0 + 1.3 * sin(vSUv.x * 4.0));
            float wy = sin(vSUv.x * 7.0 + vSUv.y * 3.0);
            vec3 Nw = normalize(N + (T * wx + B * wy) * uWave);
            vec3 R = reflect(V, Nw);
            vec3 env = roomColor(vWorld, R, uSoft);
            float facing = max(dot(-V, N), 0.0);
            float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
            col = mix(env * uTint, env, fresnel * 0.5);
            float border = min(min(vSUv.x, 1.0 - vSUv.x) * W, min(vSUv.y, 1.0 - vSUv.y) * H);
            col += smoothstep(0.004, 0.0, border) * 0.12;
            if (uUji > 0.5) {
              col = pow(col / 0.62, vec3(2.1)) * 0.8;
              float pos = 0.3 + N.x * 1.6 + 0.1 * (vSUv.y - 0.5);
              float d = abs(vSUv.x - pos);
              float strip = smoothstep(0.075, 0.02, d);
              col += vec3(0.9, 0.92, 0.95) * strip * strip * 0.26;
              col += smoothstep(0.0035, 0.0, border) * 0.8;
            }
            if (uFilm < 0.999) {
              float s = ((1.0 - vSUv.x) * W + (1.0 - vSUv.y) * H) / (W + H);
              float e = s - uFilm * 1.08 + 0.04;
              float moving = step(0.001, uFilm);
              vec3 film = roomColor(vWorld, R, 46.0) * 0.5 + vec3(0.6, 0.64, 0.69) * 0.4;
              film = mix(film, vec3(0.93, 0.95, 0.98), smoothstep(0.045, 0.0, e) * 0.8 * moving);
              float shade = 1.0 - 0.45 * smoothstep(-0.05, 0.0, e) * moving;
              float fw = fwidth(e) + 0.0005;
              col = mix(col * shade, film, smoothstep(-fw, fw, e));
            }
          } else if (vFace < -0.5) {
            col = vec3(0.3, 0.3, 0.31) * (0.3 + 0.95 * mix(amb, grey, 0.85)) * (0.9 + 0.2 * vSUv.y);
            if (uUji > 0.5) {
              vec2 q = vec2((vSUv.x - 0.5 - N.x * 0.55) * 0.9, (1.04 - vSUv.y) * 1.25);
              float jatuh = exp(-dot(q, q) * 1.9);
              float tepi = min(min(vSUv.x, 1.0 - vSUv.x) * W, min(vSUv.y, 1.0 - vSUv.y) * H);
              col = vec3(0.3, 0.3, 0.31) * (0.05 + 1.15 * jatuh) + smoothstep(0.0035, 0.0, tepi) * 0.42;
            }
          } else {
            vec3 clear = vec3(0.8, 0.88, 0.86) * (0.3 + 1.0 * amb) + roomColor(vWorld, reflect(V, N), 10.0) * 0.24;
            vec3 paint = vec3(0.3, 0.3, 0.31) * (0.3 + 0.95 * amb);
            col = mix(clear, paint, smoothstep(0.17, 0.11, vDepth)) * (0.8 + 0.2 * vDepth);
          }
          if (uMirror > 0.5) col *= 0.3 * exp(-vLift * 1.5); // pantulan di lantai memudar menjauhi kaki lembar
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`
    })
  );
  sheet.frustumCulled = false;
  sheet.renderOrder = 2;
  scene.add(sheet);

  const mirrorMat = sheet.material.clone();
  Object.keys(sheet.material.uniforms).forEach((key) => { if (key !== 'uMirror' && key !== 'uEye') mirrorMat.uniforms[key] = sheet.material.uniforms[key]; });
  mirrorMat.uniforms.uMirror.value = 1;
  mirrorMat.side = THREE.DoubleSide;
  const mirror = new THREE.Mesh(sheet.geometry, mirrorMat);
  mirror.frustumCulled = false;
  mirror.renderOrder = 0;
  sheet.add(mirror);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uBase: { value: new THREE.Color() }, uFoot: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `
        uniform vec3 uBase; uniform vec3 uFoot; varying vec3 vW;
        void main() {
          float r = length(vW.xz - uFoot.xz);
          float lum = dot(uBase, vec3(0.2126, 0.7152, 0.0722));
          vec3 pool = mix(vec3(0.0052, 0.005, 0.0047), uBase * 0.06, step(0.2, lum)); // lantai gelap disinari dari atas
          vec3 c = uBase + pool * exp(-r * r / 2.4);
          float a = 0.72 * (1.0 - smoothstep(1.5, 6.5, r)); // jauh: tembus ke latar, jadi tidak ada garis cakrawala
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`
    })
  );
  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { uBase: floor.material.uniforms.uBase, uTop: { value: new THREE.Vector2(0.7, 0.9) }, uAspect: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uBase; uniform vec2 uTop; uniform float uAspect; varying vec2 vUv;
        void main() {
          float below = uTop.y + 0.12 - vUv.y;
          float x = (vUv.x - uTop.x) * uAspect;
          float width = 0.16 + 0.32 * max(below, 0.0);
          float beam = exp(-x * x / (width * width)) * smoothstep(-0.25, 0.35, below) * exp(-max(below - 0.5, 0.0) * 2.2);
          float lum = dot(uBase, vec3(0.2126, 0.7152, 0.0722));
          vec3 light = mix(vec3(0.0042, 0.0039, 0.0035), uBase * 0.05, step(0.2, lum));
          gl_FragColor = vec4(uBase + light * beam, 1.0);
          #include <colorspace_fragment>
        }`
    })
  );
  beam.frustumCulled = false;
  beam.visible = !UJI; // versi uji: hitam pekat seperti Apple, cahaya hanya dari produk
  beam.renderOrder = -1;
  scene.add(beam);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.renderOrder = 1;
  scene.add(floor);

  return { scene, camera, sheet, mirror, floor, beam, room };
}

const sections = [...document.querySelectorAll('[data-scene]')];
const dimsBox = document.querySelector('[data-dims]');
const dimW = document.querySelector('[data-dim-w]');
const dimH = document.querySelector('[data-dim-h]');
const dimWLabel = document.querySelector('[data-dim-w-label]');
const dimHLabel = document.querySelector('[data-dim-h-label]');

const view = { w: 1, h: 1, portrait: false };
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
const drag = { active: false, lastX: 0, yaw: 0, vel: 0 };
const state = { ...BASE, fovMix: 0 };
const tone = { index: 0, tint: new THREE.Color(...TONES[0].tint), goal: new THREE.Color(...TONES[0].tint) };
let thick = 0.001;
let thickGoal = 0.001;
let soft = 8;
let softGoal = 8;
let readyAt = 0; // waktu foto ruang selesai dimuat: awal gerak pembuka alur uji

const sceneState = (index, p) => ({ ...BASE, ...(ALUR ? SCENES_ALUR : SCENES)[sections[index].dataset.scene](p) });

if (ALUR) {
  sections.forEach((section) => { [section.dataset.tata, section.dataset.masuk] = TATA[section.dataset.scene]; });
  document.querySelectorAll('.copy .hero-judul').forEach((el) => {
    const lines = el.innerHTML.split(/<br\s*\/?>/i).map((line, i) => `<span class="baris" style="--i:${i}"><span>${line.trim()}</span></span>`);
    el.innerHTML = lines.join(el.tagName === 'H1' ? ' ' : '');
  });
  document.querySelectorAll('.copy .kicker').forEach((el) => {
    let n = 0;
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 1) { wrap(child); return; }
        if (child.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const word = document.createElement('span');
          word.className = 'kata';
          word.style.setProperty('--i', n++);
          word.textContent = part;
          frag.append(word);
        });
        child.replaceWith(frag);
      });
    };
    wrap(el);
    el.style.setProperty('--n', n);
  });
}

const lastVars = new Map();
let autoTone = -1;
let warnaRuang = 0; // warna yang dipilih di demo ruangan; dipakai lembar di bagian sesudah pilihan warna
document.addEventListener('warna-ruang', (event) => { warnaRuang = event.detail; });
function alurVars(rects, vh) {
  let tata = 'kiri';
  rects.forEach((rect, i) => {
    const section = sections[i];
    const t = i === 0 ? 1 : clamp(1 - rect.top / vh);
    const p = rect.height - vh < 2 ? t : clamp(-rect.top / (rect.height - vh));
    const o = i + 1 < rects.length ? clamp(1 - rects[i + 1].top / vh) : 0;
    const key = `${t.toFixed(3)}|${p.toFixed(3)}|${o.toFixed(3)}`;
    if (lastVars.get(section) !== key) {
      lastVars.set(section, key);
      section.style.setProperty('--t', t.toFixed(3));
      section.style.setProperty('--p', p.toFixed(3));
      section.style.setProperty('--o', o.toFixed(3));
    }
    if (rect.top < vh * 0.5) tata = section.dataset.tata;
    if (section.dataset.scene === 'warna') {
      if (t >= 1 && o <= 0) {
        const idx = Math.min(8, Math.floor(p * 9.5));
        if (idx !== autoTone) {
          autoTone = idx;
          document.querySelectorAll('[data-swatches] .swatch')[idx]?.click();
        }
      } else {
        autoTone = -1;
        if (o > 0 && tone.index !== warnaRuang) document.querySelectorAll('[data-swatches] .swatch')[warnaRuang]?.click();
      }
    }
  });
  if (document.documentElement.dataset.tata !== tata) document.documentElement.dataset.tata = tata;
}

function targetState() {
  const vh = window.innerHeight;
  let index = 0;
  const rects = sections.map((section, i) => {
    const rect = section.getBoundingClientRect();
    if (rect.top < vh) index = i;
    return rect;
  });
  rects.forEach((rect, i) => {
    sections[i].classList.toggle('is-in', rect.top < vh * 0.55 && rect.bottom > vh * 0.8);
  });
  if (ALUR) alurVars(rects, vh);
  const rect = rects[index];
  const hold = clamp(-rect.top / Math.max(rect.height - vh, 1));
  const now = sceneState(index, hold);
  const handOff = index === 0 ? 1 : clamp(1 - rect.top / vh);
  if (handOff >= 1) return { ...now, fovMix: now.fov ? 1 : 0, fov: now.fov || 20 };
  const before = sceneState(index - 1, 1);
  const t = smooth(handOff);
  const out = {};
  KEYS.forEach((key) => { out[key] = lerp(before[key], now[key], t); });
  out.fovMix = (before.fov ? 1 - t : 0) + (now.fov ? t : 0);
  out.fov = before.fov || now.fov || 20;
  return out;
}

if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const { scene, camera, sheet, mirror, floor, beam, room } = build();
  new THREE.TextureLoader().load('./assets/ruang.jpg', (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    room.value = texture;
    softGoal = 1; // fokus ditarik: pantulan dari buram ke tajam
    readyAt = performance.now();
    root.classList.add('is-ready', 'is-sharp');
  });

  const resize = () => {
    view.w = canvas.clientWidth || window.innerWidth;
    view.h = canvas.clientHeight || window.innerHeight;
    view.portrait = view.w <= 820 || view.w / view.h < 0.8;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
  };
  resize();
  window.addEventListener('resize', resize);

  let lenis = null;
  if (finePointer && !reduceMotion && !query.has('nolenis')) lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.4 });
      else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  window.addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    if (drag.active) {
      const step = (event.clientX - drag.lastX) * 0.3;
      drag.lastX = event.clientX;
      drag.yaw += step;
      drag.vel = step * 60;
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (event) => {
    if (event.target.closest('a, button')) return;
    drag.active = true;
    drag.lastX = event.clientX;
  });
  const endDrag = () => { drag.active = false; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  const spot = SPOT;
  const faceYaw = Math.PI;
  const anchor = new THREE.Vector3(spot.x, 0, spot.z); // mata pantulan ditarik ke titik ini
  const axisN = new THREE.Vector3();
  const axisR = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const corner = new THREE.Vector3();
  sheet.position.copy(spot);

  const project = (x, y) => {
    corner.set(x, y, 0).applyMatrix4(sheet.matrixWorld).project(camera);
    return [(corner.x * 0.5 + 0.5) * view.w, (-corner.y * 0.5 + 0.5) * view.h];
  };
  const placeLine = (line, label, a, b, offset) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = Math.hypot(dx, dy) || 1;
    const nx = (-dy / length) * offset;
    const ny = (dx / length) * offset;
    line.style.width = `${length.toFixed(1)}px`;
    line.style.transform = `translate(${(a[0] + nx).toFixed(1)}px, ${(a[1] + ny).toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`;
    label.style.transform = `translate(${((a[0] + b[0]) / 2 + nx * 2.2).toFixed(1)}px, ${((a[1] + b[1]) / 2 + ny * 2.2).toFixed(1)}px) translate(-50%, -50%)`;
  };

  let last = performance.now();
  let first = true;
  const frame = (time) => {
    requestAnimationFrame(frame);
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (lenis) lenis.raf(time);
    if (document.hidden || !room.value || root.classList.contains('demo-penuh')) return; // demo ruangan menutup seluruh layar

    const target = targetState();
    const follow = reduceMotion || first || query.has('snap') ? 1 : 1 - Math.exp(-dt / 0.16);
    first = false;
    KEYS.forEach((key) => { if (key !== 'fov') state[key] += (target[key] - state[key]) * follow; });
    state.fovMix += (target.fovMix - state.fovMix) * follow;
    state.fov = target.fov;

    const ease = reduceMotion ? 1 : 1 - Math.exp(-dt / 0.22);
    pointer.sx += (pointer.x - pointer.sx) * ease;
    pointer.sy += (pointer.y - pointer.sy) * ease;
    if (!drag.active) { // pegas teredam kritis menarik putaran seretan kembali ke nol
      const stiffness = 34;
      drag.vel += (-stiffness * drag.yaw - 2 * Math.sqrt(stiffness) * drag.vel) * dt;
      drag.yaw += drag.vel * dt;
    }
    thick += (thickGoal - thick) * (1 - Math.exp(-dt / 0.12));
    soft += (softGoal - soft) * (1 - Math.exp(-dt / 0.45));
    tone.tint.lerp(tone.goal, 1 - Math.exp(-dt / 0.2));

    const seconds = time / 1000;
    const intro = ALUR && !reduceMotion ? 1 - Math.pow(1 - clamp((time - readyAt) / 2600), 3) : 1;
    const wide = 1 - state.fovMix; // 1 = tampak utuh, 0 = tampak dekat tepi
    const alive = reduceMotion ? 0 : wide;
    const rigYaw = faceYaw + THREE.MathUtils.degToRad(state.rig); // memutar lembar dan kamera bersama-sama
    axisN.set(Math.sin(rigYaw), 0, Math.cos(rigYaw));
    axisR.set(Math.cos(rigYaw), 0, -Math.sin(rigYaw));
    const yaw = rigYaw + THREE.MathUtils.degToRad(state.yaw + drag.yaw * wide + alive * pointer.sx * 4 + PUTAR + lerp(-24, 0, intro));
    sheet.rotation.set(THREE.MathUtils.degToRad(-state.lean), yaw, 0, 'YXZ');
    sheet.updateMatrixWorld();

    const uniforms = sheet.material.uniforms;
    uniforms.uBend.value = state.bend + alive * (Math.sin(seconds * 0.7) * 0.012 - pointer.sx * 0.03);
    uniforms.uTwist.value = state.twist;
    uniforms.uFilm.value = state.film;
    uniforms.uThick.value = thick;
    uniforms.uTint.value.copy(tone.tint);
    uniforms.uSoft.value = soft;

    const drift = alive * (pointer.sx * 0.3 + Math.sin(seconds * 0.4) * 0.04);
    eye.copy(spot)
      .addScaledVector(axisR, state.cr + drift)
      .addScaledVector(axisN, state.cn);
    eye.y = FLOOR + state.ch - alive * pointer.sy * 0.12;
    lookAt.copy(spot).addScaledVector(axisR, state.tx * W);
    lookAt.y = FLOOR + state.ty * H;
    camera.position.copy(eye);
    camera.lookAt(lookAt);
    const fit = state.hf * (view.portrait ? state.pf * clamp(view.h / 812, 0.74, 1) : 1) * lerp(3.4, 1, intro); // layar pendek: lembar dikecilkan agar teks muat
    const fitFov = THREE.MathUtils.radToDeg(2 * Math.atan((H / 2 / eye.distanceTo(lookAt)) / fit));
    camera.fov = clamp(lerp(state.fov, fitFov, wide), 5, 100);
    const ox = view.portrait ? 0 : state.ox;
    const oy = view.portrait ? state.oy : state.ly;
    camera.setViewOffset(view.w, view.h, -ox * view.w, oy * view.h, view.w, view.h);
    camera.updateMatrixWorld();
    uniforms.uEye.value.copy(eye).sub(anchor).multiplyScalar(lerp(1, WIDE, wide)).add(anchor);
    mirror.material.uniforms.uEye.value.copy(uniforms.uEye.value).setY(2 * FLOOR - uniforms.uEye.value.y);
    floor.material.uniforms.uBase.value.copy(scene.background);
    floor.material.uniforms.uFoot.value.copy(spot);
    const top = project(0, H);
    beam.material.uniforms.uTop.value.set(top[0] / view.w, 1 - top[1] / view.h);
    beam.material.uniforms.uAspect.value = view.w / view.h;

    dimsBox.classList.toggle('is-on', state.dims > 0.6);
    if (state.dims > 0.2) {
      const bl = project(-W / 2, 0);
      const br = project(W / 2, 0);
      const tr = project(W / 2, H);
      placeLine(dimW, dimWLabel, bl, br, 20);
      placeLine(dimH, dimHLabel, tr, br, -20);
      window.xhLembar = [bl[0], tr[1], br[0], br[1]]; // letak lembar di layar: demo ruangan membuka dari bentuk ini
    }

    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
  if (query.has('debug')) window.__lembar = { state, camera, sheet, spot, eye, lookAt };
}

const segmented = document.querySelector('.segmented');
const setThick = (value) => {
  segmented.dataset.thickValue = String(value);
  segmented.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', button.dataset.thick === String(value) ? 'true' : 'false'));
  thickGoal = value / 1000;
};
segmented.querySelectorAll('button').forEach((button) => {
  button.addEventListener('click', () => setThick(Number(button.dataset.thick)));
});

const swatchBox = document.querySelector('[data-swatches]');
const toneBox = document.querySelector('.tone');
const toneName = document.querySelector('[data-tone-name]');
const toneText = document.querySelector('[data-tone-text]');
const toneMeta = document.querySelector('[data-tone-meta]');
let swapTimer = 0;
TONES.forEach((item, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.style.setProperty('--chip', item.chip);
  button.setAttribute('aria-label', item.name);
  button.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');
  button.addEventListener('click', () => {
    if (tone.index === index) return;
    tone.index = index;
    tone.goal.setRGB(...item.tint);
    if (!item.two) setThick(1); // warna ini hanya ada 1 mm
    if (!reduceMotion) drag.vel += 46; // lembar berayun sedikit saat warna diganti
    swatchBox.querySelectorAll('.swatch').forEach((other, i) => other.setAttribute('aria-pressed', i === index ? 'true' : 'false'));
    toneBox.classList.add('is-swapping');
    window.clearTimeout(swapTimer);
    swapTimer = window.setTimeout(() => {
      toneName.textContent = item.name;
      toneText.textContent = item.text;
      toneMeta.textContent = item.two ? '1 mm dan 2 mm' : '1 mm';
      toneBox.classList.remove('is-swapping');
    }, reduceMotion ? 0 : 240);
  });
  swatchBox.append(button);
});

const orderButton = document.querySelector('[data-order]');
orderButton?.addEventListener('click', () => {
  orderButton.textContent = 'Tautan pesan menyusul';
  orderButton.disabled = true;
});
