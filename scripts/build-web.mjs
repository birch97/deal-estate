// Copies the game into www/ for the iOS app. The website serves the same files straight from the repo root.
import { cpSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const FILES = ['index.html', 'config.js', 'ads.js', 'net-relay.js', 'server-pick.js', 'net-cloud.js', 'matchmaker.js', 'social.js', 'engine.js', 'games.js', 'art.js', 'faces.js', 'gfx.js', 'kit.js', 'avatars.js', 'cosmetics.js', 'tables.js', 'dice.js', 'plates.js', 'moves.js', 'wear.js', 'cards.js', 'buildings.js', 'skylines.js', 'sounds.js', 'victories.js', 'victory.js', 'victory.css', 'loadout.js', 'scene.js', 'locker.js', 'locker.css', 'stats.js', 'profile.js', 'profile.css', 'app.js',
  'privacy.html', 'support.html', 'terms.html', 'legal.js', 'icon-180.png', 'icon-192.png', 'vendor'];
execFileSync(process.execPath, ['scripts/check-brand.mjs'], { stdio: 'inherit' });
// Apple guideline 1.2 needs published contact information and a working report route.
{
  const ctx = {}; new Function('window', readFileSync('config.js', 'utf8'))(ctx);
  const c = (ctx.DE_CONFIG && ctx.DE_CONFIG.contact) || {};
  if (!c.email) console.warn('\n*** WARNING: set contact.email in config.js before submitting to the App Store. ***\n' +
    '    Without it the Report buttons have nowhere to send reports.\n');
}
// --artifact: the claude.ai version. Pages there can't reach the game's server, so it plays through the page's own rooms.
const artifact = process.argv.includes('--artifact'), OUT = artifact ? 'www-artifact' : 'www';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const f of FILES) { if (!existsSync(f)) throw new Error('missing ' + f); cpSync(f, OUT + '/' + f, { recursive: true }); }
if (artifact) {
  const edit = (f, a, b) => { const s = readFileSync(OUT + '/' + f, 'utf8'); if (!a.test(s)) throw new Error('nothing to change in ' + f); writeFileSync(OUT + '/' + f, s.replace(a, b)); };
  edit('config.js', /server: 'https:[^']*'/, "server: ''");
  edit('config.js', /publicUrl: '[^']*'/, "publicUrl: ''");
  edit('index.html', /<script src="net-relay\.js[^\n]*\n/, '');
}
console.log(OUT + '/ ready (' + FILES.length + ' entries)');
