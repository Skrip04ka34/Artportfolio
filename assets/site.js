// Behaviour for the public pages. The pages are complete HTML without it.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ROOT = document.body.dataset.root || '', PHONE = '971563443141', MAIL = 'artist.dariaavd@gmail.com';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = () => { try { return JSON.parse(localStorage.getItem('shortlist')) || []; } catch { return []; } };
const save = l => { try { localStorage.setItem('shortlist', JSON.stringify(l)); } catch {} count(); };
const count = () => { const n = load().length; $('#count').textContent = n ? `(${n})` : ''; };
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
count();

// Lines the pictures up in full rows, whatever their proportions, so no row ends in a gap.
function justify(g) {
  const cards = [...g.children].filter(c => g.hasAttribute('data-one') || !c.hidden);
  if (g.classList.contains('list')) return cards.forEach(c => { c.style.flex = ''; });
  const W = g.clientWidth, gap = parseFloat(getComputedStyle(g).columnGap) || 0, goal = W < 700 ? 225 : Math.min(330, 200 + (W - 700) * .085), one = g.hasAttribute('data-one');
  const A = c => +c.style.getPropertyValue('--a'), fit = r => (W - gap * (r.length - 1)) / r.reduce((s, c) => s + A(c), 0), off = h => Math.abs(Math.log(h / goal)), rows = []; let row = [];
  for (const c of cards) {
    row.push(c); if (fit(row) > goal) continue;
    if (row.length > 1 && off(fit(row.slice(0, -1))) < off(fit(row))) { rows.push(row.slice(0, -1)); row = [c]; if (fit(row) > goal) continue; }
    rows.push(row); row = [];
  }
  if (row.length) rows.push(row);
  rows.forEach((r, i) => { const h = i === rows.length - 1 && (i || !one) ? Math.min(fit(r), goal * 1.15) : fit(r); r.forEach(c => { c.style.flex = `0 0 ${Math.floor(h * A(c) * 10) / 10 - .1}px`; if (one) c.hidden = i > 0; }); });
}
const watch = new ResizeObserver(es => es.forEach(e => { if (e.target._w !== e.contentRect.width) { e.target._w = e.contentRect.width; justify(e.target); } }));
$$('.just').forEach(g => { justify(g); watch.observe(g); });

// Homepage carousel: moves on by one painting every 4 seconds until someone takes over.
const track = $('#track');
if (track) {
  const items = [...track.children], max = () => track.scrollWidth - track.clientWidth, pad = () => items[0].offsetLeft;
  const at = () => { let b = 0; items.forEach((e, i) => { if (Math.abs(e.offsetLeft - pad() - track.scrollLeft) < Math.abs(items[b].offsetLeft - pad() - track.scrollLeft)) b = i; }); return b; };
  const step = d => {
    const x = track.scrollLeft, end = x >= max() - 4, start = x <= 4;
    const left = d > 0 ? (end ? 0 : items[Math.min(at() + 1, items.length - 1)].offsetLeft - pad()) : (start ? max() : end ? Math.max(...items.map(e => e.offsetLeft - pad()).filter(v => v < x - 40)) : items[Math.max(at() - 1, 0)].offsetLeft - pad());
    track.scrollTo({ left, behavior: calm || (d > 0 ? end : start) ? 'auto' : 'smooth' });
  };
  let on = !calm, hold = false;
  const show = () => { $('#play').textContent = on ? 'Pause' : 'Play'; }, stop = () => { on = false; show(); };
  $('#prev').onclick = () => { stop(); step(-1); };
  $('#next').onclick = () => { stop(); step(1); };
  $('#play').onclick = () => { on = !on; show(); };
  track.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); stop(); step(d); } });
  track.addEventListener('touchstart', stop, { passive: true });
  track.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > 4) stop(); }, { passive: true });
  track.onmouseenter = track.onfocus = () => { hold = true; }; track.onmouseleave = track.onblur = () => { hold = false; };
  const fit = () => { ['#prev', '#play', '#next'].forEach(s => { $(s).hidden = max() < 8; }); }; addEventListener('resize', fit); fit();
  setInterval(() => { if (on && !hold && !document.hidden && max() >= 8) step(1); }, 4000);
  show();
}

// Gallery filters. The chosen filters live in the address, so a filtered view can be shared.
const grid = $('#grid');
if (grid) {
  const form = $('#ff'), boxes = $$('input', form), keys = [...new Set(boxes.map(b => b.name))], q = $('#q'), sort = $('#sort');
  const cards = $$('.card', grid).map((e, i) => ({ e, i, f: JSON.parse(e.dataset.f) }));
  const low = (a, b, d) => a.f.p == null ? (b.f.p == null ? 0 : 1) : b.f.p == null ? -1 : (a.f.p - b.f.p) * d;
  const SORT = { new: (a, b) => a.i - b.i, lo: (a, b) => low(a, b, 1), hi: (a, b) => low(a, b, -1), big: (a, b) => b.f.area - a.f.area, small: (a, b) => a.f.area - b.f.area, az: (a, b) => a.f.t.localeCompare(b.f.t) };
  const url = new URLSearchParams(location.search);
  boxes.forEach(b => { b.checked = url.getAll(b.name).includes(b.value); if (b.checked) b.closest('details').open = true; });
  q.value = url.get('q') || ''; if (SORT[url.get('sort')]) sort.value = url.get('sort');
  const apply = () => {
    const pick = Object.fromEntries(keys.map(k => [k, boxes.filter(b => b.name === k && b.checked).map(b => b.value)])), t = q.value.trim().toLowerCase();
    const ok = (c, skip) => (!t || c.f.q.includes(t)) && keys.every(k => k === skip || !pick[k].length || pick[k].some(v => c.f[k].includes(v)));
    const hit = cards.filter(c => ok(c)).sort(SORT[sort.value]);
    cards.forEach(c => { c.e.hidden = true; }); hit.forEach(c => { c.e.hidden = false; grid.append(c.e); }); justify(grid);
    boxes.forEach(b => { const n = cards.filter(c => c.f[b.name].includes(b.value) && ok(c, b.name)).length; b.parentNode.lastChild.textContent = n; b.parentNode.classList.toggle('zero', !n); });
    $('#total').textContent = `${hit.length} work${hit.length === 1 ? '' : 's'}`; $('#none').hidden = hit.length > 0;
    const any = t || boxes.some(b => b.checked); $('#clear').hidden = !any;
    const p = new URLSearchParams(); keys.forEach(k => pick[k].forEach(v => p.append(k, v))); if (t) p.set('q', q.value.trim()); if (sort.value !== 'new') p.set('sort', sort.value);
    try { history.replaceState(null, '', p.size ? '?' + p : location.pathname); } catch {}
  };
  const clear = () => { boxes.forEach(b => { b.checked = false; }); q.value = ''; apply(); };
  form.onchange = apply; form.onsubmit = e => e.preventDefault(); q.oninput = apply; sort.onchange = apply; $('#clear').onclick = clear; $('#clear2').onclick = clear;
  $('#view').onclick = e => { const l = grid.classList.toggle('list'); e.target.textContent = l ? 'Show as grid' : 'Show as list'; justify(grid); };
  if (innerWidth <= 820) $('#filters').open = false;
  apply();
}

// Artwork page: photos, room preview, shortlist button.
const shots = $('#shots');
if (shots) shots.onclick = e => { const b = e.target.closest('button'); if (!b) return; const m = $('#main'); m.width = b.dataset.w; m.height = b.dataset.h; m.style.background = 'none'; $('.view').style.setProperty('--a', b.dataset.w / b.dataset.h); m.src = b.dataset.src; $$('button', shots).forEach(x => x.setAttribute('aria-pressed', x === b)); };
const room = $('#room');
if (room) {
  const w = +room.dataset.w, h = +room.dataset.h, sc = $('.scene', room), sl = $('#wallw');
  sl.min = Math.max(240, Math.ceil((w + 30) / 10) * 10);
  const draw = () => { const s = sc.style; s.setProperty('--v', sl.value); s.setProperty('--w', w); s.setProperty('--cy', Math.min(Math.max(150, 104 + h / 2), 258 - h / 2)); $('#wallv').textContent = (sl.value / 100).toFixed(1) + ' m'; };
  // Very tall canvases reach below the sofa's back, so a standing person gives the scale instead.
  const tall = 258 - h < 98; $('.sofa', room).toggleAttribute('hidden', tall); $('.who', room).toggleAttribute('hidden', !tall); $('#roomNote').textContent = tall ? 'To scale with a person 168 cm tall.' : 'To scale with a sofa 2.2 m wide.';
  sl.oninput = draw;
  $$('.sw', room).forEach(b => { b.onclick = () => { sc.style.setProperty('--wall', b.value); $$('.sw', room).forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
  $('#roomBtn').onclick = () => { const i = $('img', sc); if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src; } draw(); room.showModal(); };
  $('#roomClose').onclick = () => room.close(); room.onclick = e => { if (e.target === room) room.close(); };
}
const add = $('[data-item]');
if (add) {
  const it = JSON.parse(add.dataset.item), show = () => { const on = load().some(x => x.id === it.id); add.textContent = on ? 'Remove from shortlist' : 'Add to shortlist'; add.setAttribute('aria-pressed', on); };
  add.onclick = () => { const l = load(); save(l.some(x => x.id === it.id) ? l.filter(x => x.id !== it.id) : [...l, it]); show(); }; show();
}

// Shortlist page
const list = $('#list');
if (list) {
  const draw = () => {
    const l = load(); list.replaceChildren();
    if (!l.length) return list.append(el('p', { textContent: 'Nothing here yet. Add paintings while you browse, then ask about all of them in one message.', style: 'margin-bottom:18px' }), el('a', { className: 'btn red', href: 'gallery.html', textContent: 'Browse works' }));
    const price = x => x.sold ? 'Sold' : x.p ? 'AED ' + x.p.toLocaleString('en-US') : 'Price on request';
    for (const x of l) list.append(el('div', { className: 'row' }, el('img', { src: x.i, alt: '' }), el('div', {}, el('a', { href: x.u }, el('b', { textContent: x.t })), el('br'), x.s, el('br'), price(x)), el('button', { className: 'btn', textContent: 'Remove', onclick() { save(load().filter(y => y.id !== x.id)); draw(); } })));
    const open = l.filter(x => !x.sold); if (!open.length) return;
    const t = `Hello Daria, I am interested in these works:\n${open.map(x => `- ${x.t} (${x.s}, ${price(x)})`).join('\n')}\nAre they still available?`;
    list.append(el('p', { className: 'sum', textContent: 'Total AED ' + open.reduce((s, x) => s + (x.p || 0), 0).toLocaleString('en-US') }), el('div', { className: 'acts' }, el('a', { className: 'btn red', target: '_blank', rel: 'noopener', href: `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`, textContent: 'Ask about these on WhatsApp' }), el('a', { className: 'btn', href: `mailto:${MAIL}?subject=${encodeURIComponent('Shortlist inquiry')}&body=${encodeURIComponent(t)}`, textContent: 'Ask by email' })));
  };
  draw();
  // Bring saved prices and sold status up to date.
  fetch('data/works.json').then(r => r.json()).then(W => { save(load().flatMap(x => { const w = W.find(y => y.id === x.id); return w ? [{ id: w.id, t: w.title, s: w.cm.join(' × ') + ' cm', p: w.price, sold: w.status !== 'Available', u: `works/${w.slug}.html`, i: w.img.sm }] : []; })); draw(); }).catch(() => {});
}

// Commission form, sent to the same Google Apps Script as before.
const ask = $('#ask');
if (ask) {
  const URL_ = 'https://script.google.com/macros/s/AKfycbyj1EHd-3vap0ubvaRjHHiYiyvT4gBelXJJxzkbuxLZq0nIsjBv1nzIJIJtUvnAQxlV/exec', out = $('#out'), btn = $('#cf_submit'), v = i => $('#cf_' + i).value.trim();
  ask.onsubmit = async e => {
    e.preventDefault(); if ($('#cf_hp').value) return;
    const p = Object.fromEntries(['name', 'email', 'phone', 'size', 'medium', 'reference', 'notes'].map(k => [k, v(k)])); p._subject = `Commission request: ${p.name}`;
    const text = ['Hello Daria, I would like to commission a painting.', `Name: ${p.name}`, `Email: ${p.email}`, p.phone && `Phone: ${p.phone}`, p.size && `Size: ${p.size}`, p.medium && `Medium: ${p.medium}`, p.reference && `I like: ${p.reference}`, `Idea: ${p.notes}`].filter(Boolean).join('\n');
    const copy = () => el('div', { className: 'acts' }, el('a', { className: 'btn', target: '_blank', rel: 'noopener', href: `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`, textContent: 'Send it on WhatsApp' }), el('a', { className: 'btn', href: `mailto:${MAIL}?subject=${encodeURIComponent(p._subject)}&body=${encodeURIComponent(text)}`, textContent: 'Send it by email' }));
    btn.disabled = true; btn.textContent = 'Sending';
    try { await fetch(URL_, { method: 'POST', mode: 'no-cors', body: JSON.stringify(p) }); out.replaceChildren(el('p', { textContent: 'Thank you, your request is on its way to Daria. If you do not hear back within two days, send it on WhatsApp or by email as well.' }), copy()); ask.reset(); }
    catch { out.replaceChildren(el('p', { textContent: 'The request could not be sent. Please send it on WhatsApp or by email instead.' }), copy()); }
    btn.disabled = false; btn.textContent = 'Send request'; out.scrollIntoView({ block: 'center' });
  };
}
}
