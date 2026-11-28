const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const OUT = process.argv[2];
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('rab_tutorial_done_v2', '1'); } catch (e) {} });
  const p = await ctx.newPage();
  await p.goto('file://' + path.resolve('/home/claude/src/roll-a-ball-android/web/index.html'));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: OUT + '/01-menu.png' });
  // best shot table
  const best = await p.evaluate(() => {
    const R = window.__rab, res = [];
    for (let a = -20; a <= 20; a += 0.5) for (let pw = 0.3; pw <= 1.0; pw += 0.01) { const s = R.simulateShot(a, pw, true); if (s.hit) res.push({ a, pw, pts: s.pts }); }
    return res;
  });
  console.log('hits', best.length, 'by pts', [1,2,3].map(k=>best.filter(r=>r.pts===k).length));
  await p.click('#startBtn');
  await p.waitForFunction(() => window.__rab.G.screen === 'racing', null, { timeout: 10000 });
  await p.waitForTimeout(300);
  // aiming screenshot: drag from ball up, hold
  const sw = await p.evaluate(() => window.__rab.swipeFor(6, 0.72));
  const box = await p.locator('#cv').boundingBox();
  await p.mouse.move(box.x + sw.sx, box.y + sw.sy); await p.mouse.down();
  for (let i = 1; i <= 10; i++) { await p.mouse.move(box.x + sw.sx + (sw.ex - sw.sx) * i / 10, box.y + sw.sy + (sw.ey - sw.sy) * i / 10); await p.waitForTimeout(30); }
  await p.waitForTimeout(250);
  await p.screenshot({ path: OUT + '/02-aim.png' });
  await p.mouse.up();
  // play with good shots; capture mid-race after a 3-pointer
  const threes = best.filter(r => r.pts === 3), twos = best.filter(r => r.pts === 2);
  let midShot = false;
  for (let i = 0; i < 400; i++) {
    const st = await p.evaluate(() => ({ s: window.__rab.G.screen, ready: window.__rab.G.ball && window.__rab.G.ball.state === 'ready' }));
    if (st.s !== 'racing') break;
    if (st.ready) {
      const pool = threes.length ? threes : twos;
      const pick = pool[Math.floor(pool.length / 2 + (Math.random() - 0.5) * Math.min(6, pool.length))];
      await p.evaluate(([a, pw]) => window.__rab.tryLaunch(a, pw), [pick.a, pick.pw]);
      if (!midShot && i >= 4) {
        // wait until capture then shoot screenshot
        for (let k = 0; k < 40; k++) { await p.waitForTimeout(50); const r = await p.evaluate(() => window.__rab.G.lastShot && window.__rab.G.lastShot.result); if (r) { if (r === 'hit' || r === true || (typeof r === 'object')) {} break; } }
        await p.waitForTimeout(120);
        const lr = await p.evaluate(() => JSON.stringify(window.__rab.G.lastShot));
        if (lr.includes('"hole":') && !lr.includes('"hole":-1')) { await p.screenshot({ path: OUT + '/03-race.png' }); midShot = true; console.log('mid', lr); }
      }
    }
    await p.waitForTimeout(150);
  }
  await p.waitForFunction(() => window.__rab.G.screen === 'finishing', null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(350);
  await p.screenshot({ path: OUT + '/05-finish.png' });
  await p.waitForFunction(() => window.__rab.G.screen === 'results', null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(900);
  const place = await p.evaluate(() => document.getElementById('rPlace').textContent);
  console.log('place', place);
  await p.screenshot({ path: OUT + '/04-result.png' });
  // finish moment: try another race to grab "finishing" screen
  await b.close();
})();
