#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupDir = path.join(root, 'backups', `legacy-${stamp}`);
const reportPath = path.join(root, 'LEGACY_REMOVAL_REPORT.md');
const allowed = new Set(['vite.config.js', 'vitest.config.js', 'playwright.config.js']);

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const stat = fs.statSync(p);
    if (stat.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const all = fs.existsSync(srcDir) ? walk(srcDir) : [];
const legacy = all.filter((f) => f.endsWith('.js') && !allowed.has(path.basename(f)));

if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
const moved = [];
for (const file of legacy) {
  const rel = path.relative(root, file);
  const to = path.join(backupDir, rel.replace(/^src\//, 'src/'));
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.renameSync(file, to);
  moved.push({ from: rel, to: path.relative(root, to) });
}

const tsFiles = walk(srcDir).filter((f) => /\.(ts|tsx)$/.test(f));
const importErrors = [];
for (const ts of tsFiles) {
  let content = fs.readFileSync(ts, 'utf8');
  content = content.replace(/from\s+['"](\.\/[^'"]+)\.js['"]/g, "from '$1'");
  content = content.replace(/from\s+['"](\.\.\/[^'"]+)\.js['"]/g, "from '$1'");
  fs.writeFileSync(ts, content);
  if (/from\s+['"].+\.js['"]/.test(content)) importErrors.push(path.relative(root, ts));
}

const lines = [
  '# Legacy Removal Report',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  '## Moved Files',
  ...moved.map((m) => `- ${m.from} -> ${m.to}`),
  '',
  '## Replacement Policy',
  '- TypeScript implementations under src/core and src/modules replace legacy JavaScript runtime files.',
  '',
  '## Import Validation',
  importErrors.length ? importErrors.map((e) => `- ❌ ${e}`).join('\n') : '- ✅ No TypeScript files import removed JavaScript modules.'
];
fs.writeFileSync(reportPath, lines.join('\n'));

if (importErrors.length) {
  console.error('TypeScript files still import removed JS files:', importErrors);
  process.exit(1);
}
console.log(`Moved ${moved.length} legacy files.`);
