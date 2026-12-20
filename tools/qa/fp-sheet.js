// Dead Man's Hand (first-person overhaul): contact sheet of the style frame as it plays.
// Open proto/?demo&mute&manual, then:  await (await import('/tools/qa/fp-sheet.js')).sheet({ seconds: 8, every: 20, cols: 4 })
// Steps the game at 1/60 s (real speed), copies the 3D canvas plus the ring overlay every `every` frames, writes the time on
// each cell and shows the sheet over the page for a screenshot. frames(n) returns JPEG data URLs for making a clip.
export async function sheet({ seconds = 8, every = 20, cols = 4, w = 400 } = {}) {
  const D = window.__dm, gl = document.getElementById('c'), rings = document.getElementById('rings');
  const frames = Math.round(seconds * 60), n = Math.ceil(frames / every), rows = Math.ceil(n / cols), h = Math.round(w * gl.height / gl.width);
  const c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h; const x = c.getContext('2d'); x.font = 'bold 13px sans-serif';
  let k = 0;
  for (let f = 0; f < frames; f++) {
    D.tick(1 / 60);
    if (f % every === 0) {
      D.render(); const cx = (k % cols) * w, cy = Math.floor(k / cols) * h;
      x.drawImage(gl, cx, cy, w, h); x.drawImage(rings, cx, cy, w, h);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(cx, cy, 150, 18); x.fillStyle = '#ffd34d';
      x.fillText(`${D.game.areaT.toFixed(2)}s  score ${D.game.score}`, cx + 4, cy + 13); k++;
    }
    if (f % 4 === 0) await new Promise(r => setTimeout(r, 0));
  }
  document.getElementById('__sheet')?.remove();
  const img = document.createElement('img'); img.id = '__sheet'; img.src = c.toDataURL('image/jpeg', 0.85);
  img.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:99999;background:#000';
  document.body.appendChild(img);
  return { cells: k, log: D.game.log };
}
export function remove() { document.getElementById('__sheet')?.remove(); }
// Render `count` frames at 1/60 s each and return them as JPEG data URLs (3D canvas, rings and HUD text are composited by the caller's screenshot instead)
export async function frames(count, scale = 1) {
  const D = window.__dm, gl = document.getElementById('c'), rings = document.getElementById('rings');
  const c = document.createElement('canvas'); c.width = gl.width * scale; c.height = gl.height * scale; const x = c.getContext('2d'); const out = [];
  for (let f = 0; f < count; f++) { D.tick(1 / 60); D.render(); x.drawImage(gl, 0, 0, c.width, c.height); x.drawImage(rings, 0, 0, c.width, c.height); out.push(c.toDataURL('image/jpeg', 0.82)); if (f % 4 === 0) await new Promise(r => setTimeout(r, 0)); }
  return out;
}
