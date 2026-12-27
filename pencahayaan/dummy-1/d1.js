import { THREE, mulai, lerp, clamp, smooth, antara, rp, cari, garisUkur, tulis, taruhTag, reduceMotion } from '../gulir.js';

const PLAFON = 2.8;
const BENTUK = ['sky-r150', 'sky-r100', 'sky-z1', 'sky-b83', 'sky-v3', 'sky-v1'];
const DIND = { x: -0.75, y: 1.5, z: -1.3 };
const LANT = { x: 1.0, z: -0.6 };
const ORANG_X = LANT.x - 0.95;

const BASE = { tx: 0, ty: 1.7, tz: 0, jarak: 5.6, putar: 0, angguk: 5, fov: 32, ox: 0.2, oy: 0.15, pj: 1.6, terang: 0.45,
  gantung: 1, bentuk: 0, kabel: 0.9, nyalaG: 1, dinding: 0, isiD: 0, nyalaD: 0, lantai: 0, nyalaL: 0, ukur: 0, orang: 0, garisK: 0 };
const SCENES = {
  hero: (p) => ({ putar: lerp(-16, 6, p), angguk: lerp(4, 8, p) }),
  bentuk: (p) => ({ bentuk: lerp(0, 5, smooth(clamp(p * 1.12 - 0.06))), putar: lerp(-22, 24, p), angguk: lerp(5, 14, p), jarak: 5.0, ty: 1.8 }),
  kabel: (p) => ({ bentuk: 5, kabel: lerp(0.3, 0.9, antara(p, 0.05, 0.85)), garisK: 1, putar: lerp(8, 14, p), angguk: 2, jarak: 3.9, ty: lerp(2.15, 1.95, p) }),
  dinding: (p) => ({ bentuk: 5, gantung: 0, nyalaG: 0, dinding: antara(p, 0, 0.45), isiD: antara(p, 0.35, 0.85), nyalaD: antara(p, 0.35, 0.6),
    tx: DIND.x, ty: 1.5, tz: DIND.z, jarak: 3.9, pj: 1.95, putar: lerp(22, -4, p), angguk: 2, terang: 0.3 }),
  lantai: (p) => ({ bentuk: 5, gantung: 0, nyalaG: 0, dinding: 1, isiD: 1, nyalaD: 0.4, lantai: antara(p, 0, 0.5), nyalaL: antara(p, 0.5, 0.8),
    tx: LANT.x, ty: 1.0, tz: LANT.z, jarak: 4.6, pj: 1.9, putar: lerp(-14, -4, p), angguk: 6, terang: 0.3 }),
  ukur: (p) => ({ bentuk: 5, gantung: 0, nyalaG: 0, dinding: 1, isiD: 1, nyalaD: 0.4, lantai: 1, nyalaL: 1, ukur: antara(p, 0.12, 0.4), orang: antara(p, 0, 0.35),
    tx: LANT.x - 0.45, ty: 1.0, tz: LANT.z, jarak: 5.0, pj: 2.15, putar: lerp(-2, 4, p), angguk: 3, terang: 0.35 }),
  pesan: () => ({ bentuk: 5, gantung: 1, nyalaG: 1, dinding: 1, isiD: 1, nyalaD: 1, lantai: 1, nyalaL: 1,
    tx: 0.15, ty: 1.45, tz: -0.5, jarak: 6.8, pj: 1.75, putar: -10, angguk: 7, terang: 0.22 }),
};

const kembali = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

mulai({
  BASE, SCENES,
  siapkan(ctx) {
    const { scene, bahan } = ctx;
    const lantai = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), bahan.lantai);
    const dinding = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), bahan.dinding);
    dinding.position.set(0, 6, DIND.z);
    scene.add(lantai, dinding);

    const gantung = BENTUK.map((id) => { const l = ctx.buatLampu(cari(id), { plafon: PLAFON }); l.grup.position.set(0, PLAFON, 0); return l; });
    const v1 = gantung[5];
    const r7 = ctx.buatLampu(cari('cloud-r7-170'));
    r7.grup.position.set(DIND.x, DIND.y, DIND.z);
    const x4 = ctx.buatLampu(cari('terra-x4'));
    x4.grup.position.set(LANT.x, 0, LANT.z);
    const orang = ctx.orang(ORANG_X, LANT.z);

    const baca = document.querySelector('.baca');
    const el = { nama: document.querySelector('[data-baca-nama]'), uk: document.querySelector('[data-baca-uk]'), harga: document.querySelector('[data-baca-harga]') };
    let tampil = -1;
    const isiBaca = (i) => {
      const b = cari(BENTUK[i]);
      tulis(el.nama, b.nama.replace('AETHER ', ''));
      tulis(el.uk, b.uk || 'Ukuran belum tercatat');
      tulis(el.harga, rp(b.harga));
    };
    isiBaca(0);

    const dimA = document.querySelector('[data-dim-a]'), dimAL = document.querySelector('[data-dim-a-label]');
    const dimB = document.querySelector('[data-dim-b]'), dimBL = document.querySelector('[data-dim-b-label]');
    const tags = document.querySelector('[data-tags]');
    const tagOrang = document.createElement('div');
    tagOrang.className = 'tag';
    tagOrang.innerHTML = '<b>Orang</b><span>170 cm</span>';
    tags.append(tagOrang);
    const v = new THREE.Vector3();
    const titik = (x, y, z) => ctx.proyek(v.set(x, y, z));
    let mulaiT = null;

    return {
      terapkan(s, t) {
        if (mulaiT === null) mulaiT = t;
        const intro = reduceMotion ? 1 : clamp((t - mulaiT - 0.25) / 1.5);
        const masuk = kembali(intro);
        const nyalaIntro = antara(intro, 0.65, 1);

        gantung.forEach((l, i) => {
          const k = smooth(clamp(1 - Math.abs(s.bentuk - i) * 2)) * s.gantung;
          l.grup.visible = k > 0.002;
          if (!l.grup.visible) return;
          if (l === v1) l.setKabel(s.kabel);
          const naik = (1 - k) * (l.kabel + l.h + 1.4) + (1 - masuk) * 1.8;
          l.grup.position.y = PLAFON + naik;
          l.grup.rotation.y = (s.bentuk - i) * 0.7;
          l.grup.rotation.z = reduceMotion ? 0 : Math.sin(t * 0.9 + i) * 0.012;
          l.nyala(Math.pow(k, 3) * s.nyalaG * nyalaIntro);
        });

        r7.grup.visible = s.dinding > 0.002;
        r7.grup.position.y = DIND.y + (1 - s.dinding) * 2.4;
        r7.setIsi(s.isiD);
        r7.nyala(s.nyalaD);

        x4.grup.visible = s.lantai > 0.002;
        x4.grup.position.y = -(1 - s.lantai) * (x4.h + 0.05);
        x4.nyala(s.nyalaL);

        orang.visible = s.orang > 0.01;
        orang.scale.y = Math.max(s.orang, 0.01);

        const i = clamp(Math.round(s.bentuk), 0, 5);
        if (i !== tampil) {
          tampil = i;
          baca?.classList.add('is-ganti');
          clearTimeout(baca?._t);
          if (baca) baca._t = setTimeout(() => { isiBaca(i); baca.classList.remove('is-ganti'); }, 140);
        }

        const kabelOn = s.garisK > 0.5 && s.dinding < 0.1;
        const ukurOn = s.ukur > 0.5;
        dimA.classList.toggle('is-on', kabelOn || ukurOn); dimAL.classList.toggle('is-on', kabelOn || ukurOn);
        dimB.classList.toggle('is-on', ukurOn); dimBL.classList.toggle('is-on', ukurOn);
        if (kabelOn) {
          garisUkur(dimA, dimAL, titik(0, PLAFON, 0), titik(0, PLAFON - v1.kabel, 0), -46);
          tulis(dimAL, 'Kabel ' + Math.round(v1.kabel * 100) + ' cm');
        } else if (s.ukur > 0.05) {
          const top = x4.h + 0.05;
          garisUkur(dimA, dimAL, titik(LANT.x - x4.w / 2, top, LANT.z), titik(LANT.x + x4.w / 2, top, LANT.z), -16);
          tulis(dimAL, Math.round(x4.w * 100) + ' cm');
          garisUkur(dimB, dimBL, titik(LANT.x + 0.3, x4.h, LANT.z), titik(LANT.x + 0.3, 0, LANT.z), -28);
          tulis(dimBL, Math.round(x4.h * 100) + ' cm');
        }
        const [ox, oy] = titik(ORANG_X, 1.86, LANT.z);
        tagOrang.classList.toggle('is-on', taruhTag(tagOrang, ox, oy) && s.orang > 0.6);
      },
    };
  },
});
