// Weekly regression for pop-up closing scripts.
// For each domain: open the page, check the pop-up is visible, run the script,
// check the pop-up is gone. Writes report/index.html and report/summary.md.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const domains = JSON.parse(await readFile(path.join(dir, 'domains.json'), 'utf8'));
const outDir = path.join(dir, 'report');
await mkdir(outDir, { recursive: true });

const anyVisible = async (page, selectors) => {
  for (const s of selectors) {
    if (await page.locator(s).first().isVisible().catch(() => false)) return true;
  }
  return false;
};

const browser = await chromium.launch();
const results = [];

for (const d of domains) {
  const context = await browser.newContext({ locale: 'en-GB', viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  // GitHub runners are in the US, where OneTrust may show no banner.
  // Mock OneTrust geolocation so the page behaves as for a visitor from the EU (Poland).
  let geoHits = 0;
  await page.route('**/geolocation.onetrust.com/**', route => { geoHits++; return route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'jsonFeed({"country":"PL","state":"","stateName":"","continent":"EU"});',
  }); });
  const r = { ...d, status: 'ERROR', note: '', shot: `${d.domain}.png` };
  try {
    await page.goto(d.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(6000);
    const before = await anyVisible(page, d.detect);
    const diag = await page.evaluate(() => ({
      title: document.title.slice(0, 60),
      sdk: !!document.querySelector('#onetrust-consent-sdk'),
      banner: !!document.querySelector('#onetrust-banner-sdk'),
      oneTrust: typeof window.OneTrust,
      consent: (document.cookie.match(/OptanonAlertBoxClosed/) || []).length > 0,
    })).catch(e => ({ error: String(e) }));
    console.log(`  diag ${d.domain}: ${JSON.stringify(diag)} geoMocked=${geoHits}`);
    if (!before) {
      r.status = 'SKIP';
      r.note = 'Pop-up not shown (region or page change) - script not checked';
    } else {
      const code = await readFile(path.join(dir, d.script), 'utf8');
      await page.evaluate(code);
      await page.waitForTimeout(3000);
      const after = await anyVisible(page, d.detect);
      r.status = after ? 'FAIL' : 'PASS';
      r.note = after ? 'Pop-up still visible after the script - regenerate with AI' : 'Pop-up closed by the script';
    }
    await page.screenshot({ path: path.join(outDir, r.shot) });
  } catch (e) {
    r.note = String(e.message || e).split('\n')[0].slice(0, 200);
  }
  results.push(r);
  await context.close();
  console.log(`${r.status.padEnd(5)} ${d.domain} - ${r.note}`);
}
await browser.close();

const when = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
const icon = { PASS: '✅', FAIL: '❌', SKIP: '⚪', ERROR: '⚠️' };
const color = { PASS: '#D6E6D2', FAIL: '#EFD3D3', SKIP: '#ECECEC', ERROR: '#F2E6BF' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const md = [
  '### Pop-up scripts regression',
  `Run: ${when}`,
  '',
  '| Domain | Pop-up | Script | Status | Note |',
  '|---|---|---|---|---|',
  ...results.map(r => `| ${r.domain} | ${r.popup} | \`${r.script}\` | ${icon[r.status]} ${r.status} | ${r.note} |`),
].join('\n');
await writeFile(path.join(outDir, 'summary.md'), md + '\n');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Pop-up scripts regression</title>
<style>body{font-family:Arial,sans-serif;margin:32px;color:#17233A;background:#F7F5F0}table{border-collapse:collapse;width:100%}
th,td{padding:10px 12px;border-bottom:1px solid #D9D4C7;text-align:left;vertical-align:top}th{background:#E7E2D6}
img{width:320px;border:1px solid #D9D4C7}</style></head><body>
<h1>Pop-up scripts regression</h1><p>Run: ${when}</p>
<table><tr><th>Domain</th><th>Pop-up</th><th>Script</th><th>Status</th><th>Note</th><th>After</th></tr>
${results.map(r => `<tr><td>${esc(r.domain)}</td><td>${esc(r.popup)}</td><td>${esc(r.script)}</td>
<td style="background:${color[r.status]}"><b>${r.status}</b></td><td>${esc(r.note)}</td>
<td><img src="${esc(r.shot)}" alt="${esc(r.domain)} after the run"></td></tr>`).join('')}
</table></body></html>`;
await writeFile(path.join(outDir, 'index.html'), html);

if (results.some(r => r.status === 'FAIL')) process.exitCode = 1;
