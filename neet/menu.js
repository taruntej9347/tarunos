// The floating menu on a computer: icons only. A small magnifying glass follows the arrow, and the page's name comes out beside it.
(() => {
const bar = document.querySelector('aside'), nav = bar.querySelector('nav'), wide = matchMedia('(min-width:900px)'), R = 38, Z = 1.85;            // R: half the lens, Z: how much it enlarges
const lens = document.createElement('div'); lens.id = 'lens'; lens.setAttribute('aria-hidden', 'true'); lens.innerHTML = '<div class="ln-g"><div class="ln-in"></div></div><b class="ln-n"></b>'; document.body.append(lens);
const inside = lens.querySelector('.ln-in'), name = lens.querySelector('.ln-n'); let on = -1, list = [], off;
function copy() {                                                                                   // the same icons once more, larger, behind the glass
  list = [...nav.querySelectorAll('button')].filter(b => b.offsetParent && b.id !== 'nav-more'); const top = nav.getBoundingClientRect().top;
  inside.innerHTML = list.map(b => { const r = b.getBoundingClientRect(); return `<i class="${b.hasAttribute('aria-current') ? 'cur' : ''}" style="top:${((r.top + r.height / 2 - top) * Z).toFixed(1)}px">${b.querySelector('svg').outerHTML}</i>` }).join('');
}
function aim(i, y) {
  const b = list[i]; if (!b) return; const r = b.getBoundingClientRect(), n = nav.getBoundingClientRect(), c = r.top + r.height / 2, p = y == null ? c : c + Math.max(-r.height / 2, Math.min(r.height / 2, y - c)) * .4;      // the glass leans towards the nearest icon
  lens.style.transform = `translate(${(r.left + r.width / 2 - R).toFixed(1)}px,${(p - R).toFixed(1)}px)`; inside.style.transform = `translateY(${(R - (p - n.top) * Z).toFixed(1)}px)`;
  if (on !== i) { on = i; name.textContent = b.querySelector('span').textContent; name.classList.remove('pop'); void name.offsetWidth; name.classList.add('pop') }
  list.forEach((x, j) => { const d = Math.abs(j - i); x.style.setProperty('--w', d === 1 ? 1 : d === 2 ? .45 : 0) });
}
function open(i, y) { clearTimeout(off); if (!lens.classList.contains('on')) { copy(); lens.style.transition = 'none'; aim(i, y); void lens.offsetWidth; lens.style.transition = ''; lens.classList.add('on') } else aim(i, y) }
function close() { clearTimeout(off); off = setTimeout(() => { lens.classList.remove('on'); on = -1; list.forEach(x => x.style.removeProperty('--w')) }, 60) }
const near = y => { let best = -1, far = 1e9; list.forEach((b, i) => { const r = b.getBoundingClientRect(), d = Math.abs(y - r.top - r.height / 2); if (d < far) { far = d; best = i } }); return best };
nav.addEventListener('pointermove', e => { if (!wide.matches || e.pointerType === 'touch') return; if (!lens.classList.contains('on')) copy(); open(near(e.clientY), e.clientY) });
nav.addEventListener('pointerleave', close);
nav.addEventListener('focusin', e => { if (wide.matches && e.target.matches('button:focus-visible')) { copy(); open(list.indexOf(e.target)) } }); nav.addEventListener('focusout', close);
nav.addEventListener('click', () => setTimeout(() => { if (lens.classList.contains('on')) { const i = on; copy(); on = -1; aim(i) } }));
addEventListener('resize', close); addEventListener('blur', close);
})();
