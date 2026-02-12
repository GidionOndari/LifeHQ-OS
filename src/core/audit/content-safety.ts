#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const banned = ['relapse', 'failure', 'lost', 'broken', 'should', 'must', 'never'];
const suggestions: Record<string, string> = {
  relapse: 'pattern change',
  failure: 'data point',
  lost: 'paused',
  broken: 'interrupted',
  should: 'could',
  must: 'can',
  never: 'not yet'
};

function walk(dir: string, out: string[] = []): string[] {
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    const s = fs.statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|md)$/.test(p)) out.push(p);
  }
  return out;
}

const roots = ['src/modules','src/ui','src/components'];
const files = roots.flatMap((r)=>walk(path.join(process.cwd(), r)));
const findings: string[] = [];
for (const file of files) {
  const content = fs.readFileSync(file, 'utf8').toLowerCase();
  banned.forEach((word) => {
    if (content.includes(word)) findings.push(`${file}: ${word} -> ${suggestions[word]}`);
  });
}

if (findings.length) {
  console.error('Content safety violations:\n' + findings.join('\n'));
  process.exit(1);
}
console.log('Content safety audit passed');
