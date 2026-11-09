import puppeteer from 'puppeteer-core';
const [url, w, h, expr] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/chromium', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: +w, height: +h, isMobile: +w < 900, hasTouch: +w < 900 });
await p.goto('http://127.0.0.1:5199' + url, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 1000));
console.log(JSON.stringify(await p.evaluate(expr), null, 1)); await b.close();
