import { THREE, mulai, lerp, clamp, smooth, antara, rp, LAMPU, garisUkur, tulis, taruhTag, layar } from '../gulir.js';

const PLAFON = 2.8;
const BAWAH_GANTUNG = 1.95;
const URUT_JENIS = { gantung: 0, dinding: 1, lantai: 2 };
const URUT_SERI = { AETHER: 0, VOID: 1, OZ: 2 };
const kunciKelompok = (b) => b.jenis + (b.jenis === 'lantai' ? '' : '-' + b.seri.toLowerCase());

const induk = new Map();
LAMPU.forEach((b) => { if (!induk.has(b.induk)) induk.set(b.induk, b); });
const deret = [...induk.values()].sort((a, b) => URUT_JENIS[a.jenis] - URUT_JENIS[b.jenis] || URUT_SERI[a.seri] - URUT_SERI[b.seri] || a.harga - b.harga);

const CADANGAN = { gantung: 40, dinding: 12, lantai: 30 };
let x = 0, lalu = null;
const letak = deret.map((b) => {
  const k = kunciKelompok(b);
  if (lalu && k !== lalu) x += 1.3;
  lalu = k;
  const w = Math.max((b.w || CADANGAN[b.jenis]) / 100, 0.3);
  const cx = x + w / 2;
  x += w + 0.65;
  return { b, k, x: cx };
});
const X0 = letak[0].x, X1 = letak[letak.length - 1].x;
const ORANG_X = X0 - 1.5;
const rentang = {};
letak.forEach((l) => { (rentang[l.k] ||= []).push(l.x); });
const singgah = (xs, p) => { if (xs.length < 2) return xs[0]; const f = clamp(p) * (xs.length - 1); const i = Math.min(Math.floor(f), xs.length - 2); return lerp(xs[i], xs[i + 1], smooth((f - i - 0.3) / 0.4)); };


const BASE = { tx: ORANG_X + 1.4, ty: 1.4, tz: 0.55, jarak: 5.4, putar: -8, angguk: 4, fov: 32, ox: 0, oy: 0.1, pj: 1.45, terang: 0.38, fokus: 0, jejak: 0 };
const SCENES = {
  hero: (p) => ({ putar: lerp(-14, -4, p), tx: layar.tegak ? lerp(ORANG_X + 0.5, ORANG_X + 0.9, p) : lerp(ORANG_X + 1.1, ORANG_X + 1.6, p) }),
  semua: (p) => ({ tx: lerp(X1, X0 + 3, antara(p, 0.08, 0.96)), jarak: lerp(5.0, 10, antara(p, 0, 0.25)), putar: lerp(0, -6, p), angguk: lerp(3, 6, p), jejak: 1, terang: lerp(0.3, 0.18, p) }),
  pesan: () => ({ tx: X0 + 3, jarak: 10, putar: -6, angguk: 6, jejak: 1, terang: 0.18 }),
};
Object.entries(rentang).forEach(([k, xs]) => {
  SCENES[k] = (p) => ({ tx: singgah(xs, antara(p, 0.04, 0.96)), fokus: 1, putar: lerp(-5, 5, p), jarak: 5.0, angguk: 3, terang: 0.3 });
});

mulai({
  BASE, SCENES,
  siapkan(ctx) {
    const { scene, bahan } = ctx;
    const panjang = X1 - ORANG_X + 12;
    const tengah = (X1 + ORANG_X) / 2;
    const bidang = (w, h, m, px, py, pz, rx = 0) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(px, py, pz); b.rotation.x = rx; scene.add(b); return b; };
    bidang(panjang, PLAFON, bahan.dinding, tengah, PLAFON / 2, 0);
    bidang(panjang, 14, bahan.lantai, tengah, 0, 7, -Math.PI / 2);
    bidang(panjang, 14, bahan.dinding, tengah, PLAFON, 7, Math.PI / 2);
    ctx.orang(ORANG_X, 0.6);

    const lampu = letak.map((l) => {
      const L = ctx.buatLampu(l.b, { plafon: PLAFON });
      if (l.b.jenis === 'gantung') {
        L.grup.position.set(l.x, PLAFON, 0.7);
        L.setKabel(Math.max(0.08, PLAFON - BAWAH_GANTUNG - L.h));
      } else if (l.b.jenis === 'dinding') {
        L.grup.position.set(l.x, 1.55, 0);
        L.setIsi(1);
      } else {
        L.grup.position.set(l.x, 0, 0.55);
      }
      return { ...l, L, u: (l.x - X0) / (X1 - X0 || 1) };
    });

    const dimA = document.querySelector('[data-dim-a]'), dimAL = document.querySelector('[data-dim-a-label]');
    const dimB = document.querySelector('[data-dim-b]'), dimBL = document.querySelector('[data-dim-b-label]');
    const tags = document.querySelector('[data-tags]');
    const tagNama = document.createElement('div');
    tagNama.className = 'tag';
    tags.append(tagNama);
    const tagOrang = document.createElement('div');
    tagOrang.className = 'tag';
    tagOrang.innerHTML = '<b>Orang</b><span>170 cm</span>';
    tags.append(tagOrang);
    const v = new THREE.Vector3();
    const titik = (a, b, c) => ctx.proyek(v.set(a, b, c));
    let fokusLalu = null;
    const bacaan = [...document.querySelectorAll('.baca')];

    const isiBaca = (b) => bacaan.forEach((el) => {
      tulis(el.querySelector('[data-baca-nama]'), b.nama + (b.varian ? ', ' + b.varian : ''));
      tulis(el.querySelector('[data-baca-uk]'), b.uk || 'Ukuran belum tercatat');
      tulis(el.querySelector('[data-baca-harga]'), rp(b.harga));
    });
    const cm = (m) => Math.round(m * 100) + ' cm';

    return {
      terapkan(s) {
        const kameraX = s.tx;
        let dekat = null, jarakDekat = 9;
        lampu.forEach((l) => {
          const dx = Math.abs(l.x - kameraX);
          if (dx < jarakDekat) { jarakDekat = dx; dekat = l; }
          const sorot = smooth(clamp(1 - dx / 0.9)) * s.fokus;
          const jejak = smooth(clamp((l.x - kameraX + 1.2) / 1.6)) * s.jejak;
          l.L.nyala(Math.max(0.05, sorot, jejak));
        });
        const ada = s.fokus > 0.5 && dekat && jarakDekat < 0.6;
        if (ada && dekat !== fokusLalu) {
          fokusLalu = dekat;
          isiBaca(dekat.b);
          tagNama.innerHTML = '<b>' + dekat.b.nama.replace(/^(AETHER|VOID|OZ) /, '') + '</b><span>' + rp(dekat.b.harga) + '</span>';
          tagNama._w = 0;
        }
        tagNama.classList.toggle('is-on', !!ada);
        [dimA, dimAL, dimB, dimBL].forEach((e) => e.classList.toggle('is-on', !!ada));
        if (ada) {
          const { L, b } = dekat;
          const kira = b.pasti && b.w ? '' : ' (dikira)';
          const gx = dekat.x;
          let atas, bawah, gz, labelY;
          if (b.jenis === 'gantung') { bawah = BAWAH_GANTUNG; atas = bawah + L.h; gz = 0.7; labelY = bawah - 0.1; }
          else if (b.jenis === 'dinding') { atas = 1.55 + L.h / 2; bawah = 1.55 - L.h / 2; gz = 0.02; labelY = bawah - 0.08; }
          else { atas = L.h; bawah = 0; gz = 0.55; labelY = atas + 0.12; }
          garisUkur(dimA, dimAL, titik(gx - L.w / 2, atas + 0.04, gz), titik(gx + L.w / 2, atas + 0.04, gz), -14);
          tulis(dimAL, b.w ? cm(L.w) + kira : 'ukuran belum tercatat');
          const tinggiOn = b.w && L.h >= 0.12;
          dimB.classList.toggle('is-on', !!tinggiOn); dimBL.classList.toggle('is-on', !!tinggiOn);
          if (tinggiOn) { garisUkur(dimB, dimBL, titik(gx + L.w / 2 + 0.06, atas, gz), titik(gx + L.w / 2 + 0.06, bawah, gz), -24); tulis(dimBL, cm(L.h) + kira); }
          const [tx, ty] = titik(gx, labelY, gz);
          taruhTag(tagNama, tx, ty, b.jenis === 'lantai');
        }
        const [ox, oy, depan] = titik(ORANG_X, 1.86, 0.6);
        tagOrang.classList.toggle('is-on', taruhTag(tagOrang, ox, oy) && depan && s.fokus < 0.5 && s.bagian === 0);
      },
    };
  },
});
