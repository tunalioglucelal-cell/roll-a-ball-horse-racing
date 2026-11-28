/* Play Store özellik grafiği (1024x500) — oyunun kendi at çizim kodunu kullanır (Playwright gerekir).
   Çıktı: store/feature-graphic-1024x500.png */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const req = createRequire(import.meta.url);
const { chromium } = req(req.resolve('playwright', { paths: [process.cwd(), ...(process.env.NODE_PATH || '').split(':').filter(Boolean)] }));
const src = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
const pick = name => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } };
const lib = ['shade', 'rr', 'line', 'drawLeg', 'drawHorse'].map(pick).join('\n');

const W = 1024, H = 500, SC = 2;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SC });
await p.setContent(`<!doctype html><html><head><style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#140b05}
  canvas{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
  .t{position:absolute;left:58px;top:0;height:${H}px;width:470px;display:flex;flex-direction:column;justify-content:center;
     font-family:Nunito,"Inter","Roboto",system-ui,sans-serif;font-weight:900;color:#fff6e3}
  .a{font-size:34px;color:#ff86c6;letter-spacing:.3em;text-shadow:0 0 16px rgba(255,79,163,.85)}
  .b{font-size:74px;line-height:.95;color:#ffd23d;margin-top:10px;text-shadow:0 4px 0 #8a4b00,0 0 28px rgba(255,210,61,.45)}
  .c{font-size:27px;font-weight:800;margin-top:22px;color:#fff6e3;opacity:.95}
</style></head><body><canvas id=c width=${W * SC} height=${H * SC}></canvas>
<div class=t><div class=a>ROLL A BALL</div><div class=b>HORSE<br>RACING</div><div class=c>Topu yuvarla, atını koştur!</div></div></body></html>`);
await p.evaluate(([lib, W, H, SC]) => {
  const TAU = Math.PI * 2, G = { t: 0.2 }; eval(lib);
  const c = document.getElementById('c'), x = c.getContext('2d'); x.scale(SC, SC);
  // zemin: koyu kahve, sağda sıcak ışık
  const g = x.createRadialGradient(720, 200, 20, 720, 250, 620); g.addColorStop(0, '#6a3816'); g.addColorStop(1, '#140b05');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // lunapark ampulleri (üst ve alt şerit)
  for (const y of [18, H - 18]) for (let i = 0; i < 40; i++) {
    const bx = 14 + i * 26, on = i % 2 === 0;
    x.fillStyle = on ? '#ffd23d' : '#ff86c6'; x.shadowColor = x.fillStyle; x.shadowBlur = 12;
    x.beginPath(); x.arc(bx, y, 5, 0, TAU); x.fill();
  }
  x.shadowBlur = 0;
  // pist sahnesi (sağ)
  x.save(); x.translate(745, 255);
  x.beginPath(); x.ellipse(0, 0, 255, 205, 0, 0, TAU); x.clip();
  const sky = x.createLinearGradient(0, -205, 0, 205); sky.addColorStop(0, '#8fc0e6'); sky.addColorStop(0.55, '#efe3c6'); sky.addColorStop(0.56, '#2fae4a'); sky.addColorStop(1, '#1f8a3a');
  x.fillStyle = sky; x.fillRect(-260, -210, 520, 420);
  // pist çizgileri
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3;
  for (const ly of [60, 120, 175]) { x.beginPath(); x.moveTo(-260, ly); x.lineTo(260, ly); x.stroke(); }
  x.restore();
  x.strokeStyle = '#ff86c6'; x.lineWidth = 9; x.shadowColor = '#ff4fa3'; x.shadowBlur = 18;
  x.beginPath(); x.ellipse(745, 255, 255, 205, 0, 0, TAU); x.stroke(); x.shadowBlur = 0;
  // at + jokey (oyuncu atı: altın forma)
  const R = { phase: 1.1, gallop: 1, coat: '#6b3a1e', mane: '#1f120a', silk: '#ffd23d', cap: '#e8172c', cloth: '#e8172c', player: true, flash: 0, lane: 5 };
  drawHorse(x, R, 700, 250, 4.6);
  // puan delikleri ve top
  const hole = (hx, hy, r, col, n) => {
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(hx, hy + 5, r * 1.15, r * 0.5, 0, 0, TAU); x.fill();
    x.fillStyle = col; x.beginPath(); x.ellipse(hx, hy, r, r * 0.42, 0, 0, TAU); x.fill();
    x.fillStyle = '#1a0d05'; x.beginPath(); x.ellipse(hx, hy + 2, r * 0.68, r * 0.27, 0, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.font = '900 ' + Math.round(r * 0.75) + 'px Nunito,Inter,sans-serif'; x.textAlign = 'center'; x.fillText(n, hx, hy - r * 0.55);
  };
  hole(595, 398, 32, '#e0ac10', '1'); hole(680, 408, 28, '#2a72e0', '2'); hole(758, 414, 24, '#e02a3c', '3');
  const bx = 880, by = 368, br = 44;
  const bg = x.createRadialGradient(bx - 16, by - 18, 4, bx, by, br); bg.addColorStop(0, '#ff9a9a'); bg.addColorStop(0.45, '#e01f2f'); bg.addColorStop(1, '#7a0a14');
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(bx + 6, by + br - 4, br * 0.9, 10, 0, 0, TAU); x.fill();
  x.fillStyle = bg; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(bx - 15, by - 17, 9, 0, TAU); x.fill();
}, [lib, W, H, SC]);
await p.evaluate(() => document.fonts.ready);
fs.mkdirSync(new URL('../store/', import.meta.url), { recursive: true });
const big = await p.screenshot({ type: 'png' });
fs.writeFileSync(new URL('../store/.fg-2x.png', import.meta.url), big);
await b.close(); console.log('✔ store/.fg-2x.png');
