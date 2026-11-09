import puppeteer from 'puppeteer-core';
const SIZES = { p: [390, 844], l: [844, 390], d: [1440, 900], t: [1024, 768] };
// usage: node shoot.mjs outdir "path|sizes|themes|full" ...
const [outdir, ...jobs] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
for (const job of jobs) {
  const [path, sizes = 'pd', themes = 'l', full = '1', action = ''] = job.split('|');
  for (const s of sizes) for (const th of themes) {
    const page = await browser.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message.slice(0, 200)));
    const [w, h] = SIZES[s];
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: s === 'p' || s === 'l', hasTouch: s === 'p' || s === 'l' });
    const theme = th === 'd' ? 'dark' : 'light';
    const sep = path.includes('?') ? '&' : '?';
    await page.goto(`http://127.0.0.1:5199${path}${sep}theme=${theme}`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 1800));
    if (action) { await page.evaluate(action); await new Promise((r) => setTimeout(r, 4000)); }
    const info = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      const over = [];
      if (document.documentElement.scrollWidth > W) {
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.right > W + 1 && r.width > 0) over.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} r=${Math.round(r.right)}`);
        }
      }
      return { sw: document.documentElement.scrollWidth, W, over: over.slice(0, 8) };
    });
    const name = `${outdir}/${path.replace(/[^a-z0-9]+/gi, '_') || 'home'}${action ? '_act' : ''}_${s}${th}.png`;
    await page.screenshot({ path: name, fullPage: full === '1' });
    console.log(name, info.sw > info.W ? `OVERFLOW ${info.sw}>${info.W} ${info.over.join(' ; ')}` : '', errs.length ? 'ERRS: ' + errs.join(' | ') : '');
    await page.close();
  }
}
await browser.close();
