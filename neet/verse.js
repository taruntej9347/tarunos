// A verse for each day. The same one all day, on every device. Your reflections and saved verses stay in your own database.
const MOODS = [['strong', 'Weak'], ['work', 'Lazy to work'], ['peace', 'Worried'], ['tired', 'Tired or low'], ['focus', 'Distracted'], ['thanks', 'Thankful'], ['hope', 'Losing hope'], ['wise', 'Need wisdom']];
const verseOn = (d = new Date()) => { const m = d.getMonth(), n = m === 1 ? Math.min(28, d.getDate()) : d.getDate(); return VERSES[Math.round((Date.UTC(2027, m, n) - Date.UTC(2027, 0, 1)) / 864e5)] };
const savedV = () => kv('verse-saved', []), noteV = d => kv('verse-notes-' + d.slice(0, 4), {})[d] || '';
const HEART = on => `<svg viewBox="0 0 24 24" width="22" height="22" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.800" aria-hidden="true"><path d="M12 20s-8-4.700-8-10.500A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 8 2.200C20 15.300 12 20 12 20z"/></svg>`;
const heartBtn = r => `<button class="v-heart" data-vsave="${esc(r)}" aria-pressed="${savedV().includes(r)}" aria-label="Save ${esc(r)}">${HEART(savedV().includes(r))}</button>`;
const dawnArt = `<svg class="v-art" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="v-sun"><stop offset="0" stop-color="#fff1c9"/><stop offset=".28" stop-color="#ffcf7a"/><stop offset="1" stop-color="#ff8b3d" stop-opacity="0"/></radialGradient><linearGradient id="v-h1" x2="0" y2="1"><stop stop-color="#a8420f"/><stop offset="1" stop-color="#5a1e08"/></linearGradient></defs><circle cx="735" cy="205" r="250" fill="url(#v-sun)" opacity=".8"/><circle cx="735" cy="205" r="42" fill="#fff1c9"/><path d="M0 240c120-50 230-40 340-12s220 20 330-14 160-22 230 0v90H0z" fill="url(#v-h1)"/><path d="M0 272c150-30 300-6 450 4s300-30 450-8v36H0z" fill="#2c0f05"/></svg>`;
function verseHero() {
  const v = verseOn(), t = iso(new Date()), n = noteV(t);
  return `<section class="v-hero" aria-label="Today's verse">${dawnArt}<div class="v-in"><blockquote class="${v[1].length > 190 ? 'long' : ''}">${esc(v[1])}</blockquote><p class="v-ref"><b>${esc(v[0])}</b></p><div class="row"><button class="v-btn" data-vread="${esc(v[0])}">Read the chapter</button><button class="v-btn" data-vmood>I need a word</button><button class="v-btn" data-vnote>${n ? 'My reflection' : 'Write a reflection'}</button>${heartBtn(v[0])}</div>${n ? `<p class="v-note">${esc(n)}</p>` : ''}</div></section>`;
}
let BIBLE = null;
async function openChapter(ref) {
  const [, c, a, z] = ref.match(/(.+ \d+):(\d+)(?:-(\d+))?/); sheet(`<h2>${esc(c)}</h2><p>Opening…</p>`);
  try { BIBLE ??= await fetch('../bible.json').then(r => { if (!r.ok) throw 0; return r.json() }) } catch { return sheet(`<h2>${esc(c)}</h2><p>The chapter could not be loaded. Check your internet connection.</p><button class="btn" data-shut>Close</button>`) }
  const d = sheet(`<h2>${esc(c)}</h2><div class="v-ch">${BIBLE[c].map((t, i) => t ? `<p class="${i + 1 >= +a && i + 1 <= +(z || a) ? 'hit' : ''}"><sup>${i + 1}</sup>${esc(t)}</p>` : '').join('')}</div><p class="small soft">World English Bible, British Edition</p><div class="v-foot"><button class="btn go" data-shut>Close</button></div>`); d.querySelector('.hit')?.scrollIntoView({ block: 'center' });
}
function moodSheet(m, skip) {
  if (!m) return sheet(`<h2>How are you feeling?</h2><div class="v-moods">${MOODS.map(([k, l]) => `<button data-vfeel="${k}">${l}</button>`).join('')}</div><button class="btn" data-shut>Close</button>`);
  const l = VERSES.filter(v => v[2] === m && v[0] !== skip), v = l[Math.floor(Math.random() * l.length)];
  sheet(`<div class="v-word"><p class="soft">${esc(MOODS.find(x => x[0] === m)[1])}</p><blockquote>${esc(v[1])}</blockquote><p class="v-ref"><b>${esc(v[0])}</b></p></div><div class="row"><button class="btn go" data-vfeel="${m}" data-skip="${esc(v[0])}">Another</button><button class="btn" data-vread="${esc(v[0])}">Read the chapter</button>${heartBtn(v[0])}<button class="btn" data-shut>Close</button></div>`);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.vread) openChapter(d.vread); if ('vmood' in d) moodSheet(); if (d.vfeel) moodSheet(d.vfeel, d.skip);
  if (d.vsave) { const l = savedV(), on = !l.includes(d.vsave); await setKv('verse-saved', on ? [...l, d.vsave] : l.filter(x => x !== d.vsave)); document.querySelectorAll(`[data-vsave="${CSS.escape(d.vsave)}"]`).forEach(x => { x.setAttribute('aria-pressed', on); x.innerHTML = HEART(on) }) }
  if ('vnote' in d) { const t = d.vnote || iso(new Date()), v = verseOn(from(t)); sheet(`<form><h2>${esc(v[0])}</h2><p>${esc(v[1])}</p><label class="pick"><span>What does it say to you?</span><textarea name="t" rows="4" maxlength="1000">${esc(noteV(t))}</textarea></label><p class="err" role="alert"></p><div class="row"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => { const k = 'verse-notes-' + t.slice(0, 4), o = { ...kv(k, {}) }, x = f.t.value.trim(); if (x) o[t] = x; else delete o[t]; setKv(k, o).then(redrawAll) }) }
});
