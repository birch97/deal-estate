// Fails if a third-party game trademark shows up anywhere in the project's own files.
// Run by `npm run build`, so an App Store build can't ship with one.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
// Spelled with character classes so this file doesn't match itself.
const BANNED = [/m[o0]n[o0]p[o0]l/i, /h[a]sbr[o0]/i, /parker\s*br[o0]thers/i];
const SKIP = new Set(['.git', 'node_modules', 'www', 'Pods', 'DerivedData', 'build', 'vendor']);
const TEXT = /\.(html|js|mjs|json|md|txt|css|svg|plist|xcprivacy|swift|pbxproj|storyboard|xml|yml|yaml)$/i;
const hits = [];
(function walk(dir) {
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n), s = statSync(p);
    if (s.isDirectory()) walk(p);
    else if (TEXT.test(n) || n === 'README') {
      const lines = readFileSync(p, 'utf8').split('\n');
      lines.forEach((l, i) => { if (BANNED.some(r => r.test(l))) hits.push(`${p}:${i + 1}: ${l.trim().slice(0, 120)}`); });
    }
  }
})('.');
if (hits.length) { console.error('Trademarked names found:\n' + hits.join('\n')); process.exit(1); }
console.log('Brand check passed: no trademarked game names in project files.');
