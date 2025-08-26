#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function readFileSafe(p) {
  try { return fs.readFileSync(p); } catch (e) { return null; }
}

function main() {
  const base = process.cwd();
  const dirTs = path.resolve(base, 'test-results', 'exports-ts');
  const dirPy = path.resolve(base, 'test-results', 'exports-py');
  const files = [
    'export-4L-6L.html',
    'copy-a.txt',
    'copy-b.txt',
    'copy-c.tsv',
  ];
  let failed = false;
  for (const f of files) {
    const a = readFileSafe(path.join(dirTs, f));
    const b = readFileSafe(path.join(dirPy, f));
    if (!a || !b) {
      console.error(`[COMPARE] Missing file: ${!a ? path.join(dirTs, f) : ''} ${!b ? path.join(dirPy, f) : ''}`);
      failed = true;
      continue;
    }
    if (a.length !== b.length || !a.equals(b)) {
      console.error(`[COMPARE] Mismatch: ${f} (size ts=${a.length}, py=${b.length})`);
      failed = true;
    } else {
      console.log(`[COMPARE] OK: ${f}`);
    }
  }
  if (failed) {
    console.error('[COMPARE] Exports differ between ts and py modes.');
    process.exit(1);
  }
  console.log('[COMPARE] All files identical.');
}

main();

