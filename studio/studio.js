// Admin center. There is no server: the password decrypts a GitHub access key in this browser,
// and every save is one commit to the repository, which GitHub Pages then puts live.
{
const REPO = 'Skrip04ka34/Artportfolio', BRANCH = 'main', API = 'https://api.github.com/repos/' + REPO, ROUNDS = 1000000, IDLE = 30 * 60e3;
const { build, esc, aed, size, sold, newest, subjects, cover } = Site;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('#app');
let token = null, W = [], A = null, H = {}, tab = 'works', dirty = false, idle;
const mine = {}; // pictures uploaded in this session, shown before the live site has them

/* ---------- Password vault ---------- */
const enc = new TextEncoder(), b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function key(user, pass, salt, rounds) {
  const k = await crypto.subtle.importKey('raw', enc.encode(JSON.stringify([user.trim().toLowerCase(), pass])), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(user, pass, secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return { v: 1, rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(user, pass, salt, ROUNDS), enc.encode(secret))) };
}
const open_ = async (user, pass, v) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(v.iv) }, await key(user, pass, un64(v.salt), v.rounds), un64(v.data)));

/* ---------- GitHub ---------- */
async function gh(path, body, method = body ? 'POST' : 'GET', raw) {
  let r;
  try { r = await fetch(API + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); }
  catch { throw new Error('No connection to GitHub. Check your internet and try again.'); }
  if (!r.ok) {
    const e = new Error(r.status === 401 ? 'The GitHub access key has expired or was removed. Log out, then choose "Set up or replace the access key".' : r.status === 403 || r.status === 404 ? 'The GitHub access key is not allowed to do this. It needs "Contents: Read and write" on Artportfolio.' : `GitHub answered with error ${r.status}. Try again in a minute.`);
    e.status = r.status; throw e;
  }
  return raw ? r.text() : r.json();
}
const head = async () => (await gh('/git/ref/heads/' + BRANCH)).object.sha;
const read = async (f, sha) => JSON.parse(await gh(`/contents/${f}?ref=${sha}`, null, 'GET', true));
async function commit(sha, msg, texts, blobs, gone) {
  const base = (await gh('/git/commits/' + sha)).tree.sha, f = { mode: '100644', type: 'blob' };
  const tree = [...Object.entries(texts).map(([path, content]) => ({ path, ...f, content })), ...blobs.map(([path, s]) => ({ path, ...f, sha: s })), ...gone.map(path => ({ path, ...f, sha: null }))];
  const t = await gh('/git/trees', { base_tree: base, tree }), c = await gh('/git/commits', { message: msg, tree: t.sha, parents: [sha] });
  await gh('/git/refs/heads/' + BRANCH, { sha: c.sha, force: false }, 'PATCH');
}
// Applies one change to the newest data on GitHub, rebuilds the pages it affects, and commits everything together.
async function save(msg, files, change) {
  const blobs = [];
  for (const [path, blob] of files) { say(`Uploading picture ${blobs.length + 1} of ${files.length}`); blobs.push([path, (await gh('/git/blobs', { content: b64(await blob.arrayBuffer()), encoding: 'base64' })).sha]); }
  say('Saving');
  for (let n = 0; ; n++) {
    const sha = await head(), [w0, a0, h0] = await Promise.all([read('data/works.json', sha), read('data/about.json', sha), read('data/home.json', sha)]);
    const s = { W: structuredClone(w0), A: structuredClone(a0), H: structuredClone(h0) }, gone = change(s) || [];
    const was = build(w0, a0, h0), now = build(s.W, s.A, s.H), texts = {};
    for (const p in now) if (now[p] !== was[p]) texts[p] = now[p];
    for (const p in was) if (!(p in now)) gone.push(p);
    if (JSON.stringify(s.W) !== JSON.stringify(w0)) texts['data/works.json'] = JSON.stringify(s.W, null, 1);
    if (JSON.stringify(s.A) !== JSON.stringify(a0)) texts['data/about.json'] = JSON.stringify(s.A, null, 1);
    if (JSON.stringify(s.H) !== JSON.stringify(h0)) texts['data/home.json'] = JSON.stringify(s.H, null, 1);
    try { if (Object.keys(texts).length || blobs.length || gone.length) await commit(sha, msg, texts, blobs, gone); }
    catch (e) { if (e.status === 422 && n < 3) continue; throw e; }
    W = s.W; A = s.A; H = s.H; dirty = false;
    return;
  }
}

/* ---------- Pictures: resized here, so originals never reach the public site ---------- */
async function shrink(file, max, q = .8) {
  let bm; try { bm = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error(`"${file.name}" cannot be read as a picture here. Use a JPG or PNG file.`); }
  if (bm.width / bm.height >= 1.6) max = Math.round(max * 1.7); // long pictures fill the whole page width
  const k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, c.width, c.height); bm.close();
  return { c, blob: await toBlob(c, 'image/webp', q) };
}
const toBlob = async (c, type, q) => { let b = await new Promise(r => c.toBlob(r, type, q)); if (b.type !== type) { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const x = d.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, d.width, d.height); x.drawImage(c, 0, 0); b = await new Promise(r => d.toBlob(r, 'image/jpeg', q)); } return b; };
const ext = b => b.type === 'image/webp' ? '.webp' : '.jpg';
function scale(c, w, h, bg) { const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); const k = Math.min(1120 / c.width, 570 / c.height, 1); x.drawImage(c, (w - c.width * k) / 2, (h - c.height * k) / 2, c.width * k, c.height * k); } else x.drawImage(c, 0, 0, w, h); return o; }
function colours(c, framed) {
  const m = framed ? .27 : 0, o = document.createElement('canvas'); o.width = o.height = 60; const x = o.getContext('2d', { willReadFrequently: true });
  x.drawImage(c, c.width * m, c.height * m, c.width * (1 - 2 * m), c.height * (1 - 2 * m), 0, 0, 60, 60);
  const d = x.getImageData(0, 0, 60, 60).data, n = {}, sum = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map(v => v / 255), v = Math.max(r, g, b), k = v - Math.min(r, g, b), s = v ? k / v : 0; [r, g, b].forEach((z, j) => { sum[j] += z; });
    let h = k ? (v === r ? ((g - b) / k + 6) % 6 : v === g ? (b - r) / k + 2 : (r - g) / k + 4) * 60 : 0;
    const t = v < .2 || s < .22 ? (v < .35 ? 'dark' : 'pale') : h < 14 || h >= 342 ? 'red' : h < 38 ? 'orange' : h < 66 ? 'yellow' : h < 165 ? 'green' : h < 258 ? 'blue' : 'pink'; n[t] = (n[t] || 0) + 1;
  }
  const min = { red: .22, orange: .35, yellow: .22, green: .12, blue: .22, pink: .05, dark: .22, pale: .5 };
  return { list: Object.keys(min).filter(k => (n[k] || 0) / 3600 >= min[k]), bg: '#' + sum.map(v => Math.round(v / 3600 * 255).toString(16).padStart(2, '0')).join('') };
}
const src = p => mine[p] || '../' + p;
const keep = (path, blob) => { mine[path] = URL.createObjectURL(blob); return [path, blob]; };

/* ---------- Screens ---------- */
let tt; const say = (t, ms) => { clearTimeout(tt); $('#toast').textContent = t; if (ms) tt = setTimeout(() => { $('#toast').textContent = ''; }, ms); };
const LIVE = 'Saved. The website updates in about 2 minutes.';
const busy = async (form, fn) => { const bs = $$('button', form), er = $('.err', form); if (er) er.textContent = ''; bs.forEach(b => { b.disabled = true; }); try { await fn(); } catch (e) { say(''); if (er) { er.textContent = e.message; er.scrollIntoView({ block: 'center' }); } else say(e.message, 9000); } bs.forEach(b => { b.disabled = false; }); };
const sure = (title, text, yes) => new Promise(ok => { const d = document.createElement('dialog'); d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div><button class="b red" value="y">${esc(yes)}</button><button class="b" value="n">Cancel</button></div>`; document.body.append(d); d.onclick = e => { if (e.target.value) d.close(e.target.value); }; d.onclose = () => { d.remove(); ok(d.returnValue === 'y'); }; d.showModal(); });

async function login() {
  let vault = null; try { const r = await fetch('vault.json', { cache: 'no-store' }); if (r.ok) vault = await r.json(); } catch {}
  if (!vault) return setup(true);
  app.innerHTML = `<div class="gate"><h1>Admin center</h1><form id="f"><label>Username<input id="u" autocomplete="username" autocapitalize="none" required></label><label>Password<input id="p" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="b red">Log in</button></form><button class="link" id="re">Set up or replace the access key</button></div>`;
  $('#re').onclick = () => setup(false);
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.target, async () => {
    try { token = await open_($('#u').value, $('#p').value, vault); } catch { throw new Error('Wrong username or password.'); }
    try { await enter(); } catch (x) { token = null; throw x; }
  }); };
}
function setup(first) {
  app.innerHTML = `<div class="gate wide"><h1>${first ? 'Set up the admin center' : 'Set up or replace the access key'}</h1><p>This connects the page to your GitHub, then locks that connection with a username and password you choose.</p><ol><li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub's new access key page</a>, signed in as Skrip04ka34.</li><li>Name it "Admin center" and choose an expiry date. When it expires, repeat these steps.</li><li>Under Repository access, choose "Only select repositories", then Artportfolio.</li><li>Under Permissions, add Contents and set it to "Read and write".</li><li>Generate the key, copy it and paste it below.</li></ol>
<form id="f"><label>GitHub access key<input id="k" type="password" autocomplete="off" required placeholder="github_pat_"></label><label>Username<input id="u" autocomplete="username" autocapitalize="none" required></label><label>Password<small>At least 16 characters. Four or five random words work well. Do not use this password anywhere else.</small><input id="p" type="password" autocomplete="new-password" minlength="16" required></label><label>Password again<input id="p2" type="password" autocomplete="new-password" required></label><p class="err" role="alert"></p><button class="b red">Save and open</button></form>${first ? '' : '<button class="link" id="bk">Back to log in</button>'}</div>`;
  if (!first) $('#bk').onclick = login;
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.target, async () => {
    const p = $('#p').value; if (p !== $('#p2').value) throw new Error('The two passwords are different.');
    if (new Set(p).size < 8) throw new Error('This password is too easy to guess. Use a longer mix of words or characters.');
    token = $('#k').value.trim();
    try { const v = await seal($('#u').value, p, token); await gh(''); await commit(await head(), 'Admin center: update login', { 'studio/vault.json': JSON.stringify(v) }, [], []); await enter(); } catch (x) { token = null; throw x; }
    say('Login saved. It works on other devices in about 2 minutes.', 9000);
  }); };
}
async function enter() { const sha = await head(); [W, A, H] = await Promise.all([read('data/works.json', sha), read('data/about.json', sha), read('data/home.json', sha)]); wake(); draw(); }
const wake = () => { clearTimeout(idle); if (token) idle = setTimeout(out, IDLE); };
const out = () => { token = null; W = []; A = null; dirty = false; clearTimeout(idle); say(''); login(); };
['pointerdown', 'keydown'].forEach(t => addEventListener(t, wake));
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
const leave = async () => !dirty || (await sure('Leave without saving?', 'Your changes on this form will be lost.', 'Leave') && !(dirty = false));

function draw() {
  app.innerHTML = `<header><h1>Admin center</h1><div class="bar" style="margin:0"><a class="b" href="../index.html" target="_blank" rel="noopener">Open website</a><button class="b" id="lo">Log out</button></div></header><nav>${[['works', 'Artworks'], ['add', 'Upload artwork'], ['home', 'Home page'], ['about', 'About page']].map(([k, t]) => `<button data-t="${k}"${tab === k ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav><section id="s"></section>`;
  $('#lo').onclick = async () => { if (await leave()) out(); };
  $$('[data-t]').forEach(b => { b.onclick = async () => { if (await leave()) { tab = b.dataset.t; draw(); } }; });
  ({ works, add: () => edit(null), home, about })[tab]();
}

function works() {
  $('#s').innerHTML = `<div class="bar"><input id="q" type="search" placeholder="Search artworks" aria-label="Search artworks"><select id="st" aria-label="Status"><option value="">All artworks</option><option>Available</option><option>Sold</option></select><b id="n"></b></div><div id="l"></div>`;
  const list = () => {
    const q = $('#q').value.toLowerCase(), st = $('#st').value, l = newest(W).filter(w => (!st || w.status === st) && `${w.title} ${w.medium} ${w.collection} ${w.year}`.toLowerCase().includes(q));
    $('#n').textContent = `${l.length} of ${W.length}`;
    $('#l').innerHTML = l.map(w => `<div class="item"><img src="${esc(src(w.img.sm))}" alt="" loading="lazy"><div><b>${esc(w.title)}</b><br>${size(w)}, ${esc(w.medium)}, ${w.year}<br><span class="${sold(w) ? 'sold' : ''}">${aed(w)}</span></div><div class="do" data-id="${esc(w.id)}"><button class="b" value="edit">Edit</button><button class="b" value="flip">${sold(w) ? 'Mark available' : 'Mark sold'}</button><button class="b" value="del">Delete</button></div></div>`).join('') || '<p>No artworks match.</p>';
  };
  $('#q').oninput = list; $('#st').onchange = list; list();
  $('#l').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.parentNode.dataset.id, w = W.find(x => x.id === id);
    if (b.value === 'edit') return edit(w);
    if (b.value === 'del' && !await sure(`Delete "${w.title}"?`, 'It disappears from the website together with its pictures. To keep showing it, mark it as sold instead.', 'Delete')) return;
    busy($('#l'), async () => {
      if (b.value === 'del') await save(`Delete ${w.title}`, [], s => { const i = s.W.findIndex(x => x.id === id); if (i < 0) return []; const [x] = s.W.splice(i, 1); if (s.H.carousel) s.H.carousel = s.H.carousel.filter(y => y !== id); for (const c in s.H.subjects) if (s.H.subjects[c] === id) delete s.H.subjects[c]; return files(x); });
      else await save(`${w.title}: ${sold(w) ? 'available' : 'sold'}`, [], s => { const x = s.W.find(y => y.id === id); if (x) x.status = sold(w) ? 'Available' : 'Sold'; });
      list(); say(LIVE, 7000);
    });
  };
}
const files = w => [w.img.lg, w.img.sm, w.img.og, ...w.shots.map(s => s.src)];
const opts = (k, extra = []) => [...new Set([...W.map(w => w[k]), ...extra])].filter(Boolean).sort().map(o => `<option value="${esc(o)}">`).join('');
const guess = (w, h) => { const s = W.find(x => [...x.cm].sort((a, b) => a - b).join() === [w, h].sort((a, b) => a - b).join()); if (s) return s.size; const a = w * h; return a <= 1400 ? 'Small' : a <= 6400 ? 'Medium' : a <= 10800 ? 'Large' : 'Extra Large'; };

function edit(w) {
  const n = !w; w = w || { title: '', year: new Date().getFullYear(), collection: '', medium: 'Oil on Canvas', cm: ['', ''], size: '', price: '', status: 'Available', framed: false, location: 'Dubai', description: '', shots: [] };
  let main = null, extra = [], shots = [...w.shots], picked = !n;
  $('#s').innerHTML = `<form id="f"><h2>${n ? 'Upload a new artwork' : 'Edit ' + esc(w.title)}</h2>
<div class="pics" id="mp">${n ? '' : `<img src="${esc(src(w.img.lg))}" alt="Current main photo">`}</div>
<label>${n ? 'Main photo' : 'Replace main photo'}<small>JPG or PNG. It is made smaller automatically, and the original stays on your device.</small><input type="file" id="mf" accept="image/*"${n ? ' required' : ''}></label>
<label>Title<input id="title" value="${esc(w.title)}" required maxlength="120"></label>
<div class="two"><label>Width in cm<input id="cw" type="number" min="1" max="1000" value="${w.cm[0]}" required></label><label>Height in cm<input id="ch" type="number" min="1" max="1000" value="${w.cm[1]}" required></label><label>Size label<select id="size">${['Small', 'Medium', 'Large', 'Extra Large'].map(o => `<option${o === w.size ? ' selected' : ''}>${o}</option>`).join('')}</select></label></div>
<div class="warn" id="swap" hidden><span>The photo and the measurements have different shapes. Are width and height the right way round?</span><button type="button" class="b" id="sw">Swap them</button></div>
<div class="two"><label>Price in AED<small>Leave empty for "Price on request"</small><input id="price" type="number" min="1" value="${w.price ?? ''}"></label><label>Status<small>Sold works stay visible, without a price</small><select id="status"><option${sold(w) ? '' : ' selected'}>Available</option><option${sold(w) ? ' selected' : ''}>Sold</option></select></label><label>Year<small>Newer years are shown first</small><input id="year" type="number" min="1990" max="2100" value="${w.year}" required></label></div>
<div class="two"><label>Subject<input id="collection" list="dl1" value="${esc(w.collection)}" required></label><label>Medium<input id="medium" list="dl2" value="${esc(w.medium)}" required></label><label>Location<input id="location" value="${esc(w.location)}"></label></div><datalist id="dl1">${opts('collection')}</datalist><datalist id="dl2">${opts('medium')}</datalist>
<label class="ck"><input type="checkbox" id="framed"${w.framed ? ' checked' : ''}>Framed</label>
${H.carousel ? `<label class="ck"><input type="checkbox" id="car"${H.carousel.includes(w.id) ? ' checked' : ''}>Show in the home page carousel</label>` : ''}
<label>Description<textarea id="description" rows="7">${esc(w.description)}</textarea></label>
<div><h2>Close-ups and extra photos</h2><div class="pics" id="sp"></div></div><label>Add photos<input type="file" id="sf" accept="image/*" multiple></label>
<p class="err" role="alert"></p><div class="foot"><button class="b red">${n ? 'Publish artwork' : 'Save changes'}</button><button type="button" class="b" id="no">Cancel</button></div></form>`;
  const v = i => $('#' + i).value.trim(), ratio = () => main ? main.c.width / main.c.height : n ? 0 : w.img.w / w.img.h;
  const check = () => { const a = +v('cw'), b = +v('ch'), r = ratio(); $('#swap').hidden = !(a && b && r && (a / b - 1) * (r - 1) < 0 && Math.abs(r - 1) > .04); };
  const thumbs = () => { $('#sp').innerHTML = [...shots.map((s, i) => [src(s.src), i, 0]), ...extra.map((s, i) => [s.url, i, 1])].map(([u, i, x]) => `<figure><img src="${esc(u)}" alt=""><button type="button" class="link" data-i="${i}" data-x="${x}">Remove</button></figure>`).join('') || '<span class="hint">None yet</span>'; };
  thumbs(); scrollTo(0, 0);
  $('#f').oninput = () => { dirty = true; };
  ['cw', 'ch'].forEach(i => { $('#' + i).oninput = () => { check(); if (+v('cw') && +v('ch') && !picked) $('#size').value = guess(+v('cw'), +v('ch')); }; }); $('#size').onchange = () => { picked = true; };
  $('#sw').onclick = () => { const a = v('cw'); $('#cw').value = v('ch'); $('#ch').value = a; dirty = true; check(); };
  $('#mf').onchange = e => { const f = e.target.files[0]; if (f) busy($('#f'), async () => { say('Preparing photo'); main = await shrink(f, 1400); $('#mp').innerHTML = `<img src="${URL.createObjectURL(main.blob)}" alt="New main photo">`; check(); say(''); }); };
  $('#sf').onchange = e => busy($('#f'), async () => { for (const f of e.target.files) { say('Preparing photos'); const s = await shrink(f, 1200, .74); extra.push({ ...s, url: URL.createObjectURL(s.blob) }); } e.target.value = ''; thumbs(); say(''); });
  $('#sp').onclick = e => { const b = e.target.closest('button'); if (!b) return; (b.dataset.x === '1' ? extra : shots).splice(+b.dataset.i, 1); dirty = true; thumbs(); };
  $('#no').onclick = async () => { if (await leave()) { tab = 'works'; draw(); } };
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.target, async () => {
    if (n && !main) throw new Error('Choose a main photo.');
    const stamp = Date.now().toString(36), id = n ? 'w' + stamp : w.id, up = [];
    const coll = v('collection'), same = (k, x) => (W.find(y => y[k].toLowerCase() === x.toLowerCase()) || { [k]: x })[k];
    const rec = { title: v('title'), year: +v('year'), collection: same('collection', coll), size: v('size'), cm: [+v('cw'), +v('ch')], medium: same('medium', v('medium')), status: v('status'), price: +v('price') || null, framed: $('#framed').checked, location: v('location'), description: v('description') };
    if (main) {
      const c = main.c, k = Math.min(1, 640 / c.height, 1800 / c.width), sm = await toBlob(scale(c, Math.round(c.width * k), Math.round(c.height * k)), 'image/webp', .76), og = await toBlob(scale(c, 1200, 630, '#f4f2ee'), 'image/jpeg', .82), p = `images/w/${id}-${stamp}`, t = colours(c, rec.framed);
      rec.img = { lg: `${p}-lg${ext(main.blob)}`, sm: `${p}-sm${ext(sm)}`, og: `${p}-og.jpg`, w: c.width, h: c.height }; rec.colours = t.list; rec.bg = t.bg;
      up.push(keep(rec.img.lg, main.blob), keep(rec.img.sm, sm), keep(rec.img.og, og));
    }
    rec.shots = [...shots, ...extra.map((s, i) => { const p = `images/w/${id}-${stamp}-s${i + 1}${ext(s.blob)}`; up.push(keep(p, s.blob)); return { src: p, w: s.c.width, h: s.c.height }; })];
    const car = $('#car') && $('#car').checked;
    await save(`${n ? 'Add' : 'Update'} ${rec.title}`, up, s => {
      if (car !== null && s.H.carousel) s.H.carousel = [...s.H.carousel.filter(y => y !== id), ...(car ? [id] : [])];
      if (n) { const base = rec.title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || id; let slug = base, i = 2; while (s.W.some(x => x.slug === slug)) slug = `${base}-${i++}`; s.W.push({ id, slug, ...rec }); return []; }
      const x = s.W.find(y => y.id === id); if (!x) throw new Error('This artwork was deleted in the meantime.');
      const before = files(x); Object.assign(x, rec); const after = files(x); return before.filter(p => !after.includes(p));
    });
    tab = 'works'; draw(); say(LIVE, 9000);
  }); };
}

// Home page: which paintings are in the carousel, and the picture for each subject.
function home() {
  const pick = new Set(H.carousel || []), subj = { ...H.subjects }, hidden = new Set(H.hidden || []); let all = !H.carousel;
  const av = newest(W).filter(w => !sold(w)), tile = (w, on) => `<button type="button" class="tile" data-id="${esc(w.id)}" aria-pressed="${on}"><img src="${esc(src(w.img.sm))}" alt="" loading="lazy"><span>${esc(w.title)}</span></button>`;
  $('#s').innerHTML = `<form id="f"><div><h2>Subject pictures</h2><p class="hint">Click a subject to choose the painting that represents it.</p></div><div class="cov" id="cv"></div>
<div><h2>Subjects on the home page</h2><p class="hint">Untick a subject to hide it from the home page. Its paintings stay on the Works page.</p></div>${subjects(W).map(([c]) => `<label class="ck"><input type="checkbox" data-sub="${esc(c)}"${hidden.has(c) ? '' : ' checked'}>${esc(c)}</label>`).join('')}
<div><h2>Carousel</h2><p class="hint">Paintings are always shown from newest to oldest. Sold works are left out automatically.</p></div>
<label class="ck"><input type="radio" name="m" value="all"${all ? ' checked' : ''}>All ${av.length} available works</label><label class="ck"><input type="radio" name="m" value="pick"${all ? '' : ' checked'}>Only the paintings I choose</label>
<div id="pk"><div class="bar"><input id="q" type="search" placeholder="Search artworks" aria-label="Search artworks"><b id="n" aria-live="polite"></b><button type="button" class="b" id="none">Clear choice</button></div><div class="tiles" id="t">${av.map(w => tile(w, pick.has(w.id))).join('')}</div></div>
<p class="err" role="alert"></p><div class="foot"><button class="b red">Save home page</button></div></form>`;
  const covers = () => { $('#cv').innerHTML = subjects(W).map(([c, l]) => { const w = cover(c, l, { subjects: subj }); return `<button type="button" class="tile" data-c="${esc(c)}"><img src="${esc(src(w.img.sm))}" alt=""><span><b>${esc(c)}</b><br>${esc(w.title)}</span></button>`; }).join(''); };
  const show = () => { $('#pk').hidden = all; $('#n').textContent = `${av.filter(w => pick.has(w.id)).length} chosen`; };
  covers(); show();
  $$('[data-sub]').forEach(x => { x.onchange = () => { x.checked ? hidden.delete(x.dataset.sub) : hidden.add(x.dataset.sub); dirty = true; }; });
  $$('[name=m]').forEach(r => { r.onchange = () => { all = r.value === 'all'; dirty = true; show(); }; });
  $('#t').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; pick.has(id) ? pick.delete(id) : pick.add(id); b.setAttribute('aria-pressed', pick.has(id)); dirty = true; show(); };
  $('#none').onclick = () => { pick.clear(); $$('#t button').forEach(b => b.setAttribute('aria-pressed', false)); dirty = true; show(); };
  $('#q').oninput = e => { e.stopPropagation(); const q = e.target.value.toLowerCase(); $$('#t button').forEach(b => { b.hidden = !b.textContent.toLowerCase().includes(q); }); };
  $('#q').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
  $('#cv').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c, l = newest(W).filter(w => w.collection === c), now = cover(c, l, { subjects: subj }), d = document.createElement('dialog'); d.className = 'big';
    d.innerHTML = `<h2>Picture for ${esc(c)}</h2><div class="tiles">${l.map(w => tile(w, w === now)).join('')}</div><button type="button" class="b" data-x>Cancel</button>`; document.body.append(d);
    d.onclick = x => { const t = x.target.closest('button'); if (!t) return; if (t.dataset.id) { subj[c] = t.dataset.id; dirty = true; covers(); } d.close(); }; d.onclose = () => d.remove(); d.showModal();
  };
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.target, async () => {
    const ids = av.filter(w => pick.has(w.id)).map(w => w.id); if (!all && !ids.length) throw new Error('Choose at least one painting for the carousel, or select all available works.');
    await save('Update home page', [], s => { s.H.carousel = all ? null : ids; s.H.subjects = subj; s.H.hidden = [...hidden]; }); draw(); say(LIVE, 7000);
  }); };
}
function about() {
  const txt = a => a.join('\n\n'), lines = a => a.map(x => x.join(' | ')).join('\n'); let photo = null;
  $('#s').innerHTML = `<form id="f"><div class="pics" id="mp"><img src="${esc(src(A.photo.src))}" alt="Current portrait"></div><label>Replace portrait<input type="file" id="mf" accept="image/*"></label>
<label>Biography<small>Shown on the About page. Leave an empty line between paragraphs.</small><textarea id="bio" rows="14" required>${esc(txt(A.bio))}</textarea></label>
<label>Short biography<small>Shown on the home page.</small><textarea id="short" rows="6" required>${esc(txt(A.short))}</textarea></label>
${[['awards', 'Awards', 8], ['exhibitions', 'Exhibitions', 14], ['education', 'Education', 6]].map(([k, t, r]) => `<label>${t}<small>One per line: year | text</small><textarea id="${k}" rows="${r}">${esc(lines(A[k]))}</textarea></label>`).join('')}
<p class="err" role="alert"></p><div class="foot"><button class="b red">Save About page</button></div></form>`;
  $('#f').oninput = () => { dirty = true; };
  $('#mf').onchange = e => { const f = e.target.files[0]; if (f) busy($('#f'), async () => { photo = await shrink(f, 1200); $('#mp').innerHTML = `<img src="${URL.createObjectURL(photo.blob)}" alt="New portrait">`; }); };
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.target, async () => {
    const P = i => $('#' + i).value.split(/\n\s*\n/).map(x => x.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean), R = i => $('#' + i).value.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const k = x.indexOf('|'); if (k < 1) throw new Error(`This line needs a year, then | and the text: "${x}"`); return [x.slice(0, k).trim(), x.slice(k + 1).trim()]; });
    const rec = { bio: P('bio'), short: P('short'), awards: R('awards'), exhibitions: R('exhibitions'), education: R('education') }, up = [];
    if (photo) { const p = `images/w/daria-${Date.now().toString(36)}${ext(photo.blob)}`; up.push(keep(p, photo.blob)); rec.photo = { src: p, w: photo.c.width, h: photo.c.height }; }
    await save('Update About page', up, s => { const old = s.A.photo.src; Object.assign(s.A, rec); return photo ? [old] : []; });
    draw(); say(LIVE, 9000);
  }); };
}
if (location.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(location.hostname)) location.replace('https://' + location.host + location.pathname); else login();
}
