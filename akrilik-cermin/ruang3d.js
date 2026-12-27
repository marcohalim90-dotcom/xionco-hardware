import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LT = 1024; // lebar tekstur titik
const UJI = 16; // titik uji cahaya per sisi, per bidang ruang (untuk pantulan antar dinding)
const HANGAT = new THREE.Color(1, 0.8, 0.58); // 3000 K setelah mata menyesuaikan
const LEMBAR = [1.22, 2.44];
const M = '../aset/model/', A = './assets/ruang/';
const jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const halus = (t) => { t = jepit(t); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const pemuat = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/'));
const simpananModel = new Map();
const ulangi = (f, n = 3) => f().catch((e) => { if (n <= 0) throw e; return new Promise((r) => setTimeout(r, 350)).then(() => ulangi(f, n - 1)); });
function muat(jalur, { rapat = 0.14 } = {}) {
  if (!simpananModel.has(jalur)) {
    simpananModel.set(jalur, ulangi(() => pemuat.loadAsync(jalur)).then((g) => {
      g.scene.updateMatrixWorld(true);
      const kotak = new THREE.Box3().setFromObject(g.scene), c = kotak.getCenter(V3());
      const pusat = new THREE.Matrix4().makeTranslation(-c.x, -kotak.min.y, -c.z);
      const kel = new Map();
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m4 = pusat.clone().multiply(o.matrixWorld);
        const geo = rapikan(o.geometry, m4, rapat);
        if (!geo) return;
        const b = o.material; if (!kel.has(b)) kel.set(b, []); kel.get(b).push(geo);
      });
      const bagian = [...kel].map(([bahan, geos]) => ({ bahan, geo: geos.length > 1 ? mergeGeometries(geos) : geos[0] }));
      return { bagian, ukuran: kotak.getSize(V3()) };
    }).catch((e) => { console.warn('Model gagal dimuat', jalur, e?.message || e); return { bagian: [], ukuran: V3(1, 1, 1) }; }));
  }
  return simpananModel.get(jalur);
}
function rapikan(asal, m4, rapat) {
  let g = new THREE.BufferGeometry();
  const ambil = (n) => { const a = asal.attributes[n]; if (!a) return null; const out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k); return new THREE.BufferAttribute(out, a.itemSize); };
  const p = ambil('position'); if (!p || !p.count) return null;
  g.setAttribute('position', p);
  g.setAttribute('uv', ambil('uv') || new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  if (asal.index) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(asal.index.array), 1));
  const n = ambil('normal'); if (n) g.setAttribute('normal', n); else g.computeVertexNormals();
  g.applyMatrix4(m4);
  if (m4.determinant() < 0) { if (!g.index) g.setIndex([...Array(p.count).keys()]); const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; }
  const q = g.attributes.position, ix = g.index?.array, a = V3(), b = V3();
  let maks = 0; const nt = (ix ? ix.length : q.count);
  for (let i = 0; i < nt; i += 3) for (let k = 0; k < 3; k++) { a.fromBufferAttribute(q, ix ? ix[i + k] : i + k); b.fromBufferAttribute(q, ix ? ix[i + (k + 1) % 3] : i + (k + 1) % 3); maks = Math.max(maks, a.distanceToSquared(b)); }
  if (maks > rapat * rapat) g = new TessellateModifier(rapat, 7).modify(g);
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  return g;
}

const BAKAR_FRAG = /* glsl */ `
precision highp float; precision highp sampler2D;
uniform sampler2D tPos, tNor, tDalam, tUji;
uniform mat4 uVP; uniform vec3 uArah, uLampu, uWarna, uRuang; uniform vec3 uAlb[6]; uniform vec4 uJend;
uniform int uMode; uniform float uBobot, uTepi, uPangkat, uSiang;
varying vec2 vUv;
float bayang(vec3 p) {
  vec4 q = uVP * vec4(p, 1.0); vec3 s = q.xyz / q.w * 0.5 + 0.5;
  if (q.w <= 0.0 || s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  vec2 e = 0.75 / vec2(textureSize(tDalam, 0)); float v = 0.0;
  v += step(s.z, texture2D(tDalam, s.xy + e * vec2(-1.0, -1.0)).r); v += step(s.z, texture2D(tDalam, s.xy + e * vec2(1.0, -1.0)).r);
  v += step(s.z, texture2D(tDalam, s.xy + e * vec2(-1.0, 1.0)).r); v += step(s.z, texture2D(tDalam, s.xy + e).r);
  return v * 0.25;
}
int tabrak(vec3 p, vec3 d, out vec3 h) {
  vec3 lo = vec3(-uRuang.x * 0.5, 0.0, -uRuang.z * 0.5), hi = vec3(uRuang.x * 0.5, uRuang.y, uRuang.z * 0.5);
  p = clamp(p, lo + 0.012, hi - 0.012);
  vec3 dd = d + vec3(1e-5); vec3 t = (mix(lo, hi, step(0.0, dd)) - p) / dd;
  float m = min(t.x, min(t.y, t.z)); h = p + dd * m;
  if (m == t.x) return dd.x < 0.0 ? 4 : 5;
  if (m == t.y) return dd.y < 0.0 ? 0 : 1;
  return dd.z < 0.0 ? 2 : 3;
}
float jendela(vec3 h, float e) {
  return smoothstep(-e, e, uJend.y - abs(h.z - uJend.x)) * smoothstep(-e, e, h.y - uJend.z) * smoothstep(-e, e, uJend.w - h.y);
}
vec3 uji(int b, vec3 h) {
  vec2 u = b < 2 ? vec2(h.x / uRuang.x + 0.5, h.z / uRuang.z + 0.5) : b < 4 ? vec2(h.x / uRuang.x + 0.5, h.y / uRuang.y) : vec2(h.z / uRuang.z + 0.5, h.y / uRuang.y);
  vec2 g = clamp(u, 0.0, 1.0) * ${UJI}.0 - 0.5; vec2 f0 = floor(g), f = g - f0; vec3 c = vec3(0.0);
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); ivec2 t = clamp(ivec2(f0) + o, ivec2(0), ivec2(${UJI - 1}));
    int i = b * ${UJI * UJI} + t.y * ${UJI} + t.x; float w = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y);
    c += texelFetch(tUji, ivec2(i % ${LT}, i / ${LT}), 0).rgb * w; }
  return c;
}
void main() {
  vec4 P = texture2D(tPos, vUv); if (P.w < 0.5) { gl_FragColor = vec4(0.0); return; }
  vec3 N = texture2D(tNor, vUv).xyz, p = P.xyz, h; vec3 e = vec3(0.0);
  if (uMode == 2) {
    vec3 d = uLampu - p; float r2 = max(dot(d, d), 0.02); vec3 l = d / sqrt(r2);
    float c = dot(N, l), g = max(dot(-l, uArah), 0.0);
    if (c > 0.0) e = uWarna * c * (uPangkat > 0.0 ? pow(g, uPangkat) : 1.0) / r2 * bayang(p + N * 0.014 + l * 0.014);
  } else {
    float c = dot(N, uArah);
    if (c > 0.0) {
      int b = tabrak(p, uArah, h); float j = b == 4 ? jendela(h, uTepi) : 0.0;
      if (uMode < 2) { if (j > 0.0) e = uWarna * c * j * bayang(p + N * 0.012 + uArah * 0.01); }
      else {
        vec3 L = uji(b, h) * uAlb[b] / 3.14159;
        if (b == 4) L = mix(L, vec3(0.01, 0.012, 0.018), jendela(h, 0.06));
        e = L * c * mix(0.26, 1.0, bayang(p + N * 0.014 + uArah * 0.014));
      }
    }
  }
  gl_FragColor = vec4(e * uBobot, 1.0);
}`;

export function buatRuangan(kanvas, { ringan = false, saatUbah = () => {}, saatPutus = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.AgXToneMapping; renderer.autoClear = false;
  const gl = renderer.getContext(); const bulat32 = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('EXT_float_blend');
  const TIPE = bulat32 ? THREE.FloatType : THREE.HalfFloatType;
  const adegan = new THREE.Scene(); adegan.background = new THREE.Color(0x000000);
  const isi = new THREE.Group(); adegan.add(isi);
  const kamera = new THREE.PerspectiveCamera(48, 1, 0.06, 60);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const S = {
    uC0: { value: null }, uC1: { value: null }, uCampur: { value: 1 }, uRata: { value: 1 }, uDasar: { value: 0 },
    uBmin: { value: V3(-1, 0, -1) }, uBmaks: { value: V3(1, 1, 1) }, uPusat: { value: V3(0, 1.3, 0) }, uNyala: { value: 0 }, uSiang: { value: 1 },
  };
  const titikVert = `
    ivec2 iTitik = ivec2(int(titik) % ${LT}, int(titik) / ${LT});
    vCahaya = mix(texelFetch(uC0, iTitik, 0).rgb, texelFetch(uC1, iTitik, 0).rgb, uCampur);
    vDunia = (modelMatrix * vec4(position, 1.0)).xyz;`;
  function pasang(m) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, S);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float titik; uniform highp sampler2D uC0, uC1; uniform float uCampur; varying vec3 vCahaya, vDunia;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + titikVert);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBmin, uBmaks, uPusat; uniform float uRata, uDasar; varying vec3 vCahaya, vDunia;')
        .replace('#include <lights_fragment_maps>', `
          irradiance = max(vCahaya, vec3(uDasar)); // celah sempit tidak pernah hitam pekat
          #ifdef ENVMAP_TYPE_CUBE_UV
          { // pantulan ruang di permukaan mengilap, digeser sesuai letak titiknya di dalam kotak ruang
            vec3 r = reflect(-geometryViewDir, geometryNormal); r = normalize(mix(r, geometryNormal, material.roughness * material.roughness));
            r = inverseTransformDirection(r, viewMatrix) + vec3(1e-5); vec3 q = clamp(vDunia, uBmin + 0.02, uBmaks - 0.02);
            vec3 t = (mix(uBmin, uBmaks, step(0.0, r)) - q) / r; vec3 d = q + r * min(t.x, min(t.y, t.z)) - uPusat;
            float terang = clamp(dot(vCahaya, vec3(0.33)) / uRata, 0.1, 1.0);
            radiance += textureCubeUV(envMap, normalize(d), material.roughness).rgb * terang;
          }
          #endif`);
    };
    m.customProgramCacheKey = () => 'xh-ruang';
    return m;
  }
  const bahan = (p) => pasang(new THREE.MeshStandardMaterial({ envMapIntensity: 1, ...p }));

  const pemuatT = new THREE.TextureLoader();
  const tungguTekstur = [];
  const tekstur = (f, warna, ux, uy) => { const t = new THREE.Texture(); tungguTekstur.push(ulangi(() => pemuatT.loadAsync(A + f)).then((x) => { t.image = x.image; t.needsUpdate = true; }).catch(() => console.warn('Tekstur gagal dimuat', f))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / ux, 1 / uy); t.anisotropy = aniso; if (warna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const T = {
    lantai: tekstur('lantai.webp', true, 1.6, 3.2), lantaiKasar: tekstur('lantai-kasar.webp', false, 1.6, 3.2), plester: tekstur('plester.webp', true, 2.2, 2.2), karpet: tekstur('karpet.webp', true, 0.62, 0.62), lukisan: tekstur('lukisan.webp', true, 1, 1),
  };
  const B = {
    lantai: bahan({ map: T.lantai, roughnessMap: T.lantaiKasar, roughness: 0.92, color: 0xf2ece4 }),
    dinding: bahan({ map: T.plester, roughness: 0.94, color: 0xe9e4db }), plafon: bahan({ map: T.plester, roughness: 0.96, color: 0xf4f1ec }),
    lis: bahan({ roughness: 0.6, color: 0xeeeae3 }), hitam: bahan({ roughness: 0.42, color: 0x141312, metalness: 0.3 }), karpet: bahan({ map: T.karpet, roughness: 1, color: 0xece4d8 }),
    tirai: bahan({ roughness: 1, color: 0xe6dfd2, side: THREE.DoubleSide }), lemari: bahan({ roughness: 0.5, color: 0x3a2a20 }), kuningan: bahan({ roughness: 0.28, metalness: 1, color: 0xb08a4f }),
    kayu: bahan({ roughness: 0.5, color: 0xa77d54 }), matras: bahan({ roughness: 0.96, color: 0x54605a }), bola: bahan({ roughness: 0.62, color: 0xb9b2a6 }), lukisan: bahan({ map: T.lukisan, roughness: 0.9 }), keramik: bahan({ roughness: 0.38, color: 0xcfc7ba }), tanah: bahan({ roughness: 1, color: 0x2a211a }),
  };
  const nyala = new THREE.ShaderMaterial({ uniforms: { uNyala: S.uNyala, uWarna: { value: HANGAT.clone() } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uNyala; uniform vec3 uWarna; void main(){ gl_FragColor = vec4(mix(vec3(0.42, 0.4, 0.37), uWarna * 17.0, uNyala), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const luar = new THREE.ShaderMaterial({ uniforms: { uSiang: S.uSiang }, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uSiang;
      float a(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(a(i), a(i + vec2(1, 0)), f.x), mix(a(i + vec2(0, 1)), a(i + 1.0), f.x), f.y); }
      void main(){ vec3 d = normalize(vP - cameraPosition); vec2 q = vP.zy + d.zy / max(-d.x, 0.12) * 9.0;
        float pohon = 2.6 + n(vec2(q.x * 0.32, 3.0)) * 3.2 + n(vec2(q.x * 1.3, 7.0)) * 1.0, k = smoothstep(pohon + 0.6, pohon - 0.6, q.y), bawah = smoothstep(-1.2, -3.4, q.y);
        float daun = n(q * 1.3) * 0.6 + n(q * 3.1) * 0.4;
        vec3 siang = mix(vec3(3.5, 3.9, 4.4), vec3(4.6, 4.5, 4.2), smoothstep(9.0, 1.0, q.y)); siang = mix(siang, mix(vec3(0.16, 0.24, 0.11), vec3(0.95, 1.2, 0.55), daun * daun * 1.25), k * 0.92); siang = mix(siang, vec3(0.62, 0.72, 0.36), bawah * 0.8);
        vec3 malam = mix(vec3(0.016, 0.026, 0.055), vec3(0.05, 0.052, 0.07), smoothstep(8.0, 1.0, q.y)); malam = mix(malam, vec3(0.006, 0.009, 0.01) * (0.6 + daun), k);
        gl_FragColor = vec4(mix(malam, siang, uSiang), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });

  let kubus = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const kameraKubus = new THREE.CubeCamera(0.05, 40, kubus);
  const pmrem = new THREE.PMREMGenerator(renderer); let lingkungan = null;
  const CERMIN_VERT = 'attribute vec2 tepi; attribute vec3 lembar; uniform mat4 uProj; varying vec2 vT; varying vec3 vL; varying vec3 vP; varying vec4 vS; void main(){ vT = tepi; vL = lembar; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vS = uProj * w; gl_Position = projectionMatrix * viewMatrix * w; }';
  const CERMIN_FRAG = /* glsl */ `
    uniform sampler2D uPeta; uniform samplerCube uKubus; uniform float uPakai, uSorot; uniform vec3 uRona, uN, uBmin, uBmaks, uPusat, uSx, uSy;
    varying vec2 vT; varying vec3 vL; varying vec3 vP; varying vec4 vS;
    void main() {
      vec2 m = vT; float s = vL.z * 6.283;
      vec2 g = vec2(sin(s * 3.1), cos(s * 5.3)) * 0.0007 + vec2(sin(m.y * 2.3 + s) + 0.5 * sin(m.y * 5.1 + s * 2.0), sin(m.x * 3.4 + s * 1.7) * 0.7) * 0.00042;
      vec3 v = normalize(vP - cameraPosition); float c = max(dot(-v, uN), 0.0); vec3 t;
      if (uPakai > 0.5) t = texture2D(uPeta, vS.xy / vS.w * 0.5 + 0.5 + g).rgb;
      else { vec3 r = reflect(v, normalize(uN + uSx * g.x * 2.0 + uSy * g.y * 2.0)) + vec3(1e-5); vec3 q = clamp(vP, uBmin + 0.01, uBmaks - 0.01); vec3 k = (mix(uBmin, uBmaks, step(0.0, r)) - q) / r; t = textureCube(uKubus, q + r * min(k.x, min(k.y, k.z)) - uPusat).rgb; }
      float f = pow(1.0 - c, 5.0) * 0.55; vec3 w = t * mix(uRona, vec3(1.0), f + 0.012);
      vec2 j2 = min(vT, vL.xy - vT); float j = min(j2.x, j2.y), l = max(fwidth(j), 1e-5);
      float gelap = (1.0 - smoothstep(0.0, l * 1.6, j - 0.0012)) * clamp(0.0024 / l, 0.12, 1.0), terang = (1.0 - smoothstep(0.0, l * 1.6, abs(j - 0.0034) - 0.0011)) * clamp(0.0022 / l, 0.0, 0.8) * smoothstep(0.012, 0.002, l);
      w = mix(w, w * 1.35 + 0.05 * dot(w, vec3(0.33)) + 0.012, terang); w = mix(w, w * 0.16, gelap);
      w += uSorot * vec3(0.05);
      gl_FragColor = vec4(w, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const targetPantul = (s) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const cermin = new Map(); // id bidang -> {jala, n, titik, t1, t2, bahan}
  function cerminUntuk(id) {
    if (!cermin.has(id)) {
      const b = new THREE.ShaderMaterial({ vertexShader: CERMIN_VERT, fragmentShader: CERMIN_FRAG, uniforms: { uPeta: { value: null }, uKubus: { value: kubus.texture }, uPakai: { value: 0 }, uSorot: { value: 0 }, uProj: { value: new THREE.Matrix4() }, uRona: { value: new THREE.Color(1, 1, 1) }, uN: { value: V3(0, 0, 1) }, uSx: { value: V3(1, 0, 0) }, uSy: { value: V3(0, 1, 0) }, uBmin: S.uBmin, uBmaks: S.uBmaks, uPusat: S.uPusat } });
      const jala = new THREE.Mesh(new THREE.BufferGeometry(), b); jala.frustumCulled = false; isi.add(jala);
      cermin.set(id, { id, jala, bahan: b, n: V3(0, 0, 1), titik: V3(), kotak: new THREE.Box3(), t1: targetPantul(ringan ? 2 : 4), t2: null, rona: new THREE.Color(1, 1, 1), ada: false });
    }
    return cermin.get(id);
  }

  let ukuran = { L: 5, W: 4, H: 2.8 }, jenis = 'tamu', benda = [], bidangRuang = {}, jend = null, lampu = [], buangan = [];
  const taruhTitik = []; // {jala, mulai}
  function jala(geo, m, { oklusi = true, pantulSaja = false, tipis = false } = {}) {
    const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) if (geo.attributes[n]) g.setAttribute(n, geo.attributes[n]); g.setIndex(geo.index);
    const o = new THREE.Mesh(g, m); if (pantulSaja) o.layers.set(2); if (oklusi) o.layers.enable(tipis ? 3 : 1); // tipis: tirai dan kusen hanya membayangi matahari dan lampu, cahaya langit tetap rata
    isi.add(o); benda.push(o); return o;
  }
  const buang = (g) => { buangan.push(g); return g; };
  function uvMeter(g) { // uv dalam meter menurut arah hadap, supaya tekstur tidak tertarik
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); if (ay > 0.5) u.setXY(i, p.getX(i), p.getZ(i)); else if (ax > 0.5) u.setXY(i, p.getZ(i), p.getY(i)); else u.setXY(i, p.getX(i), p.getY(i)); }
    return g;
  }
  const kotak = (w, h, d, x, y, z, m, o) => { const r = 0.13; const j = jala(buang(uvMeter(new THREE.BoxGeometry(w, h, d, Math.ceil(w / r), Math.ceil(h / r), Math.ceil(d / r)))), m, o); j.position.set(x, y + h / 2, z); return j; };
  const silinder = (r1, r2, h, x, y, z, m, o) => { const j = jala(buang(new THREE.CylinderGeometry(r1, r2, h, 40, Math.max(1, Math.ceil(h / 0.12)))), m, o); j.position.set(x, y + h / 2, z); return j; };
  function bidang(asal, a, b, m, sel, lubang) { // petak halus; a dan b = dua rusuk (meter)
    const la = a.length(), lb = b.length(), na = Math.min(230, Math.max(2, Math.ceil(la / sel))), nb = Math.min(230, Math.max(2, Math.ceil(lb / sel))), n = a.clone().cross(b).normalize();
    const p = [], nn = [], u = [], ix = [], q = V3();
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { q.copy(asal).addScaledVector(a, i / na).addScaledVector(b, j / nb); p.push(q.x, q.y, q.z); nn.push(n.x, n.y, n.z); u.push(i / na * la, j / nb * lb); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = j * (na + 1) + i; ix.push(k, k + 1, k + na + 2, k, k + na + 2, k + na + 1); }
    const g = buang(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    return jala(g, m, { oklusi: false });
  }
  function tirai(z0, z1, h, x) {
    const n = 90, m = 26, p = [], ix = []; const l = z1 - z0;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = i / n, y = j / m, a = 0.045 * (0.75 + 0.25 * y); p.push(x + Math.sin(t * l * 46 + Math.sin(y * 2 + t * 9) * 0.25) * a, y * h + 0.015, z0 + t * l); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); }
    const g = buang(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const nn = g.attributes.normal; if (nn.getX(5) < 0) { for (let i = 0; i < nn.count * 3; i++) nn.array[i] *= -1; for (let i = 0; i < ix.length; i += 3) { const s = g.index.array[i]; g.index.array[i] = g.index.array[i + 1]; g.index.array[i + 1] = s; } }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); jala(g, B.tirai, { tipis: true });
  }
  const bahanModel = new Map();
  function bahanDari(asal, ganti) {
    const kunci = asal.uuid + (ganti ? ganti.kunci : ''); if (bahanModel.has(kunci)) return bahanModel.get(kunci);
    const nama = asal.name || ''; let m;
    if ((asal.emissive && asal.emissive.r + asal.emissive.g > 0.5) || /led strip|bulb|diffuser/i.test(nama)) m = nyala;
    else {
      m = bahan({ color: asal.color.clone(), map: asal.map || null, roughness: asal.roughness ?? 0.6, metalness: asal.metalness ?? 0, roughnessMap: asal.roughnessMap || null, side: THREE.DoubleSide, alphaTest: asal.alphaTest || 0, normalMap: asal.normalMap || null });
      if (m.map) m.map.anisotropy = aniso;
      if (/leaves|leaf|calathea|plant/i.test(nama)) { m.roughness = 0.5; }
      const w = ganti?.warna(nama); if (w) { m.map = null; m.roughnessMap = null; m.color.set(w); m.roughness = 0.92; m.metalness = 0; }
    }
    bahanModel.set(kunci, m); return m;
  }
  async function taruh(jalur, x, z, { y = 0, putar = 0, skala = 1, ganti, pantulSaja, rapat, gantung } = {}, urut) {
    const model = await muat(jalur, { rapat }); if (urut !== urutan) return;
    for (const { geo, bahan: b } of model.bagian) { const m = bahanDari(b, ganti); const o = jala(geo, m, { pantulSaja, oklusi: m !== nyala }); o.position.set(x, gantung ? gantung - model.ukuran.y * skala : y, z); o.rotation.y = putar; o.scale.setScalar(skala); }
  }
  const P = (n) => M + 'perabot/' + n + '.glb', LM = (n) => M + 'lampu/' + n + '.glb', G = Math.PI;
  const kainTerang = { kunci: 'terang', warna: (n) => (n === '*1' ? 0xcfc6b8 : /linen/.test(n) ? 0xb9ae9f : /selimut/.test(n) ? 0x9c8a75 : /RED/.test(n) ? 0xa8917a : /GREEN/.test(n) ? 0x8d8274 : /YELLOW/.test(n) ? 0xc9bba6 : null) };

  const kulitGelap = { kunci: 'kulit', warna: (n) => (/a5693f/.test(n) ? 0x4a3a2e : /b8b6b1/.test(n) ? 0xb3aa9d : null) };

  const pohon = (t, x, z) => [t(A + 'pachira.glb', x, z, { y: 0.36, skala: 0.95 }), () => { silinder(0.2, 0.155, 0.4, x, 0, z, B.keramik); const s = silinder(0.185, 0.185, 0.01, x, 0.392, z, B.tanah); return s; }];
  const semak = (t, x, y, z) => [t(A + 'calathea.glb', x, z, { y: y + 0.12, skala: 0.72 }), () => { silinder(0.085, 0.062, 0.14, x, y, z, B.keramik); silinder(0.078, 0.078, 0.006, x, y + 0.136, z, B.tanah); }];

  const RUANG = {
    tamu: { ukuran: [5.2, 4.4, 2.8], isi: (L, W, H, t) => [
      t(P('guise-3'), 0.1, -W / 2 + 0.72, { ganti: kainTerang }), t(P('rouled'), 0.15, -W / 2 + 1.92, { skala: 0.95 }), t(P('capra-sig-1s'), L / 2 - 0.82, -W / 2 + 1.75, { putar: -G / 2 + 0.28, ganti: kulitGelap }),
      t(P('qaztac'), -1.3, -W / 2 + 0.6), t(LM('oz-floor-hitam'), 1.5, -W / 2 + 0.48), ...semak(t, -1.3, 0.5, -W / 2 + 0.6),
      ...pohon(t, L / 2 - 0.5, -W / 2 + 0.55), t(P('gliza'), 0.2, W / 2 - 0.36, { putar: G, pantulSaja: true }),
      () => { kotak(Math.min(3.1, L - 1.4), 0.014, 2.0, 0.1, 0, -W / 2 + 1.75, B.karpet); lukis(-0.55, 1.55, 0.72, 0.96, W); lukis(0.45, 1.55, 0.72, 0.96, W); }] },
    makan: { ukuran: [4.6, 4.0, 2.8], isi: (L, W, H, t) => [
      t(P('nora-meja'), 0, -0.25), ...[-0.55, 0.55].flatMap((x) => [t(P('lophus-kursi'), x, -0.25 - 0.62, { ganti: kainTerang }), t(P('lophus-kursi'), x, -0.25 + 0.62, { putar: G, ganti: kainTerang })]),
      t(LM('sky-r150'), 0, -0.25, { gantung: H }), t(P('shusio-w3'), 0, W / 2 - 0.24, { putar: G, pantulSaja: true }), ...pohon(t, L / 2 - 0.55, -W / 2 + 0.6), ...semak(t, 0, 0.75, -0.25),
      () => { kotak(Math.min(2.9, L - 0.9), 0.014, 2.3, 0, 0, -0.25, B.karpet); lukis(0, 1.62, 0.9, 1.2, W); }] },
    tidur: { ukuran: [4.6, 4.2, 2.8], lemari: 2.44, isi: (L, W, H, t) => [
      t(P('poel-180'), -0.35, -W / 2 + 1.1, { ganti: kainTerang }), t(P('ashara-54'), -1.68, -W / 2 + 0.32), t(P('ashara-54'), 0.98, -W / 2 + 0.32), t(A + 'tanaman-pot.glb', -1.68, -W / 2 + 0.32, { y: 0.5, skala: 1.05 }),
      t(P('rhombio'), -0.9, W / 2 - 0.85, { ganti: kainTerang, pantulSaja: true }),
      () => { kotak(Math.min(3.0, L - 1.2), 0.014, 1.7, -0.4, 0, -W / 2 + 1.95, B.karpet); lukis(0.3, 1.55, 0.78, 1.04, W);
        const x = L / 2 - 0.3, z = -W / 2 + 0.55 + 1.22; kotak(0.58, Math.min(2.5, H - 0.06), 2.5, x, 0, z, B.lemari); }] },
    studio: { ukuran: [6.1, 4.6, 2.9], isi: (L, W, H, t) => [
      t(P('stax'), L / 2 - 0.5, 0.55, { putar: -G / 2 }), ...pohon(t, L / 2 - 0.55, -W / 2 + 0.7), t(P('recta-sb'), 0.6, W / 2 - 0.26, { putar: G, pantulSaja: true }),
      () => { const z = -W / 2 + 0.22, p = L - 1.0; const r = silinder(0.021, 0.021, p, 0, 0, 0, B.kayu); r.rotation.z = G / 2; r.position.set(0, 1.02, z); const r2 = silinder(0.021, 0.021, p, 0, 0, 0, B.kayu); r2.rotation.z = G / 2; r2.position.set(0, 0.76, z);
        for (const x of [-p / 2 + 0.3, 0, p / 2 - 0.3]) { silinder(0.014, 0.014, 1.02, x, 0, z, B.hitam); silinder(0.11, 0.11, 0.012, x, 0, z, B.hitam); }
        kotak(0.62, 0.008, 1.75, -0.75, 0, -0.15, B.matras); kotak(0.62, 0.008, 1.75, 0.55, 0, -0.15, B.matras);
        const s = jala(buang(new THREE.SphereGeometry(0.32, 56, 40)), B.bola); s.position.set(-L / 2 + 1.1, 0.32, -W / 2 + 0.95); lukis(-1.2, 1.6, 0.78, 1.04, W); }] },
  };
  function lukis(x, y, w, h, W) { // lukisan di dinding depan: hanya terlihat di pantulan
    kotak(w + 0.05, h + 0.05, 0.03, x, y - h / 2 - 0.025, W / 2 - 0.017, B.hitam, { pantulSaja: true });
    const g = buang(new THREE.PlaneGeometry(w, h, 6, 8)); const j = jala(g, B.lukisan, { pantulSaja: true, oklusi: false }); j.rotation.y = G; j.position.set(x, y, W / 2 - 0.035);
  }

  let urutan = 0, posData = null, norData = null, tPos = null, tNor = null, NT = 0, HT = 1;
  async function susun(jenisBaru, uk) {
    const saya = ++urutan; const janji = [], langsung = [];
    const { L, W, H } = uk, R = RUANG[jenisBaru];
    const antre = []; R.isi(L, W, H, (jalur, x, z, o = {}) => { antre.push([jalur, x, z, o]); return null; }).forEach((f) => f && langsung.push(f));
    await Promise.all([...tungguTekstur, ...antre.map(([j, , , o]) => muat(j, { rapat: o.rapat }))]); if (saya !== urutan) return false;
    benda.forEach((o) => { isi.remove(o); if (!buangan.includes(o.geometry)) o.geometry.dispose(); }); benda = []; buangan.forEach((g) => g.dispose()); buangan = [];
    jenis = jenisBaru; ukuran = { L, W, H };
    const l = L / 2, w = W / 2;
    bidang(V3(-l, 0, w), V3(L, 0, 0), V3(0, 0, -W), B.lantai, ringan ? 0.045 : 0.034); bidang(V3(-l, H, -w), V3(L, 0, 0), V3(0, 0, W), B.plafon, 0.09);
    bidang(V3(-l, 0, -w), V3(L, 0, 0), V3(0, H, 0), B.dinding, ringan ? 0.055 : 0.034); bidang(V3(l, 0, w), V3(-L, 0, 0), V3(0, H, 0), B.dinding, 0.07);
    bidang(V3(-l, 0, w), V3(0, 0, -W), V3(0, H, 0), B.dinding, ringan ? 0.055 : 0.034); bidang(V3(l, 0, -w), V3(0, 0, W), V3(0, H, 0), B.dinding, ringan ? 0.055 : 0.034);
    const jw = Math.min(W - 1.3, 3.1), jh = Math.min(H - 0.24, 2.52), jz = -0.05; jend = { z: jz, s: jw / 2, y0: 0.06, y1: jh };
    const kaca = new THREE.Mesh(buang(new THREE.PlaneGeometry(jw, jh - 0.06)), luar); kaca.rotation.y = G / 2; kaca.position.set(-l + 0.006, (jh + 0.06) / 2, jz); isi.add(kaca); benda.push(kaca);
    const f = 0.045; for (let i = 0; i <= 3; i++) kotak(0.06, jh - 0.06, f, -l + 0.036, 0.06, jz - jw / 2 + jw * i / 3, B.hitam, { tipis: true });
    kotak(0.06, f, jw + f, -l + 0.036, 0.04, jz, B.hitam, { tipis: true }); kotak(0.06, f, jw + f, -l + 0.036, jh - f / 2, jz, B.hitam, { tipis: true });
    const tl = Math.min(0.46, (W - jw) / 2 + 0.1); tirai(jz - jw / 2 - 0.3, jz - jw / 2 - 0.3 + tl, H - 0.05, -l + 0.15); tirai(jz + jw / 2 + 0.3 - tl, jz + jw / 2 + 0.3, H - 0.05, -l + 0.15);
    const s = 0.07, k = 0.012; kotak(L, s, k, 0, 0, -w + k / 2, B.lis, { oklusi: false }); kotak(L, s, k, 0, 0, w - k / 2, B.lis, { oklusi: false, pantulSaja: true }); kotak(k, s, W, l - k / 2, 0, 0, B.lis, { oklusi: false });
    lampu = []; const nb = Math.max(2, Math.round(L / 1.35)); for (let i = 0; i < nb; i++) lampu.push([-l + L * (i + 0.5) / nb, -w + 0.4, 8.6]); for (let i = 0; i < 2; i++) lampu.push([-l + L * (i + 0.5) / 2, W * 0.2, 7.4]);
    for (const [x, z] of lampu) { silinder(0.046, 0.046, 0.012, x, H - 0.0125, z, B.hitam, { oklusi: false }); const c = new THREE.Mesh(buang(new THREE.CircleGeometry(0.034, 28)), nyala); c.rotation.x = G / 2; c.position.set(x, H - 0.0135, z); isi.add(c); benda.push(c); }
    langsung.forEach((g) => g()); for (const [j, x, z, o] of antre) janji.push(taruh(j, x, z, o, saya)); await Promise.all(janji); if (saya !== urutan) return false;
    bidangRuang = {
      belakang: { nama: 'Dinding belakang', w: L, h: H, asal: V3(-l, 0, -w + 0.016), x: V3(1, 0, 0), y: V3(0, 1, 0), n: V3(0, 0, 1), muka: 2 },
      kanan: { nama: 'Dinding kanan', w: W, h: H, asal: V3(l - 0.016, 0, -w), x: V3(0, 0, 1), y: V3(0, 1, 0), n: V3(-1, 0, 0), muka: 5 },
      plafon: { nama: 'Plafon', w: L, h: W, asal: V3(-l, H - 0.02, -w), x: V3(1, 0, 0), y: V3(0, 0, 1), n: V3(0, -1, 0), muka: 1 },
    };
    if (R.lemari) { const t = Math.min(2.44, H - 0.1); bidangRuang = { lemari: { nama: 'Pintu lemari', w: 2.44, h: t, asal: V3(l - 0.596, 0.03, -w + 0.55), x: V3(0, 0, 1), y: V3(0, 1, 0), n: V3(-1, 0, 0), muka: 5, pintu: true }, belakang: bidangRuang.belakang, plafon: bidangRuang.plafon }; }
    S.uBmin.value.set(-l, 0, -w); S.uBmaks.value.set(l, H, w); S.uPusat.value.set(0, Math.min(1.3, H * 0.5), 0);
    kumpulkanTitik(); return true;
  }

  function kumpulkanTitik() {
    let n = 6 * UJI * UJI; isi.updateMatrixWorld(true); const daftar = benda.filter((o) => o.material.isMeshStandardMaterial);
    for (const o of daftar) { o.userData.mulai = n; n += o.geometry.attributes.position.count; }
    NT = n; HT = Math.ceil(n / LT); posData = new Float32Array(LT * HT * 4); norData = new Float32Array(LT * HT * 4);
    const { L, W, H } = ukuran, arah = [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]];
    for (let b = 0; b < 6; b++) for (let j = 0; j < UJI; j++) for (let i = 0; i < UJI; i++) {
      const k = (b * UJI * UJI + j * UJI + i) * 4, u = (i + 0.5) / UJI, v = (j + 0.5) / UJI;
      const p = b < 2 ? [(u - 0.5) * L, b ? H : 0, (v - 0.5) * W] : b < 4 ? [(u - 0.5) * L, v * H, b === 2 ? -W / 2 : W / 2] : [b === 4 ? -L / 2 : L / 2, v * H, (u - 0.5) * W];
      posData.set([p[0], p[1], p[2], 1], k); norData.set([...arah[b], 0], k);
    }
    const p = V3(), q = V3(), nm = new THREE.Matrix3();
    for (const o of daftar) {
      const a = o.geometry.attributes.position, c = o.geometry.attributes.normal, m0 = o.userData.mulai, id = new Float32Array(a.count); nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); q.fromBufferAttribute(c, i).applyMatrix3(nm).normalize(); const k = (m0 + i) * 4; posData[k] = p.x; posData[k + 1] = p.y; posData[k + 2] = p.z; posData[k + 3] = 1; norData[k] = q.x; norData[k + 1] = q.y; norData[k + 2] = q.z; id[i] = m0 + i; }
      o.geometry.setAttribute('titik', new THREE.BufferAttribute(id, 1));
    }
    const buat = (d) => { const t = new THREE.DataTexture(d, LT, HT, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    tPos?.dispose(); tNor?.dispose(); tPos = buat(posData); tNor = buat(norData);
    for (const t of Object.values(TT)) t.setSize(LT, HT);
  }

  const targetTitik = () => new THREE.WebGLRenderTarget(LT, 4, { type: TIPE, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  const TT = { langsung: targetTitik(), p1: targetTitik(), p2: targetTitik(), jumlah: targetTitik(), a: targetTitik(), b: targetTitik() };
  const UB = ringan ? 768 : 1280; const tb = new THREE.WebGLRenderTarget(UB, UB, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); tb.depthTexture = new THREE.DepthTexture(UB, UB, THREE.UnsignedIntType); tb.depthTexture.minFilter = tb.depthTexture.magFilter = THREE.NearestFilter;
  const bahanDalam = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const layar = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); layar.frustumCulled = false; const adeganLayar = new THREE.Scene(); adeganLayar.add(layar); const kamLayar = new THREE.Camera();
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const TAMBAH = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const mBakar = new THREE.ShaderMaterial({ ...TAMBAH, vertexShader: VERT, fragmentShader: BAKAR_FRAG, uniforms: { tPos: { value: null }, tNor: { value: null }, tDalam: { value: tb.depthTexture }, tUji: { value: null }, uVP: { value: new THREE.Matrix4() }, uArah: { value: V3() }, uLampu: { value: V3() }, uWarna: { value: V3() }, uRuang: { value: V3() }, uAlb: { value: Array.from({ length: 6 }, () => V3(0.7, 0.7, 0.7)) }, uJend: { value: new THREE.Vector4() }, uMode: { value: 0 }, uBobot: { value: 1 }, uTepi: { value: 0.1 }, uPangkat: { value: 0 }, uSiang: { value: 1 } } });
  const mSalin = new THREE.ShaderMaterial({ ...TAMBAH, vertexShader: VERT, fragmentShader: 'precision highp float; uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * k, 1.0); }', uniforms: { t: { value: null }, k: { value: 1 } } });
  const orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30), persp = new THREE.PerspectiveCamera(156, 1, 0.03, 14); orto.layers.set(1); persp.layers.set(1); persp.layers.enable(3);
  const kosongkan = (t) => { renderer.setRenderTarget(t); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false); };
  const salin = (dari, ke, k = 1) => { mSalin.uniforms.t.value = dari.texture; mSalin.uniforms.k.value = k; layar.material = mSalin; renderer.setRenderTarget(ke); renderer.render(adeganLayar, kamLayar); };
  function petaBayang(kam) {
    const latar = adegan.background; adegan.background = null; adegan.overrideMaterial = bahanDalam; renderer.setRenderTarget(tb); renderer.clear(true, true, false); renderer.render(adegan, kam); adegan.overrideMaterial = null; adegan.background = latar;
    mBakar.uniforms.uVP.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse);
  }
  function satu(ke, { mode, d, letak, warna, bobot, tepi = 0.1, pangkat = 0, uji = null }) {
    const u = mBakar.uniforms, { L, W, H } = ukuran, c = V3(0, H / 2, 0);
    if (mode === 2) { persp.position.copy(letak); persp.up.set(0, 0, 1); persp.lookAt(letak.x, letak.y - 1, letak.z); persp.updateMatrixWorld(); petaBayang(persp); u.uLampu.value.copy(letak); u.uArah.value.set(0, -1, 0); }
    else { const r = Math.hypot(L, W, H) / 2 + 0.1; if (mode === 1) orto.layers.enable(3); else orto.layers.disable(3); orto.left = orto.bottom = -r; orto.right = orto.top = r; orto.far = r * 2 + 1; orto.updateProjectionMatrix(); orto.position.copy(c).addScaledVector(d, r + 0.4); orto.up.set(0, Math.abs(d.y) > 0.95 ? 0 : 1, Math.abs(d.y) > 0.95 ? 1 : 0); orto.lookAt(c); orto.updateMatrixWorld(); petaBayang(orto); u.uArah.value.copy(d); }
    u.tPos.value = tPos; u.tNor.value = tNor; u.tUji.value = uji?.texture || null; u.uMode.value = mode; u.uWarna.value.copy(warna || V3(1, 1, 1)); u.uBobot.value = bobot; u.uTepi.value = tepi; u.uPangkat.value = pangkat; u.uRuang.value.set(L, H, W); u.uJend.value.set(jend.z, jend.s, jend.y0, jend.y1);
    layar.material = mBakar; renderer.setRenderTarget(ke); renderer.render(adeganLayar, kamLayar);
  }
  const acak = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }; // Halton
  function pekerjaan(siang, kasar) {
    const k = [], nl = kasar ? 48 : ringan ? 140 : 300, nm = kasar ? 6 : ringan ? 20 : 36, np = kasar ? 26 : ringan ? 80 : 160, nj = kasar ? 1 : ringan ? 3 : 5;
    k.push(() => { for (const t of [TT.langsung, TT.p1, TT.p2, TT.jumlah]) kosongkan(t); });
    if (siang) {
      for (let i = 0; i < nl; i++) { // langit: arah disebar menurut kosinus terhadap jendela
        const u = acak(i + 1, 2), v = acak(i + 1, 3) * 2 * G, c = Math.sqrt(1 - u * 0.985), s = Math.sqrt(1 - c * c), d = V3(-c, s * Math.sin(v), s * Math.cos(v)), atas = d.y;
        const w = atas > 0 ? V3(3.1, 3.5, 4.1).multiplyScalar(0.62 + 0.42 * atas) : V3(1.0, 0.95, 0.78);
        k.push(() => satu(TT.langsung, { mode: 0, d, warna: w, bobot: G / (nl * c), tepi: 0.24 }));
      }
      const m = V3(-0.78, 0.6, 0.36).normalize();
      for (let i = 0; i < nm; i++) { const d = m.clone().add(V3((acak(i + 1, 2) - 0.5) * 0.05, (acak(i + 1, 3) - 0.5) * 0.05, (acak(i + 1, 5) - 0.5) * 0.05)).normalize(); k.push(() => satu(TT.langsung, { mode: 1, d, warna: V3(1, 0.83, 0.62).multiplyScalar(30), bobot: 1 / nm, tepi: 0.012 })); }
    } else {
      for (const [x, z, kuat] of lampu) for (let i = 0; i < nj; i++) { const a = i * 2.4, r = 0.035 * Math.sqrt((i + 0.5) / nj); k.push(() => satu(TT.langsung, { mode: 2, letak: V3(x + Math.cos(a) * r, ukuran.H - 0.03, z + Math.sin(a) * r), warna: V3(HANGAT.r, HANGAT.g, HANGAT.b).multiplyScalar(kuat), bobot: 1 / nj, pangkat: 9 })); }
      for (const [x, y, z, kuat] of lampuBadan()) for (let i = 0; i < nj; i++) { const a = i * 2.4, r = 0.12 * Math.sqrt((i + 0.5) / nj); k.push(() => satu(TT.langsung, { mode: 2, letak: V3(x + Math.cos(a) * r, y, z + Math.sin(a) * r), warna: V3(HANGAT.r, HANGAT.g, HANGAT.b).multiplyScalar(kuat), bobot: 1 / nj, pangkat: 0 })); }
    }
    for (const [dari, ke] of [[TT.langsung, TT.p1], [TT.p1, TT.p2]]) for (let i = 0; i < np; i++) { // pantulan antar dinding: arah tersebar rata di bola
      const y = 1 - 2 * (i + 0.5) / np, r = Math.sqrt(1 - y * y), a = i * 2.39996 + (ke === TT.p2 ? 1.1 : 0), d = V3(Math.cos(a) * r, y, Math.sin(a) * r);
      k.push(() => satu(ke, { mode: 3, d, bobot: 4 * G / np, uji: dari }));
    }
    k.push(() => { salin(TT.langsung, TT.jumlah, 1); salin(TT.p1, TT.jumlah, 1); salin(TT.p2, TT.jumlah, siang ? 2.2 : 1.5); });
    return k;
  }
  const lampuBadan = () => jenis === 'tamu' ? [[1.5, 1.36, -ukuran.W / 2 + 0.48, 1.0]] : jenis === 'makan' ? [[0, ukuran.H - 0.95, -0.25, 1.9]] : [];

  const dasarTerang = { siang: 0.74, malam: 1.2 }; const acuan = { siang: 2.3, malam: 1.0 }; let terang = { siang: 1, malam: 1 }, rataAkhir = 0;
  const bacaan = new Float32Array(LT * 2 * 4);
  function ukurTerang() {
    if (!bulat32) return; renderer.readRenderTargetPixels(TT.jumlah, 0, 0, LT, 2, bacaan); let j = 0; const n = 6 * UJI * UJI;
    for (let i = 0; i < n; i++) j += Math.log(1e-3 + bacaan[i * 4] * 0.3 + bacaan[i * 4 + 1] * 0.59 + bacaan[i * 4 + 2] * 0.11); rataAkhir = Math.exp(j / n);
    const w = siang ? 'siang' : 'malam'; terang[w] = jepit(Math.pow(acuan[w] / Math.max(rataAkhir, 1e-3), 0.75), 0.6, 2.2);
  }
  let terangKini = { siang: 1, malam: 1 };
  let depan = 'a', siang = true, antrean = null, campurJalan = 0;
  function albedo() {
    const dasar = [V3(0.4, 0.29, 0.2), V3(0.84, 0.82, 0.78), V3(0.75, 0.71, 0.65), V3(0.75, 0.71, 0.65), V3(0.72, 0.68, 0.61), V3(0.75, 0.71, 0.65)];
    for (const c of cermin.values()) if (c.ada && bidangRuang[c.id]) { const i = bidangRuang[c.id].muka; dasar[i].lerp(V3(c.rona.r, c.rona.g, c.rona.b).multiplyScalar(0.9), c.tutup); }
    mBakar.uniforms.uAlb.value = dasar;
  }
  /** Hitung cahaya, dicicil per bingkai. kasar = cepat (saat ukuran digeser). Selesai = true, digantikan hitungan baru = false. */
  function hitungCahaya({ kasar = false, langsung = false } = {}) {
    if (putus) return Promise.resolve(false);
    albedo(); antrean?.batal(); const kerja = pekerjaan(siang, kasar), tujuan = depan === 'a' ? 'b' : 'a', targetSiang = siang ? 1 : 0;
    const selesai = () => {
      ukurTerang(); S.uDasar.value = rataAkhir * 0.2; if (langsung) terangKini = { ...terang };
      kosongkan(TT[tujuan]); salin(TT.jumlah, TT[tujuan], 1); renderer.setRenderTarget(null);
      if (langsung) { S.uC0.value = S.uC1.value = TT[tujuan].texture; S.uCampur.value = 1; S.uSiang.value = targetSiang; S.uNyala.value = 1 - targetSiang; campurJalan = 0; }
      else { S.uC0.value = TT[depan].texture; S.uC1.value = TT[tujuan].texture; S.uCampur.value = 0; campurJalan = 1; campur.dari = S.uSiang.value; campur.ke = targetSiang; }
      depan = tujuan; tangkapLingkungan(); minta();
    };
    return new Promise((r) => { antrean = { kerja, i: 0, selesai: () => { selesai(); r(true); }, batal: () => r(false) }; minta(); });
  }
  const campur = { dari: 1, ke: 1 };
  function tangkapLingkungan() { // ruang yang sudah terang jadi sumber pantulan benda mengilap
    const c0 = S.uCampur.value, s0 = S.uSiang.value; S.uCampur.value = 1; S.uSiang.value = campurJalan ? campur.ke : s0; const n0 = S.uNyala.value; S.uNyala.value = 1 - S.uSiang.value;
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; kameraKubus.position.copy(S.uPusat.value); kameraKubus.layers.enable(2); kameraKubus.children.forEach((k) => k.layers.enable(2));
    for (const c of cermin.values()) { c.bahan.uniforms.uPakai.value = 0; c.jala.visible = false; }
    kameraKubus.update(renderer, adegan); for (const c of cermin.values()) c.jala.visible = c.ada;
    const baru = pmrem.fromCubemap(kubus.texture); lingkungan?.dispose(); lingkungan = baru; adegan.environment = baru.texture; renderer.toneMapping = tm; renderer.setRenderTarget(null);
    S.uRata.value = siang ? 4.2 : 1.5; S.uCampur.value = c0; S.uSiang.value = s0; S.uNyala.value = n0;
  }

  /** potongan: [{x, y, w, h}] dalam meter dari pojok bidang. */
  function pasangCermin(id, potongan, warna) {
    const b = bidangRuang[id]; if (!b) return; const c = cerminUntuk(id); c.ada = !!(potongan && potongan.length); c.jala.visible = c.ada; if (!c.ada) { hemat(); minta(); return; }
    const p = [], t = [], l = [], ix = [], q = V3(); let luas = 0; c.kotak.makeEmpty();
    potongan.forEach((o, i) => { const k = p.length / 3, s = 0.0006; luas += o.w * o.h; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { q.copy(b.asal).addScaledVector(b.x, o.x + s + u * (o.w - 2 * s)).addScaledVector(b.y, o.y + s + v * (o.h - 2 * s)); c.kotak.expandByPoint(q); p.push(q.x, q.y, q.z); t.push(u * o.w, v * o.h); l.push(o.w, o.h, acak(i + 3, 7)); }
      const maju = b.x.clone().cross(b.y).dot(b.n) > 0; ix.push(...(maju ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); });
    c.jala.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tepi', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('lembar', new THREE.Float32BufferAttribute(l, 3)); g.setIndex(ix); c.jala.geometry = g;
    c.n.copy(b.n); c.titik.copy(b.asal); c.tutup = jepit(luas / (b.muka === 5 && b.pintu ? ukuran.W * ukuran.H : b.w * b.h)); c.bahan.uniforms.uN.value.copy(b.n); c.bahan.uniforms.uSx.value.copy(b.x); c.bahan.uniforms.uSy.value.copy(b.y); c.tujuan = new THREE.Color(...warna); if (!c.pernah) { c.rona.copy(c.tujuan); c.pernah = true; }
    minta();
  }
  const hemat = () => { for (const c of cermin.values()) if (!c.ada) { c.t1.setSize(4, 4); c.t2?.dispose(); c.t2 = null; } };
  const kosongkanCermin = () => { for (const c of cermin.values()) { c.ada = false; c.jala.visible = false; } };

  const kamCermin = [0, 1].map(() => { const k = new THREE.PerspectiveCamera(); k.matrixAutoUpdate = false; k.layers.enable(2); return k; });
  const balikX = new THREE.Matrix4().makeScale(-1, 1, 1), bidangP = new THREE.Plane(), potong4 = new THREE.Vector4(), q4 = new THREE.Vector4(), frust = new THREE.Frustum(), mat = new THREE.Matrix4(), mata = V3();
  function cerminkan(dari, ke, c) {
    const n = c.n, d = -n.dot(c.titik); mat.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, -2 * n.x * d, -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, -2 * n.y * d, -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, -2 * n.z * d, 0, 0, 0, 1);
    ke.matrixWorld.multiplyMatrices(mat, dari.matrixWorld).multiply(balikX); ke.matrixWorldInverse.copy(ke.matrixWorld).invert(); ke.matrix.copy(ke.matrixWorld);
    const asli = dari.userData.proyeksi || dari.projectionMatrix; ke.userData.proyeksi = (ke.userData.proyeksi || new THREE.Matrix4()).copy(asli); ke.userData.proyeksi.elements[8] *= -1;
    ke.projectionMatrix.copy(ke.userData.proyeksi); c.proj.multiplyMatrices(ke.userData.proyeksi, ke.matrixWorldInverse);
    bidangP.setFromNormalAndCoplanarPoint(n, c.titik).applyMatrix4(ke.matrixWorldInverse); potong4.set(bidangP.normal.x, bidangP.normal.y, bidangP.normal.z, bidangP.constant);
    const e = ke.projectionMatrix.elements; q4.set((Math.sign(potong4.x) + e[8]) / e[0], (Math.sign(potong4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); potong4.multiplyScalar(2 / potong4.dot(q4)); e[2] = potong4.x; e[6] = potong4.y; e[10] = potong4.z + 1 - 0.002; e[14] = potong4.w; ke.projectionMatrixInverse.copy(ke.projectionMatrix).invert();
  }
  const terlihat = (kam, c) => { mata.setFromMatrixPosition(kam.matrixWorld); if (c.n.dot(mata) - c.n.dot(c.titik) <= 0.01) return false; frust.setFromProjectionMatrix(mat.multiplyMatrices(kam.userData.proyeksi || kam.projectionMatrix, kam.matrixWorldInverse)); return frust.intersectsBox(c.kotak); };
  const resolusi = new THREE.Vector2();
  function gambarCermin(kam, tingkat) {
    const lihat = [...cermin.values()].filter((c) => c.ada && !c.sembunyi && terlihat(kam, c)); const hasil = [];
    const maks = ringan ? 1 : 2; if (tingkat >= maks) { for (const c of cermin.values()) c.bahan.uniforms.uPakai.value = 0; return; }
    renderer.getDrawingBufferSize(resolusi); const s = tingkat === 0 ? (ringan ? 0.8 : 0.9) : 0.55;
    for (const c of lihat) {
      const t = tingkat === 0 ? c.t1 : (c.t2 ||= targetPantul(ringan ? 0 : 2)); const w = Math.round(resolusi.x * s), h = Math.round(resolusi.y * s); if (t.width !== w || t.height !== h) t.setSize(w, h);
      c.proj = new THREE.Matrix4(); const k = kamCermin[tingkat]; cerminkan(kam, k, c); const proj = c.proj; c.sembunyi = true; gambarCermin(k, tingkat + 1); c.jala.visible = false;
      renderer.setRenderTarget(t); renderer.clear(); renderer.render(adegan, k); c.jala.visible = true; c.sembunyi = false; hasil.push([c, t, proj]);
    }
    for (const c of cermin.values()) c.bahan.uniforms.uPakai.value = 0;
    for (const [c, t, proj] of hasil) { c.bahan.uniforms.uPakai.value = 1; c.bahan.uniforms.uPeta.value = t.texture; c.bahan.uniforms.uProj.value.copy(proj); }
  }

  const lihat = { x: 0, y: 1.42, z: 2, arah: 0, angkat: 0, fov: 50 }, tuju = { ...lihat }, seret = { arah: 0, angkat: 0, ke: 0, keA: 0 }; let geser = { x: 0, y: 0 }, muncul = 0;
  function pandang(id, segera) {
    const { L, W, H } = ukuran, asp = Math.max(0.5, (kanvas.clientWidth * (1 - Math.abs(geser.x) * 2)) / Math.max(1, kanvas.clientHeight)); const v = { x: 0.1, y: Math.min(1.45, H * 0.52), z: W / 2 - 0.12, arah: 0.05, angkat: -0.045, fov: asp > 1.15 ? 50 : 60 };
    if (id === 'kanan' || id === 'lemari') Object.assign(v, { x: -L / 2 + 0.75, z: W / 2 - 0.25, arah: 0.72, angkat: -0.03 }); else if (id === 'plafon') Object.assign(v, { angkat: 0.34, y: 1.25 });
    Object.assign(tuju, v); seret.ke = seret.keA = 0; if (segera) { Object.assign(lihat, v); seret.arah = seret.angkat = 0; } minta();
  }
  function aturKamera() {
    const a = lihat.arah + seret.arah, e = lihat.angkat + seret.angkat, x = jepit(lihat.x - Math.sin(seret.arah) * 1.5, -ukuran.L / 2 + 0.35, ukuran.L / 2 - 0.35);
    kamera.position.set(x, lihat.y, lihat.z); kamera.rotation.set(0, 0, 0); kamera.rotation.order = 'YXZ'; kamera.rotation.y = -a; kamera.rotation.x = e; kamera.fov = lihat.fov;
    const w = kanvas.clientWidth || 1, h = kanvas.clientHeight || 1; kamera.aspect = w / h; kamera.setViewOffset(w, h, geser.x * w, geser.y * h, w, h); kamera.updateMatrixWorld();
  }

  let jalan = false, aktif = false, waktu = 0;
  let putus = false, pagar = null, cicil = 4, tungguBingkai = 0;
  function cicilan() {
    if (pagar) {
      if (gl.getSyncParameter(pagar, gl.SYNC_STATUS) !== gl.SIGNALED && tungguBingkai < 240) { tungguBingkai++; return; }
      gl.deleteSync(pagar); pagar = null; cicil = tungguBingkai <= 1 ? Math.min(ringan ? 8 : 16, cicil + 2) : tungguBingkai > 3 ? Math.max(1, cicil >> 1) : cicil;
    }
    const a = antrean; for (let i = 0; i < cicil && a.i < a.kerja.length; i++) a.kerja[a.i++]();
    if (a.i >= a.kerja.length) { antrean = null; a.selesai(); }
    renderer.setRenderTarget(null); pagar = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); tungguBingkai = 0;
  }
  kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); putus = true; antrean?.batal(); antrean = null; pagar = null; saatPutus(true); });
  kanvas.addEventListener('webglcontextrestored', () => { putus = false; if (!NT) return; lingkungan = null; ubahUkuranKanvas(); hitungCahaya({ kasar: true, langsung: true }).then((ok) => { saatPutus(false); if (ok) hitungCahaya(); }); });
  const minta = () => { if (!jalan && (aktif || antrean) && !putus) { jalan = true; waktu = performance.now(); requestAnimationFrame(putar); } };
  function gambar() {
    aturKamera(); isi.updateMatrixWorld(); renderer.toneMapping = THREE.NoToneMapping; gambarCermin(kamera, 0); renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = lerp(dasarTerang.malam * terangKini.malam, dasarTerang.siang * terangKini.siang, halus(S.uSiang.value)) * muncul; renderer.setRenderTarget(null); renderer.clear(); renderer.render(adegan, kamera); saatUbah();
  }
  function putar(t) {
    const dt = Math.min(0.05, Math.max(0.001, (t - waktu) / 1000)); waktu = t; let sibuk = false; if ((!aktif && !antrean) || putus) { jalan = false; return; }
    if (antrean) { cicilan(); sibuk = true; }
    if (campurJalan) { S.uCampur.value = Math.min(1, S.uCampur.value + dt / 0.7); const e = halus(S.uCampur.value); S.uSiang.value = lerp(campur.dari, campur.ke, e); S.uNyala.value = 1 - S.uSiang.value; if (S.uCampur.value >= 1) campurJalan = 0; sibuk = true; }
    for (const w of ['siang', 'malam']) { const d = terang[w] - terangKini[w]; if (Math.abs(d) > 2e-3) { terangKini[w] += d * (1 - Math.exp(-dt / 0.25)); sibuk = true; } }
    const k = 1 - Math.exp(-dt / 0.24), ks = 1 - Math.exp(-dt / 0.09); for (const n of Object.keys(lihat)) { const d = tuju[n] - lihat[n]; if (Math.abs(d) > 1e-4) { lihat[n] += d * k; sibuk = true; } }
    for (const [n, m] of [['arah', 'ke'], ['angkat', 'keA']]) { const d = seret[m] - seret[n]; if (Math.abs(d) > 1e-4) { seret[n] += d * ks; sibuk = true; } }
    for (const c of cermin.values()) if (c.ada && c.tujuan) { const j = Math.abs(c.rona.r - c.tujuan.r) + Math.abs(c.rona.g - c.tujuan.g) + Math.abs(c.rona.b - c.tujuan.b); if (j > 1e-3) { c.rona.lerp(c.tujuan, 1 - Math.exp(-dt / 0.16)); sibuk = true; } else c.rona.copy(c.tujuan); c.bahan.uniforms.uRona.value.copy(c.rona); }
    if (S.uC1.value && aktif) gambar(); if (sibuk) requestAnimationFrame(putar); else jalan = false;
  }
  const ubahUkuranKanvas = () => { const w = kanvas.clientWidth, h = kanvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); minta(); };
  new ResizeObserver(ubahUkuranKanvas).observe(kanvas); ubahUkuranKanvas();
  const proyeksi = (p) => { const v = p.clone().project(kamera); return { x: (v.x * 0.5 + 0.5) * kanvas.clientWidth, y: (0.5 - v.y * 0.5) * kanvas.clientHeight, depan: v.z < 1 && v.z > -1 }; };
  /** Bidang mana yang diketuk di titik layar (piksel dari pojok kanvas). */
  function ketuk(px, py) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(px / kanvas.clientWidth * 2 - 1, 1 - py / kanvas.clientHeight * 2), kamera); let id = null, dekat = 1e9; const h = V3();
    for (const [i, b] of Object.entries(bidangRuang)) { const n = r.ray.direction.dot(b.n); if (n >= 0) continue; const t = b.asal.clone().sub(r.ray.origin).dot(b.n) / n; if (t <= 0 || t >= dekat) continue; h.copy(r.ray.origin).addScaledVector(r.ray.direction, t).sub(b.asal); const u = h.dot(b.x), v = h.dot(b.y); if (u >= 0 && u <= b.w && v >= 0 && v <= b.h) { dekat = t; id = i; } }
    return id;
  }
  return {
    susun, hitungCahaya, pasangCermin, kosongkanCermin, pandang, ketuk, minta, gambar, ukuranBawaan: (j) => RUANG[j].ukuran,
    bidang: () => bidangRuang, tengah: (id) => { const b = bidangRuang[id]; return proyeksi(b.asal.clone().addScaledVector(b.x, b.w / 2).addScaledVector(b.y, b.h * 0.5)); },
    siang(v) { if (siang === v) return; siang = v; hitungCahaya(); }, aktifkan(v) { aktif = v; if (v) minta(); }, muncul(v) { if (Math.abs(v - muncul) > 1e-3) { muncul = v; minta(); } },
    geser(x, y) { geser = { x, y }; minta(); }, seret(dx, dy) { seret.ke = jepit(seret.ke - dx * 0.0032, -0.62, 0.62); seret.keA = jepit(seret.keA + dy * 0.0022, -0.2, 0.3); minta(); },
    sorot(id) { for (const c of cermin.values()) c.bahan.uniforms.uSorot.value = c.id === id ? 1 : 0; minta(); }, lingkunganUlang: tangkapLingkungan, info: () => ({ rata: +rataAkhir.toFixed(3), terang, titik: NT, panggilan: renderer.info.render.calls, segitiga: renderer.info.render.triangles, bulat32, antre: antrean ? antrean.kerja.length - antrean.i : 0 }), LEMBAR,
  };
}
