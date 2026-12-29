import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buatRuang } from './ruang.js';
import { buatPabrik, SENDI } from './bentuk3d.js';
import { LAMPU, PSU, REL } from './hitung.js';

export { THREE };
export const lerp = (a, b, t) => a + (b - a) * t;
export const jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const halus = (t) => { t = jepit(t); return t * t * t * (t * (6 * t - 15) + 10); };
export const keluar = (t) => 1 - Math.pow(1 - jepit(t), 3);
const MM = 0.001, TEBAL = 1.5, LAMPU_L = 2.8;

export function buatPanggung(kanvas, ringan) {
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const rasioPenuh = () => jepit(devicePixelRatio || 1, ringan ? 1 : 1.25, ringan ? 1.75 : 2); let mutu = 1; // layar biasa digambar 1,25 kali supaya garis tipis track tidak bergerigi
  renderer.setPixelRatio(rasioPenuh()); renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has('periksa'); // memeriksa program menahan halaman beberapa detik; hanya saat uji
  renderer.toneMapping = THREE.NeutralToneMapping;
  const adegan = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(30, 1, 0.05, 200);
  const pmrem = new THREE.PMREMGenerator(renderer), lingkungan = new RoomEnvironment();
  adegan.environment = pmrem.fromScene(lingkungan, 0.04).texture; adegan.environmentIntensity = 0.55; lingkungan.dispose?.();
  const utama = new THREE.DirectionalLight(0xffffff, 2.4), bawah = new THREE.DirectionalLight(0xffffff, 1.1); adegan.add(utama, utama.target, bawah, bawah.target);
  renderer.shadowMap.enabled = !ringan; renderer.shadowMap.autoUpdate = false; utama.castShadow = !ringan; utama.shadow.mapSize.set(2048, 2048); utama.shadow.bias = -0.0004; utama.shadow.normalBias = 0.002; utama.shadow.radius = 3;
  const ruang = buatRuang(renderer, { ringan }); adegan.add(ruang.jala); ruang.jala.renderOrder = 0;

  /** Plester halus: noda lebar dan butir kecil, supaya plafon tidak terlihat seperti kertas polos. */
  function plester() {
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n); let s = 11; const ac = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const lapis = [[5, 0.2], [23, 0.2], [64, 0.28], [170, 0.32]].map(([k, b]) => ({ k, b, v: Float32Array.from({ length: k * k }, ac) })), h = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0; for (const { k, b, v } of lapis) { const u = x / n * k, w = y / n * k, i = Math.floor(u), j = Math.floor(w), f = h(u - i), e = h(w - j), q = (p, r) => v[(r % k) * k + (p % k)]; a += b * lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), e); } const z = 230 + (a - 0.5) * 18 + (ac() - 0.5) * 7, o = (y * n + x) * 4; d.data[o] = z; d.data[o + 1] = z; d.data[o + 2] = z; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const std = (warna, kasar = 0.62, logam = 0.1) => new THREE.MeshStandardMaterial({ color: warna, roughness: kasar, metalness: logam });
  const B = {
    rel: std('#131315', 0.46, 0.35), badan: std('#19191b', 0.44, 0.25), dalam: std('#050505', 0.9, 0), con: std('#1c1c1e', 0.5, 0.1), conTutor: std('#1c1c1e', 0.5, 0.1), tembaga: std('#b87a4b', 0.35, 1), kabel: std('#c9c6c0', 0.6, 0),
    cawan: std('#cfcac1', 0.24, 1), cawanNyala: new THREE.MeshStandardMaterial({ color: '#e8dfd0', roughness: 0.3, metalness: 0.6, emissive: new THREE.Color(1, 0.8, 0.56), emissiveIntensity: 1.1 }),
    mati: std('#e9e4d6', 0.5, 0), nyala: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.7), toneMapped: false }),
    pilih: new THREE.MeshStandardMaterial({ color: '#19191b', roughness: 0.44, metalness: 0.25, emissive: '#ee872d', emissiveIntensity: 0.55 }),
    plester: new THREE.MeshStandardMaterial({ color: '#aca498', roughness: 0.96, transparent: true, opacity: 0, envMapIntensity: 0.5, map: plester(), bumpScale: 1.2 }), tembok: new THREE.MeshStandardMaterial({ color: '#6b6862', roughness: 0.95, transparent: true, opacity: 0, envMapIntensity: 0.5 }),
    arus: [], tandaPsu: new THREE.MeshBasicMaterial({ color: '#ee872d', toneMapped: false }),
  };
  for (const k of ['cawan', 'cawanNyala', 'mati', 'nyala']) B[k].side = THREE.DoubleSide;
  for (let i = 0; i < 2; i++) B.arus.push(new THREE.MeshBasicMaterial({ color: '#ee872d', toneMapped: false }));
  const kotak = new THREE.BoxGeometry(1, 1, 1), silinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 32), cakram = new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
  const balok = (bahan, x, y, z, p, t, d) => { const o = new THREE.Mesh(kotak, bahan); o.position.set(x * MM, y * MM, z * MM); o.scale.set(p * MM, t * MM, d * MM); return o; };
  const pendar = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,226,186,0.95)'); r.addColorStop(0.18, 'rgba(255,214,164,0.38)'); r.addColorStop(0.5, 'rgba(255,204,150,0.09)'); r.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  const pabrik = buatPabrik(), benda = (geo, bahan) => { const o = new THREE.Mesh(geo, bahan); o.castShadow = true; o.receiveShadow = true; return o; };
  function buatRel() {
    const g = new THREE.Group(), r = pabrik.rel();
    g.add(benda(r.badan, B.rel), new THREE.Mesh(r.tembaga, B.tembaga));
    const arus = balok(B.arus[0], 0, 5, 0, REL, 0.8, 5); arus.visible = false; g.add(arus); g.userData.arus = arus;
    return g;
  }
  function buatLampu(tipe) {
    const L = LAMPU[tipe], g = new THREE.Group(), kepala = new THREE.Group(), b = pabrik.lampu(tipe), d = { tipe, kepala, badan: [], cawan: [], muka: [] };
    for (const [bagian, induk] of [[b.diam, g], [b.kepala, kepala]]) if (bagian) {
      const m = benda(bagian.badan, B.badan); d.badan.push(m); induk.add(m);
      if (bagian.cawan) { const o = new THREE.Mesh(bagian.cawan, B.cawan); d.cawan.push(o); induk.add(o); }
      if (bagian.sinar) { const o = new THREE.Mesh(bagian.sinar, B.mati); d.muka.push(o); induk.add(o); }
    }
    kepala.position.y = SENDI[L.jenis][0] * MM; g.add(kepala);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: pendar, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false, opacity: 0 }));
    h.position.y = (L.jenis === 'spot' ? 158 : L.jenis === 'folding' ? 90 : 40) * MM; h.scale.set((L.jenis === 'spot' ? 300 : L.p + 260) * MM, 300 * MM, 1); h.renderOrder = 2; g.add(h);
    d.pendar = h; g.userData = d; return g;
  }
  /** Nyala atau mati: LED dan pantulan di reflektornya. */
  const hidupkan = (o, on) => { o.userData.hidup = on; o.userData.muka.forEach((x) => { x.material = on ? B.nyala : B.mati; }); o.userData.cawan.forEach((x) => { x.material = on ? B.cawanNyala : B.cawan; }); };
  function buatPsu(tipe) {
    const p = PSU[tipe].p, g = new THREE.Group(), b = pabrik.psu(tipe), tanda = balok(B.tandaPsu, 0, 30.4, 0, p * 0.5, 0.6, 12);
    const ekor = buatTabung([[-p / 2 + 4, 18, 0], [-p / 2 - 8, 18, 2], [-p / 2 - 15, 12, 12], [-p / 2 - 10, 2, 21], [-p / 2 - 8, -4, 22]].map((q) => q.map((v) => v * MM)), 2.6 * MM, B.badan);
    g.add(benda(b.badan, B.badan), new THREE.Mesh(b.lubang, B.dalam), tanda, ekor); g.userData = { tipe, tanda, ekor }; return g;
  }
  /** arah: arah kaki [x, z] di bidang connector. V90 punya pelat kedua yang turun di dinding. */
  function buatCon(jenis, arah, bahan = B.con) {
    const g = new THREE.Group(); g.add(benda(pabrik.con(jenis, arah), bahan)); g.userData = { jenis };
    if (jenis === 'V') { const d = new THREE.Group(); d.position.x = 13 * MM; d.add(benda(pabrik.pelatDinding(), bahan)); g.add(d); g.userData.pelat = d; }
    return g;
  }
  /** Arah kaki tiap connector dilihat dari rel pertamanya. */
  const arahCon = (g, t) => { const u0 = g.rel[t.rel[0][0]].u; return t.rel.map(([i, ujung]) => { const u = g.rel[i].u.map((v) => (ujung ? -v : v)); return u[2] ? null : [Math.round(u[0] * u0[0] + u[1] * u0[1]), Math.round(u[0] * u0[1] - u[1] * u0[0])]; }).filter(Boolean); };
  function buatTabung(titik, jari, bahan = B.kabel) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p))), 40, jari, 10), bahan); }

  const rig = new THREE.Group(); adegan.add(rig);
  const kelRel = new THREE.Group(), kelCon = new THREE.Group(), kelIsi = new THREE.Group(), kelSinar = new THREE.Group(); rig.add(kelRel, kelCon, kelIsi, kelSinar);
  const bidangSinar = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bahanSinar = new THREE.MeshBasicMaterial({ map: pendar, color: new THREE.Color(1, 0.72, 0.42), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 });
  const garisPlafon = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); adegan.add(garisPlafon);
  const papan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), B.plester), papanDinding = new THREE.Mesh(papan.geometry, B.tembok);
  papan.receiveShadow = papanDinding.receiveShadow = true; papan.renderOrder = papanDinding.renderOrder = -1; adegan.add(papan, papanDinding);
  const tepi = (() => { const w = 320, t = 256, c = document.createElement('canvas'); c.width = w; c.height = t; const x = c.getContext('2d'), d = x.createImageData(w, t); for (let j = 0; j < t; j++) for (let i = 0; i < w; i++) { const f = (v) => 1 - 0.26 * Math.exp(-((v / 20) ** 2)) - 0.1 * Math.exp(-v / 46), k = (j * w + i) * 4, a = 1 - f(i) * f(w - 1 - i) * f(j) * f(t - 1 - j); d.data[k] = 14; d.data[k + 1] = 10; d.data[k + 2] = 6; d.data[k + 3] = a * 255; } x.putImageData(d, 0, 0); const o = new THREE.CanvasTexture(c); o.colorSpace = THREE.SRGBColorSpace; return o; })();
  const bayangTepi = new THREE.Mesh(papan.geometry, new THREE.MeshBasicMaterial({ map: tepi, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); bayangTepi.renderOrder = -0.5; adegan.add(bayangTepi);
  let tutorLalu = false, dLalu = 1, data = null, denah = 1, tampilArus = 0, alir = 1, nyala = true, H = 2.8, bayang = null, pilihan = null, L = 5, W = 4;
  let kunciCon = null;
  const bangunRel = [], bangunCon = [], bangunIsi = new Map(), bangunPsu = [];

  /** Titik di rel (mm) menjadi titik ruang (m). Rel di dinding dibuka rebah ke luar saat denah. */
  function titikRuang(p, dinding, keluarMm = 0) {
    let x = p[0], y = p[1], d = p[2];
    let nx = 0, ny = -1, nz = 0; // arah menjauh dari permukaan
    const v = new THREE.Vector3();
    if (dinding) {
      const t = denah * Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
      const sudutX = dinding[0] ? dinding[0] * L * 500 : x, sudutY = dinding[1] ? dinding[1] * W * 500 : y;
      v.set((sudutX + dinding[0] * d * s) * MM, H - d * c * MM, (sudutY + dinding[1] * d * s) * MM);
      nx = -dinding[0] * c; ny = -s; nz = -dinding[1] * c;
    } else v.set(x * MM, H - d * MM, y * MM);
    return v.add(new THREE.Vector3(nx, ny, nz).multiplyScalar(keluarMm * MM));
  }
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
  function pasangRangka(o, r, s) { // letakkan benda di rel r, sejauh s mm dari pangkalnya
    const p = r.p.map((v, i) => v + r.u[i] * s), dd = r.dinding;
    o.position.copy(titikRuang(p, dd));
    if (dd) { const a = titikRuang(p, dd), b = titikRuang(p.map((v, i) => v + r.u[i] * 100), dd); X.subVectors(b, a).normalize(); Y.subVectors(titikRuang(p, dd, 100), a).normalize(); }
    else { X.set(r.u[0], 0, r.u[1]); Y.set(0, -1, 0); }
    Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(M);
  }
  let bergerak = false; const LUNAK = 0.055, LAHIR = 0.075, pk = new THREE.Vector3(), qk = new THREE.Quaternion();
  const lahirkan = (o) => { o.userData.lahir = 0.02; o.userData.kejar = false; };
  function haluskan(o, dt, langsung) { // dipanggil sesudah letak yang sebenarnya ditulis ke o.position dan o.quaternion
    const u = o.userData; u.lp ??= o.position.clone(); u.lq ??= o.quaternion.clone();
    if (langsung) { u.lahir = 1; u.kejar = false; }
    if (u.kejar) { const k = 1 - Math.exp(-dt / LUNAK); pk.copy(u.lp).lerp(o.position, k); qk.copy(u.lq).slerp(o.quaternion, k); if (pk.distanceToSquared(o.position) < 2.5e-7 && Math.abs(qk.dot(o.quaternion)) > 0.99999) u.kejar = false; else { o.position.copy(pk); o.quaternion.copy(qk); bergerak = true; } }
    u.lp.copy(o.position); u.lq.copy(o.quaternion);
    if ((u.lahir ?? 1) < 1) { u.lahir = lerp(u.lahir, 1.02, 1 - Math.exp(-dt / LAHIR)); if (u.lahir > 0.999) u.lahir = 1; else { o.scale.multiplyScalar(u.lahir); bergerak = true; } }
  }
  const skalaY = () => { const v = lerp(1, -1, denah); return Math.abs(v) < 0.03 ? 0.03 : v; };
  function letak(dt = 0, langsung = true) { bergerak = false; // posisi dan ketebalan semua benda menurut keadaan sekarang
    if (!data) return;
    const { g, s } = data, sy = skalaY(), sz = lerp(1, TEBAL, denah);
    g.rel.forEach((r, i) => { const o = bangunRel[i]; pasangRangka(o, r, REL / 2); o.scale.set(1, sy, sz); haluskan(o, dt, langsung); });
    g.titik.forEach((t, i) => {
      const o = bangunCon[i]; o.visible = !s.putus.includes(t.k);
      const r = g.rel[t.rel[0][0]], u = t.rel[0][1];
      pasangRangka(o, r, u ? REL + 13 : -13); o.scale.set(lerp(1, t.jenis === 'I' ? 1 : TEBAL, denah), sy * 1.02, sz * 1.02);
      if (o.userData.pelat) o.userData.pelat.rotation.z = (1 - denah) * Math.PI / 2; haluskan(o, dt, langsung);
    });
    const satu = (o, x, tipe) => {
      pasangRangka(o, g.rel[x.rel], x.pos); const lb = lerp(1, LAMPU[tipe && o.userData.tipe] ? LAMPU_L : 1.5, denah); o.scale.set(1, sy, lb);
      if (o.userData.kepala) {
        const k = o.userData.kepala, j = LAMPU[o.userData.tipe].jenis, t = 1 - denah;
        k.rotation.set(0, 0, 0);
        if (j === 'folding') k.rotation.x = THREE.MathUtils.degToRad(x.miring) * t;
        if (j === 'spot') { // tampak atas: tabungnya direbahkan ke arah sorot dan dibesarkan rata, supaya terbaca sebagai lampu yang mengarah
          const q = lerp(1, 1.9, denah), a = THREE.MathUtils.degToRad(x.arah), m = THREE.MathUtils.degToRad(lerp(x.miring, 40, denah)), h = o.userData.pendar;
          o.scale.set(q, Math.sign(sy) * Math.max(Math.abs(sy), denah * q), q); o.children.forEach((c) => { if (c !== k && c !== h) c.scale.x = 1 / q; });
          k.rotation.order = 'YXZ'; k.rotation.y = a; k.rotation.z = -m;
          h.position.set(Math.sin(m) * Math.cos(a) * 96 * MM, (56 + Math.cos(m) * 96) * MM, -Math.sin(m) * Math.sin(a) * 96 * MM); h.scale.set(300 * MM / q, 300 * MM / q, 1);
        }
        o.userData.pendar.material.opacity = o.userData.hidup ? lerp(0.85, 0.12, denah) : 0; o.userData.pendar.visible = !!o.userData.hidup;
      } else { o.userData.tanda.visible = denah > 0.5 && tampilArus > 0.02; o.userData.ekor.visible = denah < 0.5; }
    };
    s.lampu.forEach((l) => { const o = bangunIsi.get(l.id); if (o) { satu(o, l, LAMPU[l.tipe].jenis); haluskan(o, dt, langsung); } });
    s.psu.forEach((q, i) => { satu(bangunPsu[i], q); haluskan(bangunPsu[i], dt, langsung); });
    while (kelSinar.children.length < s.lampu.length) { const o = new THREE.Mesh(bidangSinar, bahanSinar); o.renderOrder = 0; kelSinar.add(o); }
    bahanSinar.opacity = 0.2 * jepit((denah - 0.6) / 0.4);
    kelSinar.children.forEach((o, i) => {
      const l = s.lampu[i], b = l && bangunIsi.get(l.id); o.visible = !!b?.userData.hidup && denah > 0.6 && !g.rel[l.rel].dinding; if (!o.visible) return;
      const j = LAMPU[l.tipe], r = g.rel[l.rel], a = THREE.MathUtils.degToRad(l.arah), k = j.jenis === 'spot' ? 0.1 : 0, p = r.p.map((v, n) => v + r.u[n] * l.pos), x = r.u[0] * Math.cos(a) - r.u[1] * Math.sin(a), z = r.u[1] * Math.cos(a) + r.u[0] * Math.sin(a), u = j.jenis === 'spot' ? 1 : 0.72;
      o.position.set(p[0] * MM + x * k, H + 0.001, p[1] * MM + z * k); o.scale.set((r.u[0] && j.jenis !== 'spot' ? j.p * MM : 0) + u, 1, (r.u[1] && j.jenis !== 'spot' ? j.p * MM : 0) + u);
    });
    if (bayang) { bayang.o.visible = !!bayang.x; if (bayang.x) { satu(bayang.o, bayang.x, LAMPU[bayang.o.userData.tipe]?.jenis); haluskan(bayang.o, dt, langsung); } }
    const jauh = Math.max(1, ...data.jalur.flatMap((j) => Object.values(j.aliran).map((a) => a.jarak + REL)));
    const kini = alir * jauh;
    bangunRel.forEach((o) => { o.userData.arus.visible = false; });
    if (tampilArus > 0.02) data.jalur.forEach((j, no) => Object.entries(j.aliran).forEach(([i, a]) => {
      const sisa = kini - a.jarak; if (sisa <= 0) return;
      const lo = Math.max(0, a.asal - sisa), hi = Math.min(REL, a.asal + sisa), q = bangunRel[i].userData.arus;
      q.visible = true; q.material = B.arus[no % 2]; q.position.x = ((lo + hi) / 2 - REL / 2) * MM; q.scale.x = Math.max(0.0001, (hi - lo) * MM);
    }));
    garisPlafon.material.opacity = 0 * ruang.seragam.uMuncul.value;
  }
  /** Arah sorot lampu di ruang (vektor) dan ruas sumber cahayanya, dalam meter, selalu untuk keadaan terpasang. */
  function sumber(l) {
    const r = data.g.rel[l.rel], j = LAMPU[l.tipe], simpan = denah; denah = 0;
    const p = r.p.map((v, i) => v + r.u[i] * l.pos), o = titikRuang(p, r.dinding), n = titikRuang(p, r.dinding, 1000).sub(o);
    const u = titikRuang(p.map((v, i) => v + r.u[i] * 1000), r.dinding).sub(o).normalize(), w = u.clone().cross(n);
    denah = simpan;
    const t = THREE.MathUtils.degToRad(l.miring), a = THREE.MathUtils.degToRad(l.arah);
    let d = n.clone();
    if (j.jenis === 'folding') d = n.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t));
    if (j.jenis === 'spot') d = n.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t) * Math.cos(a)).addScaledVector(w, -Math.sin(t) * Math.sin(a));
    const mulai = o.clone().addScaledVector(n, SENDI[j.jenis][0] * MM).addScaledVector(d, (SENDI[j.jenis][1] + 2) * MM);
    const sp = (j.jenis === 'spot' ? 12 : j.p * 0.45) * MM;
    return { id: l.id, a: mulai.clone().addScaledVector(u, -sp).toArray(), b: mulai.clone().addScaledVector(u, sp).toArray(), arah: d.toArray(), jenis: j.jenis, w: j.w };
  }
  const buang = (o) => { o.traverse((x) => { if (x.isSprite) x.material.dispose(); if (x.geometry?.type === 'TubeGeometry') x.geometry.dispose(); }); o.removeFromParent(); };
  let modeRuang = true;
  function terangkan(seret) {
    const hidup = new Set(); if (nyala) data.jalur.forEach((j) => { if (j.psu) j.rel.forEach((i) => hidup.add(i)); });
    data.s.lampu.forEach((l) => { const o = bangunIsi.get(l.id), on = hidup.has(l.rel); hidupkan(o, on); o.userData.badan.forEach((x) => { x.material = l.id === pilihan ? B.pilih : B.badan; }); });
    if (modeRuang) ruang.cahaya(data.s.lampu.filter((l) => hidup.has(l.rel)).map(sumber), seret); // dari tampak atas ruangannya tidak terlihat, jadi cahayanya menunggu
  }
  let dariAtas = false;
  function rakitan(s, g, jalur, seret = false) {
    if (dariAtas) modeRuang = false;
    const r = s.ruang, ganti = !data || ['jenis', 'L', 'W', 'H'].some((k) => data.s.ruang[k] !== r[k]);
    const lama = new Set((data?.g.rel || []).map((q) => q.p.join() + q.u.join()));
    data = { s, g, jalur }; L = r.L * MM; W = r.W * MM; H = r.H * MM;
    if (ganti) {
      ruang.bentuk(r.jenis, L, W, H);
      const l = L / 2, w = W / 2, t = [[-l, H, -w], [l, H, -w], [l, H, w], [-l, H, w]], v = [];
      for (let i = 0; i < 4; i++) v.push(...t[i], ...t[(i + 1) % 4]);
      garisPlafon.geometry.dispose(); garisPlafon.geometry = new THREE.BufferGeometry(); garisPlafon.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      papan.scale.set(L, 1, W); B.plester.map.repeat.set(L / 2.6, W / 2.6); papan.position.set(0, H - 0.002, 0); bayangTepi.scale.copy(papan.scale); bayangTepi.position.set(0, H - 0.0012, 0);
      const c = utama.shadow.camera, z = Math.max(L, W) * 0.62 + 0.4; c.left = c.bottom = -z; c.right = c.top = z; c.near = 0.5; c.far = 30; c.updateProjectionMatrix();
    }
    papanDinding.visible = !!g.dinding;
    if (g.dinding) { const [dx, dy] = g.dinding, t = g.turun * MM + 0.12; papanDinding.scale.set(dx ? t : L, 1, dy ? t : W); papanDinding.position.set(dx * (L + t) / 2, H - 0.002, dy * (W + t) / 2); }
    while (bangunRel.length < g.rel.length) { const o = buatRel(); kelRel.add(o); bangunRel.push(o); }
    while (bangunRel.length > g.rel.length) buang(bangunRel.pop());
    const arah = g.titik.map((t) => arahCon(g, t)), jenis = g.titik.map((t, i) => t.jenis + arah[i].join('|')).join(' ');
    if (jenis !== kunciCon) { kunciCon = jenis; bangunCon.splice(0).forEach(buang); g.titik.forEach((t, i) => { const o = buatCon(t.jenis, arah[i]); kelCon.add(o); bangunCon.push(o); }); }
    const ada = new Set(s.lampu.map((l) => l.id)), baru = [];
    for (const [id, o] of bangunIsi) if (!ada.has(id) || o.userData.tipe !== s.lampu.find((l) => l.id === id).tipe) { buang(o); bangunIsi.delete(id); }
    s.lampu.forEach((l) => { if (!bangunIsi.has(l.id)) { const o = buatLampu(l.tipe); kelIsi.add(o); bangunIsi.set(l.id, o); baru.push(o); } });
    if (s.psu.map((q) => q.tipe).join() !== bangunPsu.map((o) => o.userData.tipe).join()) { bangunPsu.splice(0).forEach(buang); s.psu.forEach((q) => { const o = buatPsu(q.tipe); kelIsi.add(o); bangunPsu.push(o); }); }
    if (ganti || seret) { for (const o of [...bangunRel, ...bangunCon, ...bangunIsi.values(), ...bangunPsu]) o.userData.kejar = !ganti; }
    else { g.rel.forEach((q, i) => { if (!lama.has(q.p.join() + q.u.join())) lahirkan(bangunRel[i]); else bangunRel[i].userData.kejar = false; }); for (const o of [...bangunIsi.values(), ...bangunPsu]) o.userData.kejar = true; }
    if (!ganti) baru.forEach(lahirkan); bergerak = true; terangkan(seret);
  }

  const tut = new THREE.Group(); adegan.add(tut);
  const T = { rel: [buatRel(), buatRel()], con: buatCon('I', [[-1, 0], [1, 0]], B.conTutor), psu: buatPsu('tr-ps-100'), lampu: [buatLampu('tr-grille-12'), buatLampu('tr-flood-20'), buatLampu('tr-spot-9')] };
  const pudar = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), d = x.createImageData(256, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 256; i++) { const e = halus((1 - Math.hypot((i / 127.5 - 1) * 0.98, j / 63.5 - 1)) / 0.85) * 255, k = (j * 256 + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = e; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
  const plafon = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8b8780', roughness: 0.95, transparent: true, alphaMap: pudar, depthWrite: false, envMapIntensity: 0.45 })); plafon.position.y = 0.0015; plafon.renderOrder = -1;
  T.psu.userData.ekor.visible = false; T.psu.userData.tanda.visible = false;
  const kabel = buatTabung([[-1.17, 0, 0], [-1.17, -0.02, 0], [-1.155, -0.055, 0], [-1.11, -0.05, 0], [-1.05, -0.022, 0], [-1, -0.018, 0]], 0.0038);
  const lubang = new THREE.Mesh(cakram, B.dalam); lubang.scale.set(0.022, 0.002, 0.022); lubang.position.set(-1.17, 0.0005, 0);
  tut.add(plafon, kabel, lubang, ...T.rel, T.con, T.psu, ...T.lampu);
  const turunkan = (o, x, y) => { o.position.set(x, -y, 0); o.rotation.set(Math.PI, 0, 0); };
  const TL = [[-0.3, 1], [0.38, 1], [0.86, 1]];
  /** k: {rel, con, psu, arus, lampu, lepas} masing-masing 0..1. */
  function tutorial(k) {
    T.rel.forEach((o, i) => turunkan(o, (i ? 1 : -1) * (0.513 + (1 - keluar(k.rel)) * 0.34), (1 - keluar(k.rel)) * 0.42));
    const lepas = halus(k.lepas); turunkan(T.con, 0, (1 - keluar(k.con)) * 0.3 + lepas * 0.16); T.con.visible = k.con > 0.01; T.con.rotation.z = lepas * 0.35;
    turunkan(T.psu, -0.905, (1 - keluar(k.psu)) * 0.34); T.psu.visible = k.psu > 0.01; kabel.visible = lubang.visible = k.psu > 0.35; kabel.position.y = (1 - keluar((k.psu - 0.35) / 0.65)) * 0.06; const s = Math.max(1 - halus((k.con - 0.75) / 0.25), lepas); B.conTutor.color.set('#1c1c1e').lerp(B.tandaPsu.color, s);
    const sampai = k.arus * 2, hidup2 = k.con > 0.97 && lepas < 0.06;
    T.rel.forEach((o, i) => { const q = o.userData.arus, e = jepit(sampai - i); q.visible = !k.polos && e > 0.003 && (i === 0 || hidup2); q.position.x = (-0.5 + e / 2); q.scale.x = Math.max(e, 0.0001); });
    T.lampu.forEach((o, i) => {
      const e = keluar(k.lampu * 1.7 - i * 0.35), on = e > 0.985 && k.arus > 0.99 && (TL[i][0] < 0 || hidup2);
      turunkan(o, TL[i][0], (1 - e) * 0.24); o.visible = e > 0.01; if (i === 2) { o.userData.kepala.rotation.z = 0.35; }
      hidupkan(o, on); o.userData.pendar.visible = on; o.userData.pendar.material.opacity = 0.8;
    });
  }

  let vw = 1, vh = 1;
  /** kam: {t: titik lihat, q: arah, h: tinggi yang terlihat di titik itu, f: sudut lensa, r: bidang layar {x,y,w,h} px} */
  function pasangKamera(kam) {
    const jarak = kam.h / 2 / Math.tan(THREE.MathUtils.degToRad(kam.f / 2));
    kamera.fov = kam.f; kamera.aspect = vw / vh;
    kamera.quaternion.copy(kam.q); kamera.position.copy(kam.t).add(new THREE.Vector3(0, 0, jarak).applyQuaternion(kam.q));
    kamera.near = Math.max(0.03, jarak * 0.02); kamera.far = jarak + 40;
    kamera.setViewOffset(vw, vh, vw / 2 - (kam.r.x + kam.r.w / 2), vh / 2 - (kam.r.y + kam.r.h * (0.5 + (kam.s || 0))), vw, vh);
    kamera.updateMatrixWorld();
  }
  const arahkan = (dari, ke, atas = new THREE.Vector3(0, 1, 0)) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(dari, ke, atas));
  const proyeksi = (v) => { const p = v.clone().project(kamera); return [(p.x / 2 + 0.5) * vw, (-p.y / 2 + 0.5) * vh, p.z]; };

  const coba = new THREE.Group();
  const lapis = { t: null, adegan: new THREE.Scene(), kamera: new THREE.Camera(), v: 0 };
  const kacaLama = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, v: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; uniform float v; varying vec2 u; void main() { vec4 c = texture2D(t, u); gl_FragColor = vec4(c.rgb, c.a * v); }' }));
  kacaLama.frustumCulled = false; lapis.adegan.add(kacaLama);
  function gambar(r) {
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissor(r.x, vh - r.y - r.h, r.w, r.h); renderer.setScissorTest(true); renderer.render(adegan, kamera);
    if (lapis.v > 0.002) { const a = renderer.autoClear; renderer.autoClear = false; kacaLama.material.uniforms.v.value = lapis.v; renderer.render(lapis.adegan, lapis.kamera); renderer.autoClear = a; }
    renderer.setScissorTest(false);
  }

  return {
    /** simpan gambar yang sedang terlihat untuk dipudarkan */
    simpan(r) {
      const u = renderer.getDrawingBufferSize(new THREE.Vector2()); gambar(r); if (lapis.t?.image.width !== u.x || lapis.t?.image.height !== u.y) { lapis.t?.dispose(); lapis.t = new THREE.FramebufferTexture(u.x, u.y); kacaLama.material.uniforms.t.value = lapis.t; }
      renderer.copyFramebufferToTexture(lapis.t); lapis.v = 1;
    },
    pudar(v) { lapis.v = v; }, /** v: cahaya ruangan mengikuti rakitan. Saat merakit dari atas ia menunggu sampai pengunjung berhenti sebentar. */
    lihatRuang(v) { if (modeRuang === v) return; modeRuang = v; if (v && data) terangkan(false); }, get siap() { return modeRuang; }, kerja: (n) => ruang.kerja(n), get antre() { return ruang.antre; },
    THREE, renderer, kamera, ruang, B, rakitan, tutorial, arahkan, proyeksi, pasangKamera, titikRuang, letak,
    ukuran() { const a = kanvas.clientWidth || innerWidth, b = kanvas.clientHeight || innerHeight, q = Math.max(0.8, rasioPenuh() * mutu); if (a !== vw || b !== vh || q !== renderer.getPixelRatio()) { vw = a; vh = b; renderer.setPixelRatio(q); renderer.setSize(vw, vh, false); } return [vw, vh]; },
    /** titik di rel dalam piksel layar; untuk menyeret dan menaruh label */
    diRel(i, s, keluarMm = 0) { const r = data.g.rel[i]; return proyeksi(titikRuang(r.p.map((v, k) => v + r.u[k] * s), r.dinding, keluarMm * lerp(1, 0, denah))); },
    diPlafon: (x, y) => proyeksi(new THREE.Vector3(x * MM, H, y * MM)),
    /** titik di plafon (mm) dari piksel layar; dipakai saat denah digeser */
    keDenah(px, py) { const o = new THREE.Vector3((px / vw) * 2 - 1, 1 - (py / vh) * 2, 0.5).unproject(kamera).sub(kamera.position).normalize(); const t = (H - kamera.position.y) / o.y; return [(kamera.position.x + o.x * t) / MM, (kamera.position.z + o.z * t) / MM]; },
    get bergerak() { return bergerak; },
    /** Program gambar disusun kartu grafis di latar belakang. */
    siapkan() {
      const semua = Object.values(B).flat().filter((x) => x?.isMeshStandardMaterial || x?.isMeshBasicMaterial), g = new THREE.BoxGeometry(0.001, 0.001, 0.001); semua.forEach((x) => { const o = new THREE.Mesh(g, x); o.castShadow = o.receiveShadow = true; coba.add(o); const q = new THREE.Mesh(g, x); coba.add(q); }); coba.position.y = 1; adegan.add(coba);
      return Promise.race([Promise.all([...ruang.susun(), renderer.compileAsync(adegan, kamera), renderer.compileAsync(lapis.adegan, lapis.kamera)]), new Promise((r) => setTimeout(r, 12000))]);
    },
    /** Gambar semua bahan sekali ke kotak kecil: program shader dan bayangan siap sebelum dipakai. */
    hangatkan(r) {
      const lihat = [rig.visible, tut.visible, ruang.jala.visible, papan.visible]; rig.visible = tut.visible = ruang.jala.visible = papan.visible = true; ruang.seragam.uMuncul.value = 1; hidupkan(T.lampu[0], true);
      ruang.kerja(1e9); this.letak(); this.simpan(r); gambar(r); lapis.v = 0; renderer.setScissor(r.x, 0, 4, 4); renderer.setScissorTest(true); renderer.shadowMap.needsUpdate = !ringan; renderer.render(adegan, kamera); renderer.setScissorTest(false);
      const gl = renderer.getContext(), px = new Uint8Array(4), lama = []; for (let i = 0; i < 4; i++) { const t = performance.now(); gambar(r); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); lama.push(performance.now() - t); }
      const cepat = Math.min(...lama.slice(1)); mutu = cepat > 24 ? 0.65 : cepat > 12 ? 0.8 : 1; this.cepat = cepat; this.ukuran();
      coba.removeFromParent();
      [rig.visible, tut.visible, ruang.jala.visible, papan.visible] = lihat;
    },
    suasana({ d, muncul, arus, aliran, tutor, dt = 0, langsung = true, bayang: segarBayang = true }) {
      dariAtas = d > 0.9; denah = d; tampilArus = arus; alir = aliran; rig.visible = !tutor; garisPlafon.visible = !tutor; tut.visible = tutor; tut.position.set(0, H, 0);
      ruang.seragam.uMuncul.value = muncul * (1 - halus((d - 0.8) / 0.16)); ruang.jala.visible = !tutor && ruang.seragam.uMuncul.value > 0.002; // tampak atas: isi ruang tidak digambar
      const o = tutor ? 0 : muncul * halus((kamera.position.y - H - 0.02) / 0.3) * (d > 0.02 ? 1 : 0); B.plester.opacity = B.tembok.opacity = o; papan.visible = o > 0.002; bayangTepi.visible = o > 0.002 && d > 0.02; bayangTepi.material.opacity = o; papanDinding.visible = o > 0.002 && !!data?.g.dinding;
      const atas = !tutor && o > 0.002; utama.position.set(-3, H + (atas ? 7 : 1.5), atas ? -3.4 : 5); utama.target.position.set(0, H, 0); bawah.position.set(2.5, H - 4, 2.5); bawah.target.position.set(0, H, 0); bawah.intensity = atas ? 0 : 1.1;
      const lompat = langsung || Math.abs(d - dLalu) > 1e-4; dLalu = d; ruang.suasana(d); letak(dt, lompat);
      renderer.shadowMap.needsUpdate = !ringan && ((atas && (segarBayang || bergerak || lompat)) || tutor || tutorLalu !== tutor); if (atas || tutor) tutorLalu = tutor;
    },
    saklar(v) { if (nyala !== v) { nyala = v; if (data) terangkan(false); } }, siang(v) { ruang.siang(v ? 1 : 0); if (data) terangkan(false); },
    pilih(id) { pilihan = id; if (data) terangkan(true); },
    bayangan(tipe, x) { // lampu contoh yang mengikuti jari sebelum dilepas
      if (!tipe) { if (bayang) buang(bayang.o); bayang = null; return; }
      if (bayang?.o.userData.tipe !== tipe) { if (bayang) buang(bayang.o); const o = buatLampu(tipe); o.userData.badan.forEach((q) => { q.material = B.pilih; }); hidupkan(o, true); kelIsi.add(o); bayang = { o }; }
      bayang.x = x;
    },
    warna(a, b) { B.tandaPsu.color.set(a); B.pilih.emissive.set(a); B.arus[0].color.set(a); B.arus[1].color.set(b); },
    /** Foto kecil tiap lampu dari model yang sama, untuk tombol pilihan. Dipanggil sekali sebelum gambar pertama. */
    foto(p, t) {
      const layar = new THREE.Scene(), k = new THREE.PerspectiveCamera(20, p / t, 0.01, 10), hasil = {}; layar.environment = adegan.environment; layar.environmentIntensity = 0.8;
      const a = new THREE.DirectionalLight(0xfff1e0, 6), b = new THREE.DirectionalLight(0xdfe6f0, 4); a.position.set(-2, 4, 1.2); b.position.set(4, 1.5, -1.5); layar.add(a, b);
      const rasio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(p * 2, t * 2, false);
      for (const tipe of Object.keys(LAMPU)) {
        const o = buatLampu(tipe), j = LAMPU[tipe].jenis, u = o.userData; hidupkan(o, true); u.pendar.visible = false; o.rotation.x = Math.PI; if (j === 'spot') { u.kepala.rotation.order = 'ZXY'; u.kepala.rotation.x = -0.75; u.kepala.rotation.z = -0.5; } if (j === 'folding') u.kepala.rotation.x = -0.2;
        const w = new THREE.Group(); w.add(o); layar.add(w); w.updateMatrixWorld(true);
        const kotakB = new THREE.Box3(); u.badan.forEach((m) => kotakB.expandByObject(m)); const c = kotakB.getCenter(new THREE.Vector3()), arah = new THREE.Vector3(j === 'spot' ? 0.25 : j === 'folding' ? 0.62 : 1.25, j === 'folding' || j === 'spot' ? -0.55 : -0.95, 1).normalize();
        k.position.copy(c).addScaledVector(arah, 1); k.lookAt(c); k.updateMatrixWorld(); let x = 0, y = 0;
        const v = new THREE.Vector3(); u.badan.forEach((m) => { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i += 7) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).applyMatrix4(k.matrixWorldInverse); x = Math.max(x, Math.abs(v.x / v.z)); y = Math.max(y, Math.abs(v.y / v.z)); } });
        k.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(y, x / k.aspect) * 1.1)); k.updateProjectionMatrix(); renderer.render(layar, k); hasil[tipe] = kanvas.toDataURL('image/png'); w.removeFromParent(); u.pendar.material.dispose();
      }
      renderer.setPixelRatio(rasio); return hasil;
    },
    /** Hanya di dalam bingkai r; sisanya bersih, jadi panel dan panggung tidak pernah bercampur. */
    gambar,
    get L() { return L; }, get W() { return W; }, get H() { return H; }, info: renderer.info,
  };
}
