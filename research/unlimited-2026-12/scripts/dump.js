// Load pages in Chrome (JS-rendered) and save visible text. Usage: node dump.js name url [name url ...]
const puppeteer = require('/Users/guillermooliver/Projects/CC - Algarve Golf Map/web/node_modules/puppeteer');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i += 2) {
    const p = await b.newPage(); await p.setViewport({ width: 1300, height: 900 });
    try { await p.goto(a[i + 1], { waitUntil: 'networkidle2', timeout: 60000 }); } catch (e) { console.log('timeout', a[i]); }
    await new Promise(r => setTimeout(r, 4000));
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 250)); } });
    const t = await p.evaluate(() => document.body.innerText);
    const links = await p.evaluate(() => [...document.querySelectorAll('a')].map(x => (x.innerText || '').trim().slice(0, 80) + ' | ' + x.href).filter(s => /offer|pack|golf|unlimit|promo|oferta/i.test(s)));
    fs.writeFileSync(path.join(__dirname, '../sources', a[i] + '.txt'), t + '\n\n=== LINKS ===\n' + [...new Set(links)].join('\n'));
    console.log(a[i], t.length); await p.close();
  }
  await b.close();
})();
