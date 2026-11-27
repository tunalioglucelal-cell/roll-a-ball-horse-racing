/* resources/ altındaki kaynak görselleri, oyunun kendi at çizim kodunu kullanarak üretir (Playwright gerekir).
   İsterseniz bu PNG'leri kendi tasarımınızla değiştirip yalnız "npx @capacitor/assets generate --android" çalıştırın. */
import { createRequire } from 'node:module';
// Playwright yerel kurulu değilse NODE_PATH içindekini kullan (isteğe bağlı geliştirme aracı)
const req = createRequire(import.meta.url);
const { chromium } = req(req.resolve('playwright', { paths: [process.cwd(), ...(process.env.NODE_PATH || '').split(':').filter(Boolean)] }));
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
const pick = name => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } };
const lib = ['shade', 'rr', 'line', 'drawLeg', 'drawHorse'].map(pick).join('\n');
const b = await chromium.launch(); const p = await b.newPage();
await p.setContent('<canvas id=c></canvas>');
async function render(kind, size) {
  return p.evaluate(([lib, kind, size]) => {
    const TAU = Math.PI * 2, G = { t: 0.2 }; eval(lib);
    const c = document.getElementById('c'); c.width = c.height = size; const x = c.getContext('2d'); x.clearRect(0, 0, size, size);
    const S = size / 1024;
    if (kind !== 'foreground') {
      const g = x.createRadialGradient(size / 2, size * 0.35, 0, size / 2, size / 2, size * 0.75);
      g.addColorStop(0, '#5a3015'); g.addColorStop(1, '#140b05'); x.fillStyle = g; x.fillRect(0, 0, size, size);
      if (kind === 'background') return c.toDataURL('image/png');
    }
    const cx = size / 2, cy = size / 2;
    // yeşil zemin + neon halka
    x.save(); x.translate(cx, cy); x.scale(S, S);
    const sky = x.createLinearGradient(0, -330, 0, 330); sky.addColorStop(0, '#8fc0e6'); sky.addColorStop(0.62, '#efe3c6'); sky.addColorStop(0.63, '#2fae4a'); sky.addColorStop(1, '#1f8a3a');
    x.fillStyle = sky; x.beginPath(); x.arc(0, 0, 330, 0, TAU); x.fill();
    x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(0, 200, 260, 40, 0, 0, TAU); x.fill();
    x.strokeStyle = '#ff86c6'; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 330, 0, TAU); x.stroke();
    // top
    const bx = 150, by = 120, br = 95;
    const bg = x.createRadialGradient(bx - 35, by - 40, 10, bx, by, br); bg.addColorStop(0, '#ff9a9a'); bg.addColorStop(0.45, '#e01f2f'); bg.addColorStop(1, '#7a0a14');
    x.fillStyle = bg; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(bx - 32, by - 36, 18, 0, TAU); x.fill();
    x.restore();
    // at + jokey (oyunun çizimi)
    const R = { phase: 1.1, gallop: 1, coat: '#6b3a1e', mane: '#1f120a', silk: '#ffd23d', cap: '#e8172c', cloth: '#e8172c', player: true, flash: 0, lane: 5 };
    drawHorse(x, R, cx - 70 * S, cy - 10 * S, 7.2 * S);
    return c.toDataURL('image/png');
  }, [lib, kind, size]);
}
fs.mkdirSync(new URL('../resources/', import.meta.url), { recursive: true });
const save = async (file, kind, size) => fs.writeFileSync(new URL('../resources/' + file, import.meta.url), Buffer.from((await render(kind, size)).split(',')[1], 'base64'));
await save('icon-only.png', 'full', 1024);
await save('icon-foreground.png', 'foreground', 1024);
await save('icon-background.png', 'background', 1024);
// açılış ekranı: koyu zemin + ortada simge
const icon = await render('full', 700);
await p.setContent(`<canvas id=s width=2732 height=2732></canvas><img id=i src="${icon}">`);
for (const name of ['splash.png', 'splash-dark.png']) {
  const data = await p.evaluate(() => new Promise(r => { const i = document.getElementById('i'); const go = () => { const c = document.getElementById('s'), x = c.getContext('2d'); x.fillStyle = '#140b05'; x.fillRect(0, 0, 2732, 2732); x.beginPath(); x.arc(1366, 1366, 330, 0, Math.PI * 2); x.save(); x.clip(); x.drawImage(i, 1016, 1016, 700, 700); x.restore(); r(c.toDataURL('image/png')); }; i.complete ? go() : (i.onload = go); }));
  fs.writeFileSync(new URL('../resources/' + name, import.meta.url), Buffer.from(data.split(',')[1], 'base64'));
}
await b.close(); console.log('✔ resources/ kaynak görselleri üretildi');
