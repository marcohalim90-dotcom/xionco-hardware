import { WA_NOMOR } from '../aset/katalog.js';

const form = document.querySelector('.tulis');
const teks = document.querySelector('.obrol__teks'), balon = document.querySelector('.obrol__balon');
const galat = document.querySelector('#galat-pesan');
const isi = () => {
  const d = new FormData(form);
  const topik = String(d.get('topik') || ''), pesan = String(d.get('pesan') || '').trim(), nama = String(d.get('nama') || '').trim();
  const buka = topik === 'Hal lain' ? 'Halo XIONCO Hardware, saya ingin bertanya.' : topik === 'Sampel' ? 'Halo XIONCO Hardware, saya ingin meminta sampel.' : `Halo XIONCO Hardware, saya ingin bertanya tentang ${topik.toLowerCase()}.`;
  return { pesan, teks: buka + (pesan ? `\n\n${pesan}` : '') + (nama ? `\n\nNama: ${nama}` : '') };
};
let topikLalu = '';
function segarkan() {
  const s = isi();
  teks.textContent = s.teks;
  const topik = new FormData(form).get('topik');
  if (topik !== topikLalu) { topikLalu = topik; balon.classList.remove('is-ubah'); void balon.offsetWidth; balon.classList.add('is-ubah'); }
  if (s.pesan) galat.textContent = '';
}
form.addEventListener('input', segarkan); form.addEventListener('change', segarkan);
const area = form.elements.pesan;
const tinggi = () => { area.style.height = 'auto'; area.style.height = `${Math.min(area.scrollHeight, 220)}px`; };
area.addEventListener('input', tinggi);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const s = isi();
  if (!s.pesan) { galat.textContent = 'Tulis dulu kebutuhan atau pertanyaan Anda.'; area.focus(); return; }
  const url = `https://wa.me/${WA_NOMOR}?text=${encodeURIComponent(s.teks)}`;
  form.dataset.url = url;
  if (!window.__ujiKirim) window.open(url, '_blank', 'noopener');
});
segarkan();

document.querySelectorAll('[data-salin]').forEach((t) => {
  let jeda;
  t.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(t.dataset.salin); } catch {
      const bantu = Object.assign(document.createElement('textarea'), { value: t.dataset.salin });
      document.body.append(bantu); bantu.select(); try { document.execCommand('copy'); } catch { /* biarkan */ } bantu.remove();
    }
    t.classList.add('is-salin'); clearTimeout(jeda); jeda = setTimeout(() => t.classList.remove('is-salin'), 1800);
  });
});
