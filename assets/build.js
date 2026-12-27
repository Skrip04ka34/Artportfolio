// Page builder. Turns data/works.json and data/about.json into the site's HTML pages.
// Used by the admin center in the browser, and from a terminal with: node assets/build.js
(function (root) {
'use strict';
const SITE = 'https://dariadraws.com/', PHONE = '971563443141', PHONE_TEXT = '+971 56 344 3141', MAIL = 'artist.dariaavd@gmail.com', GA = 'G-062M0LFRKM';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const sold = w => w.status !== 'Available';
const aed = w => sold(w) ? 'Sold' : w.price ? 'AED ' + w.price.toLocaleString('en-US') : 'Price on request';
const size = w => w.cm.join(' × ') + ' cm';
const page = w => `works/${w.slug}.html`;
const newest = W => W.map((w, i) => [w, i]).sort((a, b) => b[0].year - a[0].year || b[1] - a[1]).map(x => x[0]);
const wa = t => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;
const PRICE = [['p1', 'Under AED 2,000', 0, 1999], ['p2', 'AED 2,000 to 8,500', 2000, 8500], ['p3', 'AED 8,501 to 15,000', 8501, 15000], ['p4', 'Over AED 15,000', 15001, 1e9]];
const band = w => sold(w) || !w.price ? '' : PRICE.find(p => w.price <= p[3])[0];
const shape = w => { const r = w.cm[0] / w.cm[1]; return r >= 1.9 ? 'Panoramic' : r > 1.05 ? 'Landscape' : r < .95 ? 'Portrait' : 'Square'; };
const longest = w => { const m = Math.max(...w.cm); return m <= 40 ? 'Up to 40 cm' : m <= 80 ? '41 to 80 cm' : m <= 120 ? '81 to 120 cm' : 'Over 120 cm'; };
const COLOURS = [['red', 'Red', '#bd1c1d'], ['orange', 'Orange', '#e0701c'], ['yellow', 'Yellow', '#f2c230'], ['green', 'Green', '#6f8a4a'], ['blue', 'Blue', '#2b47d8'], ['pink', 'Violet and pink', '#a5698f'], ['dark', 'Dark', '#1d1614'], ['pale', 'Pale', '#dcdcd2']];

// Raise this number whenever site.css or site.js changes, so browsers fetch the new file instead of a saved copy.
const VER = 2;
const img = (w, r, a = '') => `<img src="${r}${esc(w.img.sm)}" alt="${esc(w.title)}, ${esc(w.medium.toLowerCase())} by Daria Avdeeva" width="${w.img.w}" height="${w.img.h}"${w.bg ? ` style="background:${esc(w.bg)}"` : ''} ${a || 'loading="lazy"'}>`;
const card = (w, r, extra = '') => `<article class="card${sold(w) ? ' sold' : ''}" style="--a:${(w.img.w / w.img.h).toFixed(3)}"${extra}><a href="${r}${page(w)}">${img(w, r)}<b>${esc(w.title)}</b></a><span class="sz">${size(w)}</span><span class="md">${esc(w.medium)}, ${w.year}</span><span class="pr">${aed(w)}</span></article>`;
const rows = a => `<ul class="rows">${a.map(([y, t]) => `<li><b>${esc(y)}</b><span>${esc(t)}</span></li>`).join('')}</ul>`;
const paras = a => a.map(p => `<p>${esc(p)}</p>`).join('');

function shell({ path, title, desc, og, ld, body, cls = '', index = true }) {
  const r = path.includes('/') ? '../' : '', url = SITE + (path === 'index.html' ? '' : path);
  const nav = [['gallery.html', 'Works'], ['about.html', 'About'], ['commission.html', 'Commission']].map(([h, t]) => `<a href="${r}${h}"${h === path ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${esc(url)}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Daria Avdeeva">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${SITE}${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${r}assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Young+Serif&display=swap">
<link rel="stylesheet" href="${r}assets/site.css?v=${VER}">
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}')</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body data-root="${r}"${cls ? ` class="${cls}"` : ''}>
<header class="site in"><a class="logo" href="${r}index.html"><i aria-hidden="true">DA</i>Daria Avdeeva</a><nav aria-label="Main">${nav}<a href="${r}shortlist.html"${path === 'shortlist.html' ? ' aria-current="page"' : ''}>Shortlist <span id="count"></span></a></nav></header>
${body}
<footer class="foot in"><p><b>Daria Avdeeva</b><br>Oil painter in Dubai. Free delivery across the UAE, international shipping available.</p><p>WhatsApp <a href="https://wa.me/${PHONE}" target="_blank" rel="noopener">${PHONE_TEXT}</a><br>Email <a href="mailto:${MAIL}">${MAIL}</a><br>Instagram <a href="https://instagram.com/dariadrawsart" target="_blank" rel="noopener">@dariadrawsart</a></p></footer>
<script src="${r}assets/site.js?v=${VER}"></script>
</body>
</html>
`;
}

// Home page choices from data/home.json. carousel: null shows every available work, a list of ids shows only those.
const subjects = W => [...new Set(W.map(w => w.collection))].map(c => [c, W.filter(w => w.collection === c)]).sort((a, b) => b[1].length - a[1].length);
const cover = (c, l, H) => l.find(w => w.id === (H.subjects || {})[c]) || newest(l).find(w => Math.abs(w.img.w / w.img.h - 1) < .35 && !w.framed) || l[0];
function slides(W, H) {
  const av = newest(W).filter(w => !sold(w)), pick = H.carousel && av.filter(w => H.carousel.includes(w.id));
  return pick && pick.length ? pick : av;
}
function home(W, A, H) {
  const av = W.filter(w => !sold(w)), S = slides(W, H);
  const body = `<main>
<section class="top in"><div class="intro"><h1>Original Artworks <span>by Daria Avdeeva</span></h1><div><p>Animals, people, flowers and everyday things, painted in oil with a lot of colour. ${av.length} works are available now, with free delivery across the UAE and international shipping.</p><div class="acts"><a class="btn red" href="gallery.html?status=Available">Explore works</a><a class="btn" href="commission.html">Commission artwork</a></div></div></div><a class="me" href="about.html"><img src="${esc(A.photo.src)}" alt="Daria Avdeeva" width="${A.photo.w}" height="${A.photo.h}"><span>Meet Daria</span></a></section>
<section class="car" aria-roledescription="carousel" aria-label="Paintings, newest first"><div class="track" id="track" tabindex="0">${S.map((w, i) => `<a class="slide" href="${page(w)}" style="--a:${(w.img.w / w.img.h).toFixed(3)}">${img(w, '', i < 4 ? 'loading="eager"' : 'loading="lazy"')}<span><b>${esc(w.title)}</b>${size(w)}, ${aed(w)}</span></a>`).join('')}</div><div class="ctl in"><button type="button" id="prev" aria-label="Previous painting">‹</button><button type="button" id="play">Pause</button><button type="button" id="next" aria-label="Next painting">›</button><a href="gallery.html">View all works</a></div></section>
<section class="sec in"><h2>Browse by subject</h2><div class="subj">${subjects(W).filter(([c]) => !(H.hidden || []).includes(c)).map(([c, l]) => { const w = cover(c, l, H), n = l.filter(x => !sold(x)).length; return `<a href="gallery.html?${esc(new URLSearchParams({ subject: c }))}">${img(w, '')}<span><b>${esc(c)}</b>${n} available</span></a>`; }).join('')}</div></section>
<section class="sec in"><h2>Browse by price</h2><nav class="prices" aria-label="Browse by price">${PRICE.map(p => `<a href="gallery.html?price=${p[0]}"><b>${p[1]}</b>${av.filter(w => band(w) === p[0]).length} works</a>`).join('')}</nav></section>
${W.some(w => w.id === 'a32') ? `<a class="band" href="${page(W.find(w => w.id === 'a32'))}"><img src="images/w/band-lg.webp" srcset="images/w/band-sm.webp 1600w, images/w/band-lg.webp 3200w" sizes="100vw" width="3200" height="1119" alt="Detail of ${esc(W.find(w => w.id === 'a32').title)}" loading="lazy"><span>Detail of ${esc(W.find(w => w.id === 'a32').title)}</span></a>` : ''}
<section class="sec in"><div class="note"><div><h2>About the artist</h2>${paras(A.short)}<a class="btn red" href="about.html">More about Daria</a></div><div><h2>Awards</h2>${rows(A.awards)}</div></div></section>
</main>`;
  return shell({ path: 'index.html', title: 'Daria Avdeeva, original oil paintings', desc: `Original paintings by Dubai artist Daria Avdeeva. ${av.length} works available, free delivery across the UAE, international shipping.`, og: S[0] ? S[0].img.og : 'images/w/daria-og.jpg', body });
}

const FILTERS = [
  ['status', 'Availability', w => sold(w) ? 'Sold' : 'Available', ['Available', 'Sold']],
  ['subject', 'Subject', w => w.collection],
  ['price', 'Price', band, PRICE.map(p => p[0]), Object.fromEntries(PRICE)],
  ['size', 'Size', w => w.size, ['Small', 'Medium', 'Large', 'Extra Large']],
  ['longest', 'Longest side', longest, ['Up to 40 cm', '41 to 80 cm', '81 to 120 cm', 'Over 120 cm']],
  ['shape', 'Shape', shape, ['Portrait', 'Landscape', 'Square', 'Panoramic']],
  ['colour', 'Main colours', w => w.colours, COLOURS.map(c => c[0]), Object.fromEntries(COLOURS)],
  ['medium', 'Medium', w => w.medium],
  ['year', 'Year', w => String(w.year)],
  ['frame', 'Frame', w => w.framed ? 'Framed' : 'Unframed', ['Framed', 'Unframed']],
];
function gallery(W) {
  const L = newest(W);
  const opts = ([k, , f, order]) => { const has = new Set(L.flatMap(f).filter(Boolean)); return order ? order.filter(o => has.has(o)) : [...has].sort((a, b) => k === 'year' ? b - a : a.localeCompare(b)); };
  const data = w => esc(JSON.stringify({ ...Object.fromEntries(FILTERS.map(F => [F[0], [F[2](w)].flat()])), q: `${w.title} ${w.medium} ${w.collection} ${w.year}`.toLowerCase(), p: sold(w) ? null : w.price, area: w.cm[0] * w.cm[1], t: w.title }));
  const body = `<main class="shop in"><details id="filters" open><summary>Filters</summary><form id="ff"><button type="button" class="link" id="clear" hidden>Clear all filters</button>${FILTERS.map((F, i) => `<details class="fs"${i < 7 ? ' open' : ''}><summary>${F[1]}</summary>${opts(F).map(o => `<label><input type="checkbox" name="${F[0]}" value="${esc(o)}">${F[0] === 'colour' ? `<i style="background:${COLOURS.find(c => c[0] === o)[2]}"></i>` : ''}${esc(F[4] ? F[4][o] : o)}<span class="n"></span></label>`).join('')}</details>`).join('')}</form></details>
<div><div class="tool"><h1 id="total" aria-live="polite">${L.length} works</h1><div><input class="pick" id="q" type="search" placeholder="Search title or medium" aria-label="Search works"><select class="pick" id="sort" aria-label="Sort works"><option value="new">Newest first</option><option value="lo">Price, low to high</option><option value="hi">Price, high to low</option><option value="big">Largest first</option><option value="small">Smallest first</option><option value="az">Title, A to Z</option></select><button type="button" class="btn" id="view">Show as list</button></div></div>
<div class="just" id="grid">${L.map(w => card(w, '', ` data-f="${data(w)}"`)).join('')}</div><p id="none" hidden>No works match these filters. Remove one, or <button type="button" class="link" id="clear2">clear them all</button>.</p></div></main>`;
  return shell({ path: 'gallery.html', title: 'All works, Daria Avdeeva', desc: `Browse ${L.length} original paintings and drawings by Daria Avdeeva by subject, price, size, colour and medium.`, og: L[0] ? L[0].img.og : 'images/w/daria-og.jpg', body });
}

// The room view needs a photo of the whole painting. If the cover is a detail, use the close-up with the right proportions.
const near = (i, w) => Math.abs(i.w / i.h / (w.cm[0] / w.cm[1]) - 1) < .13;
const roomPic = w => near(w.img, w) ? w.img.lg : (w.shots.find(s => near(s, w)) || { src: w.img.lg }).src;
const SOFA = '<svg class="sofa" viewBox="0 0 220 84" aria-hidden="true"><path d="M20 74v10M200 74v10" stroke="#2a1a12" stroke-width="4"/><rect x="16" y="4" width="188" height="56" rx="10" fill="#39485e"/><path d="M110 6v40" stroke="#2b384b" stroke-width="1.5"/><rect x="18" y="42" width="184" height="24" rx="6" fill="#4b5d77"/><path d="M110 43v22" stroke="#2b384b" stroke-width="1.5"/><rect x="12" y="62" width="196" height="14" rx="3" fill="#2f3d51"/><rect x="2" y="26" width="22" height="50" rx="9" fill="#425269"/><rect x="196" y="26" width="22" height="50" rx="9" fill="#364559"/><rect x="30" y="20" width="32" height="27" rx="6" fill="#d9a13b" transform="rotate(-9 46 33)"/></svg>';
const WHO = '<svg class="who" viewBox="0 0 56 168" aria-hidden="true" hidden><path fill="#39485e" d="M28 2c8 0 12 6 12 13 0 5-2 8-4 11l1 6c8 2 13 6 14 15l3 38c0 4-5 5-6 1l-6-32-1 22 1 44-1 38 6 6c-4 3-14 2-14-2l-3-42h-4l-3 42c0 4-10 5-14 2l6-6-1-38 1-44-1-22-6 32c-1 4-6 3-6-1l3-38c1-9 6-13 14-15l1-6c-3-3-5-6-5-11C16 8 20 2 28 2z"/></svg>';
function work(w, W) {
  const L = newest(W), i = L.indexOf(w), a = L.at(i - 1), b = L[(i + 1) % L.length], r = '../';
  const ask = sold(w) ? `Hello Daria, I like "${w.title}", which is sold. Could you paint something similar?` : `Hello Daria, I am interested in "${w.title}" (${size(w)}, ${aed(w)}). Is it still available?\n${SITE}${page(w)}`;
  const pics = [{ src: w.img.lg, w: w.img.w, h: w.img.h }, ...w.shots];
  const like = L.filter(x => x !== w && !sold(x) && x.collection === w.collection).sort((x, y) => Math.abs((x.price || 0) - (w.price || 0)) - Math.abs((y.price || 0) - (w.price || 0))).slice(0, 10);
  const item = esc(JSON.stringify({ id: w.id, t: w.title, s: size(w), p: sold(w) ? null : w.price, u: page(w), i: w.img.sm }));
  const body = `<main class="in"><a class="back" href="${r}gallery.html">All works</a><div class="det${w.img.w / w.img.h >= 1.6 ? ' long' : ''}" style="--a:${(w.img.w / w.img.h).toFixed(3)}"><div class="view"><img id="main" src="${r}${esc(w.img.lg)}" alt="${esc(w.title)}, ${esc(w.medium.toLowerCase())} by Daria Avdeeva" width="${w.img.w}" height="${w.img.h}" fetchpriority="high"${w.bg ? ` style="background:${esc(w.bg)}"` : ''}>${pics.length > 1 ? `<div id="shots">${pics.map((p, n) => `<button type="button" data-src="${r}${esc(p.src)}" data-w="${p.w}" data-h="${p.h}" aria-pressed="${!n}" aria-label="${n ? 'Photo ' + (n + 1) : 'Main photo'}"><img src="${r}${esc(n ? p.src : w.img.sm)}" alt="" loading="lazy" width="76" height="76"></button>`).join('')}</div>` : ''}</div>
<div class="side"><div class="head"><h1>${esc(w.title)}</h1><p class="price${sold(w) ? ' is-sold' : ''}">${aed(w)}</p><div class="acts"><a class="btn red" target="_blank" rel="noopener" href="${esc(wa(ask))}">${sold(w) ? 'Ask for something similar' : 'Ask on WhatsApp'}</a><button type="button" class="btn" id="roomBtn">Room Pre-View</button>${sold(w) ? '' : `<button type="button" class="btn" data-item="${item}">Add to shortlist</button>`}<a class="btn" href="mailto:${MAIL}?subject=${encodeURIComponent('Inquiry: ' + w.title)}&amp;body=${encodeURIComponent(ask)}">Email</a></div></div>
<div class="info"><dl>${[['Size', `${size(w)} (width × height)`], ['Medium', w.medium], ['Year', w.year], ['Frame', w.framed ? 'Framed' : 'Unframed'], ['Subject', w.collection], ['Location', w.location], ['Delivery', 'Free in the UAE, international shipping available']].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="desc">${paras(String(w.description || '').split(/\n+/).filter(Boolean))}</div></div></div></div>
<nav class="pn" aria-label="More works"><a href="${r}${page(a)}">Previous: ${esc(a.title)}</a><a href="${r}${page(b)}">Next: ${esc(b.title)}</a></nav>
${like.length ? `<section class="sec"><div class="sh"><h2>Similar works</h2></div><div class="just" data-one>${like.map(x => card(x, r)).join('')}</div></section>` : ''}
<dialog id="room" aria-label="Room preview of ${esc(w.title)}" data-w="${w.cm[0]}" data-h="${w.cm[1]}"><div class="rh"><b>${esc(w.title)}, ${size(w)}</b><button type="button" class="btn" id="roomClose">Close</button></div><div class="scene"><div class="floor"></div><img data-src="${r}${esc(roomPic(w))}" alt="${esc(w.title)} shown to scale above a sofa">${SOFA}${WHO}</div><div class="rc"><label for="wallw">Wall width <b id="wallv"></b><input type="range" id="wallw" min="240" max="600" step="10" value="360"></label><div class="acts" role="group" aria-label="Wall colour">${[['#e9e2d6', 'Warm white'], ['#b9c0c4', 'Light grey'], ['#8d9b86', 'Sage'], ['#31456e', 'Blue'], ['#6d1a28', 'Dark red'], ['#3a3a3c', 'Charcoal']].map(([c, n], k) => `<button type="button" class="sw" value="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${!k}"></button>`).join('')}</div><span id="roomNote"></span></div></dialog></main>`;
  return shell({
    path: page(w), title: `${w.title} by Daria Avdeeva`, desc: `${w.medium}, ${size(w)}, ${w.year}. ${aed(w)}.`, og: w.img.og, body,
    ld: { '@context': 'https://schema.org', '@type': ['VisualArtwork', 'Product'], name: w.title, image: SITE + w.img.lg, description: w.description, artMedium: w.medium, dateCreated: String(w.year), creator: { '@type': 'Person', name: 'Daria Avdeeva' }, ...(w.price && !sold(w) ? { offers: { '@type': 'Offer', price: w.price, priceCurrency: 'AED', availability: 'https://schema.org/InStock', url: SITE + page(w) } } : {}) }
  });
}

const about = A => shell({
  path: 'about.html', title: 'About Daria Avdeeva', desc: A.short[0] || 'About the painter Daria Avdeeva.', og: 'images/w/daria-og.jpg',
  body: `<main class="page in"><div class="bio"><img src="${esc(A.photo.src)}" alt="Daria Avdeeva" width="${A.photo.w}" height="${A.photo.h}"><div class="life"><h1>About Daria</h1>${paras(A.bio)}<a class="btn red" href="gallery.html">See the paintings</a><div class="cv"><div><h2>Education</h2>${rows(A.education)}</div><div><h2>Awards</h2>${rows(A.awards)}</div></div></div><div class="ex"><h2>Exhibitions</h2>${rows(A.exhibitions)}</div></div></main>`
});

const commission = W => shell({
  path: 'commission.html', title: 'Commission a painting by Daria Avdeeva', desc: 'Request a custom portrait, still life or concept painting tailored to your space.', og: 'images/w/daria-og.jpg',
  body: `<main class="page in"><div class="split"><div><h1>Commission a painting</h1><p class="lead">Looking for a custom piece, whether a portrait, a still life or a concept tailored to your space? Share a few details and Daria will reply with timelines, pricing and next steps.</p>
<ol class="steps"><li><b>Vision and reference</b>Describe the subject, mood and palette, and name a work from the gallery you like.</li><li><b>Proposal</b>Agree on size, medium, price and timeline. A deposit confirms the commission.</li><li><b>Creation and delivery</b>Regular progress updates. Drying times depend on the medium. Pickup or shipping arranged with you.</li></ol></div>
<div><form class="ask" id="ask"><div hidden><label>Leave this empty<input id="cf_hp" name="company" tabindex="-1" autocomplete="off"></label></div><label>Your name<input class="pick" id="cf_name" autocomplete="name" required></label><label>Email<input class="pick" id="cf_email" type="email" autocomplete="email" required></label><label>Phone (optional)<input class="pick" id="cf_phone" type="tel" autocomplete="tel"></label><label>Size in cm<input class="pick" id="cf_size" placeholder="For example 60 × 80"></label><label>Medium<select class="pick" id="cf_medium"><option value="">Open to suggestions</option>${[...new Set(W.map(w => w.medium))].sort().map(m => `<option>${esc(m)}</option>`).join('')}</select></label><label>A painting you like (optional)<select class="pick" id="cf_reference"><option value="">None in particular</option>${W.map(w => w.title).sort((a, b) => a.localeCompare(b)).map(t => `<option>${esc(t)}</option>`).join('')}</select></label><label class="w">Describe your idea<textarea class="pick" id="cf_notes" rows="5" placeholder="Subject, colours, mood, deadline and any special requests" required></textarea></label><div class="w acts"><button class="btn red" id="cf_submit">Send request</button></div></form><div id="out" aria-live="polite"></div></div></div></main>`
});
const shortlist = () => shell({ path: 'shortlist.html', index: false, title: 'Your shortlist, Daria Avdeeva', desc: 'Paintings you have saved.', og: 'images/w/daria-og.jpg', body: '<main class="page in"><h1>Your shortlist</h1><div id="list"></div></main>' });
const old = W => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Daria Avdeeva</title><script>location.replace((${JSON.stringify(Object.fromEntries(W.map(w => [w.id, page(w)]))).replace(/</g, '\\u003c')})[new URLSearchParams(location.search).get('id')]||'gallery.html')</script></head><body><a href="gallery.html">All works</a></body></html>\n`;

function build(W, A, H = {}) {
  const out = { 'index.html': home(W, A, H), 'gallery.html': gallery(W), 'about.html': about(A), 'commission.html': commission(W), 'shortlist.html': shortlist(), 'artwork.html': old(W) };
  for (const w of W) out[page(w)] = work(w, W);
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'gallery.html', 'about.html', 'commission.html', ...W.map(page)].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  return out;
}
const api = { build, subjects, cover, slides, esc, aed, size, sold, newest };
if (typeof module === 'object' && module.exports) {
  module.exports = api;
  if (require.main === module) {
    const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
    const out = build(rd('data/works.json'), rd('data/about.json'), rd('data/home.json'));
    fs.mkdirSync(path.join(root, 'works'), { recursive: true });
    for (const f of fs.readdirSync(path.join(root, 'works'))) if (f.endsWith('.html') && !out['works/' + f]) fs.unlinkSync(path.join(root, 'works', f));
    for (const f in out) fs.writeFileSync(path.join(root, f), out[f]);
    console.log(Object.keys(out).length + ' pages written');
  }
} else root.Site = api;
})(this);
