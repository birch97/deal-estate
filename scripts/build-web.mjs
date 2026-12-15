// Copies the game into www/ for the iOS app. The website serves the same files straight from the repo root.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const FILES = ['index.html', 'config.js', 'ads.js', 'net-relay.js', 'matchmaker.js', 'engine.js', 'art.js', 'avatars.js', 'scene.js', 'app.js',
  'privacy.html', 'support.html', 'icon-180.png', 'icon-192.png', 'vendor'];
execFileSync(process.execPath, ['scripts/check-brand.mjs'], { stdio: 'inherit' });
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) { if (!existsSync(f)) throw new Error('missing ' + f); cpSync(f, 'www/' + f, { recursive: true }); }
console.log('www/ ready (' + FILES.length + ' entries)');
