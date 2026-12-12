import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const FILES = ['idle', 'idle aiming', 'idle crouching', 'idle crouching aiming', 'run forward', 'walk forward', 'walk crouching forward'];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:8481/rt.html', { waitUntil: 'commit' }); await p.waitForFunction(() => window.__ready, null, { timeout: 120000, polling: 500 });
await p.addScriptTag({ content: fs.readFileSync('retarget.js', 'utf8') });
fs.mkdirSync('/home/claude/dead-mans-hand/assets/anim', { recursive: true });
for (const c of process.argv.slice(2)) {
  const js = await p.evaluate(([g, F]) => retarget(g, F), [c + '.glb', FILES]);
  const out = `/home/claude/dead-mans-hand/assets/anim/${c}_rifle.json`; fs.writeFileSync(out, JSON.stringify(js));
  console.log(c, js.clips.map(x => x.name).join(', '), (fs.statSync(out).size / 1024 | 0) + 'KB');
}
await b.close();
