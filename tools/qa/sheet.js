// Dead Man's Hand: contact sheet of the game as it plays, for looking at motion (not just still frames).
// Run in the game page with the clock in manual mode:  await (await import('/tools/qa/sheet.js')).sheet(fn, { frames, every, cols })
// fn() starts the thing to watch (it may return a promise). The game steps at 1/60 s, real speed; every `every` frames the
// canvas is copied into a grid with the real time since start, the slow-motion factor and the camera beat written on it.
// The finished sheet is shown over the page (screenshot it), and remove() takes it away.
export async function sheet(fn, { frames = 180, every = 15, cols = 4, w = 320 } = {}) {
  const D = window.__dmh, src = document.querySelector('canvas');
  const n = Math.ceil(frames / every), rows = Math.ceil(n / cols), h = Math.round(w * src.height / src.width);
  const c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h;
  const x = c.getContext('2d'); x.font = 'bold 14px sans-serif';
  const p = fn(); let k = 0;
  for (let f = 0; f < frames; f++) {
    D.tick(1 / 60);
    if (f % every === 0) {
      D.render(); const cx = (k % cols) * w, cy = Math.floor(k / cols) * h;
      x.drawImage(src, cx, cy, w, h);
      const cs = D.camState();
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(cx, cy, w, 20); x.fillStyle = '#ffd34d';
      x.fillText(`${(f / 60).toFixed(2)}s  slow ${cs.slow}  ${cs.beat || '-'}`, cx + 4, cy + 15); k++;
    }
    if (f % 3 === 0) await new Promise(r => setTimeout(r, 0));
  }
  // keep the clock running until the action ends (waiting without ticking would never finish)
  let done = false; Promise.resolve(p).then(() => { done = true; }, () => { done = true; });
  for (let f = 0; f < 60 * 20 && !done; f++) { D.tick(1 / 60); if (f % 3 === 0) await new Promise(r => setTimeout(r, 0)); }
  remove(); const img = document.createElement('img'); img.id = '__sheet'; img.src = c.toDataURL('image/jpeg', 0.85);
  img.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:99999;background:#000';
  document.body.appendChild(img);
  return { frames, every, shots: k };
}
export function remove() { document.getElementById('__sheet')?.remove(); }
