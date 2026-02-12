#!/usr/bin/env node
import fs from 'node:fs';

const routes = ['/#/', '/#/habits', '/#/money', '/#/wellness', '/#/settings'];

function parseRgb(v) {
  const m = String(v).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

const toLin = (v) => {
  const n = v / 255;
  return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
};

const contrast = (fg, bg) => {
  const L1 = 0.2126 * toLin(fg[0]) + 0.7152 * toLin(fg[1]) + 0.0722 * toLin(fg[2]);
  const L2 = 0.2126 * toLin(bg[0]) + 0.7152 * toLin(bg[1]) + 0.0722 * toLin(bg[2]);
  const [a, b] = [L1, L2].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

async function run() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.warn('⚠️ Playwright not available; skipping computed contrast scan.');
    return;
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const failures = [];

  for (const route of routes) {
    await page.goto(`http://localhost:4173${route}`);
    const entries = await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('*'));
      return all.map((el) => {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          selector: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : ''),
          color: cs.color,
          background: cs.backgroundColor,
          fontSize: Number.parseFloat(cs.fontSize || '16'),
          bold: Number.parseInt(cs.fontWeight || '400', 10) >= 700,
          visible: rect.width > 0 && rect.height > 0
        };
      }).filter((x) => x.visible);
    });

    for (const e of entries) {
      const fg = parseRgb(e.color);
      const bg = parseRgb(e.background);
      if (!fg || !bg) continue;
      const r = contrast(fg, bg);
      const isLarge = e.bold ? e.fontSize >= 18.66 : e.fontSize >= 24;
      const min = isLarge ? 3 : 4.5;
      if (r < min) failures.push({ route, selector: e.selector, ratio: r.toFixed(2), min });
    }
  }

  await browser.close();

  const report = `<!doctype html><html><body><h1>Contrast Report</h1><pre>${JSON.stringify(failures, null, 2)}</pre></body></html>`;
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync('test-results/contrast-report.html', report);

  if (failures.length) {
    console.error(`Contrast validation failed (${failures.length} elements)`);
    process.exit(1);
  }

  console.log('Contrast validation passed');
}

run();
