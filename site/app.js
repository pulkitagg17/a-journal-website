// My Journal. Twelve books for the months, a chapter for every date, everything kept in this browser
// and, when the journal is opened with its starter, as files on this Mac.
(() => {
  // thick and tall are shares of the shelf height, lean is in degrees, photo is the cover scan in pixels.
  // tone and cloth colour the label; numeral is the centre (x%, y%) and size of the volume number on the cover.
  const VOLUMES = [
    { month: 'January', thick: 0.165, tall: 0.97, lean: 0, photo: [357, 573], tone: '#ebcb85', cloth: '#1c2c50', numeral: [51.4, 49.7, 18.1] },
    { month: 'February', thick: 0.185, tall: 0.92, lean: 0, photo: [389, 568], tone: '#ffe3a6', cloth: '#8c2320', numeral: [54, 52.1, 14.5] },
    { month: 'March', thick: 0.14, tall: 0.88, lean: -5, photo: [353, 546], tone: '#ecd293', cloth: '#434f47', numeral: [53.2, 49.9, 16.1] },
    { month: 'April', thick: 0.155, tall: 0.94, lean: 0, photo: [354, 547], tone: '#f5cf82', cloth: '#45427c', numeral: [53.2, 48.4, 14.6] },
    { month: 'May', thick: 0.135, tall: 0.96, lean: 0, photo: [377, 574], tone: '#ebcd83', cloth: '#2b2d20', numeral: [53.2, 48.2, 18.8] },
    { month: 'June', thick: 0.18, tall: 1, lean: 0, photo: [358, 597], tone: '#f2d489', cloth: '#3d3b68', numeral: [53.5, 48.9, 15.9] },
    { month: 'July', thick: 0.15, tall: 0.95, lean: 4.5, photo: [374, 553], tone: '#ffe4a0', cloth: '#5f2a25', numeral: [53.4, 49.5, 17.3] },
    { month: 'August', thick: 0.19, tall: 0.91, lean: 0, photo: [367, 542], tone: '#f5d798', cloth: '#39433f', numeral: [55.6, 50, 13.1] },
    { month: 'September', thick: 0.165, tall: 0.87, lean: 0, photo: [423, 551], tone: '#f9d98b', cloth: '#633a27', numeral: [54.8, 46.5, 14.2] },
    { month: 'October', thick: 0.145, tall: 0.97, lean: -4, photo: [383, 560], tone: '#f3d889', cloth: '#382530', numeral: [53.7, 46.3, 15.2] },
    { month: 'November', thick: 0.17, tall: 0.93, lean: 0, photo: [383, 549], tone: '#f4d693', cloth: '#3f3029', numeral: [52.4, 49.2, 15.3] },
    { month: 'December', thick: 0.195, tall: 0.99, lean: 0, photo: [380, 555], tone: '#f0d792', cloth: '#242d53', numeral: [59, 48.8, 12.9] },
  ];
  const MONTHS = VOLUMES.map((v) => v.month), CLOTH = VOLUMES.map((v) => v.cloth);
  // The colour of the page while each book is open: the dye of its cover on the same parchment, all equally light so the ink stays easy to read.
  const ROOM = ['#bbc3d1', '#e6b6a3', '#bcc7ae', '#c3bfd6', '#c7c4a4', '#c4bfd3', '#e5b7a4', '#b9c8b2', '#dfbaa0', '#d5bcb9', '#d7bda7', '#bec2d1'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const standing = (v, i) => {
    const { thick: t, tall: h, lean: l } = v, wide = (h * v.photo[0] / v.photo[1]).toFixed(4), slack = (h * Math.sin(Math.abs(l) * Math.PI / 180)).toFixed(3);
    // Each face is a picture of the solid book from the end ring, taken under the same lamp, so its shade never changes on the way there.
    const face = (kind) => { const src = 'lit/' + kind + '-' + String(i + 1).padStart(2, '0') + '.webp'; return `<img src="${src}" alt="" decoding="async"><span class="dark" data-dim aria-hidden="true" style="-webkit-mask-image:url(${src});mask-image:url(${src})"></span>`; };
    return `<span class="spot" data-spot style="${l ? 'margin-' + (l < 0 ? 'left' : 'right') + ':' + slack + 'em;' : ''}width:${t}em;height:${h}em"><span class="shade" data-shade aria-hidden="true"></span>`
      + `<span class="book" data-book data-thick="${t}" data-tall="${h}" data-wide="${wide}" data-lean="${l}"><a href="#shelf" aria-label="${v.month}" style="width:${t}em;height:${h}em;transform:rotate(${l}deg);transform-origin:${l < 0 ? '0' : '100%'} 100%">`
      + `<span class="spine" data-spine style="width:${t}em;height:${h}em">${face('spine')}</span>`
      + `<span class="cover" data-cover aria-hidden="true" style="left:${t}em;width:${wide}em;height:${h}em">${face('cover')}</span></a></span></span>`;
  };
  document.getElementById('shelf').innerHTML = [0, 6].map((n) => '<div class="row"><span class="line" data-line aria-hidden="true"></span>' + VOLUMES.slice(n, n + 6).map((v, i) => standing(v, n + i)).join('') + '</div>').join('');

  const el = document.getElementById('journal'), $ = (q) => [...el.querySelectorAll(q)];
  const stage = $('[data-stage]')[0], shelf = $('[data-shelf]')[0], lines = $('[data-line]'), word = $('[data-journal]')[0], ess = $('[data-s]')[0], hint = $('[data-hint]')[0], links = $('[data-nav]');
  const words = $('[data-word]'), books = $('[data-book]'), shades = $('[data-shade]'), spots = $('[data-spot]'), slots = $('[data-slot]').map((s) => [...s.querySelectorAll('[data-pic]')]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), poster = $('[data-guide]')[0];
  const clamp = (v) => Math.min(1, Math.max(0, v)), part = (p, a, b) => clamp((p - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  // Landing order: position in the queue for each book. Shuffled on every visit.
  const order = [...Array(12).keys()].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // Arrivals come in small bursts and pauses, not at an even beat. The last book lands alone.
  const beat = [0, .05, .11, .27, .32, .44, .49, .54, .7, .82, .87, 1];
  // 0 = thinnest book, 1 = thickest: thin ones hop high and light, thick ones low and heavy.
  const heft = books.map((b) => clamp((b.dataset.thick - .135) / .06));
  // Each book has two faces, spine and cover, hinged on their shared edge. o: 0 = spine, 1 = cover.
  const turn = books.map((b) => ({ a: b.firstElementChild, spine: b.querySelector('[data-spine]'), cover: b.querySelector('[data-cover]'), t: +b.dataset.thick, h: +b.dataset.tall, w: +b.dataset.wide, lean: +b.dataset.lean, o: 0, v: 0 }));
  let front = -1, point = null;
  let g = {}, shown = 0, pos = 0, closed = 0, marked = 0;
  const end = $('[data-end]')[0], back = $('[data-back]')[0], pile = $('[data-pile]')[0], bag = $('[data-bag]')[0];
  const measure = () => {
    const W = stage.clientWidth, V = stage.clientHeight, small = W < 700;
    shelf.style.fontSize = (small ? Math.min(W * .7, V * .31) : Math.min((W - 80) / 2.72, V * .57)) + 'px';
    word.style.transform = 'none'; books.forEach((b, i) => { b.style.transform = spots[i].style.transform = 'none'; });
    const s = stage.getBoundingClientRect(), k = s.width / W || 1, r = word.getBoundingClientRect(), e = ess.getBoundingClientRect();
    const size = small ? .8 : .56, full = (e.right - r.left) / k;
    g = { V, W, small, foot: spots.map((x) => (x.getBoundingClientRect().bottom - s.top) / k), left: spots.map((x) => (x.getBoundingClientRect().left - s.left) / k), size, dx: W / 2 - full * size / 2 - (r.left - s.left) / k, dy: (small ? 128 : 160) - (r.top - s.top) / k - r.height / k * size / 2, h: parseFloat(shelf.style.fontSize), far: books.map((b) => V - (b.getBoundingClientRect().top - s.top) / k + 30) };
    draw(shown);
  };
  // The red bookmark changes once per section. After a press it goes straight to the chosen section and waits there.
  let bound = -1, current = -1;
  const tab = () => {
    const to = bound >= 0 ? bound : Math.round(marked + ease(closed));
    if (to === current) return;
    current = to;
    links.forEach((a, i) => { if (i === to) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  };
  // The wheel. Covers stand around a tilted ring like the pages of a book opened all the way round.
  // The ring holds fewer places than there are covers: a cover is exchanged for the next one while it is
  // edge-on at the far side, so every cover comes past in turn. The twelve month books keep their own places.
  const sheets = [1, 2, 3, 4, 5, 6].map((n) => 'wheel/' + n + '.jpg'), ours = [189, 197, 210, 168, 211, 208, 36, 113, 87, 171, 213, 105], others = [...Array(221).keys()].filter((c) => !ours.includes(c)), total = others.length, scene = $('[data-scene]')[0], ring = $('[data-ring]')[0], quote = $('[data-quote]')[0], peek = $('[data-peek]')[0];
  let fins = [], count = 0, spin = 0, pace = 0, fanned = -1, wanted = 0, held = -1, w3 = {};
  const paint = (node, c) => { const k = c % 40; node.style.backgroundImage = 'url(' + sheets[Math.floor(c / 40)] + ')'; node.style.backgroundSize = '800% 500%'; node.style.backgroundPosition = (k % 8) * 100 / 7 + '% ' + Math.floor(k / 8) * 25 + '%'; };
  // The real cover of month j, numeral included, fitted to a w by h box.
  const skin = (j, w, h) => {
    const n = turn[j].cover.cloneNode(true), cw = turn[j].w * g.h, ch = turn[j].h * g.h; n.lastElementChild.style.opacity = 0;
    n.style.cssText += ';visibility:inherit;left:0;top:0;bottom:auto;font-size:' + g.h + 'px;transform-origin:0 0;transform:scale(' + w / cw + ',' + h / ch + ')'; return n;
  };
  let books12 = [], reach = [];
  // The ring itself is drawn by ring.js: solid books in real light. Where that cannot run, the flat covers above stand in.
  // solid: null while it is being prepared, false when it cannot be used, otherwise the ring.
  let solid = null, begun = false, glass = null, patience = 0, seenOnce = false;
  const solidify = async () => {
    if (begun) return; begun = true;
    try {
      glass = document.createElement('canvas'); glass.className = 'glass'; glass.setAttribute('aria-hidden', 'true'); scene.appendChild(glass);
      const [{ makeRing }, data] = await Promise.all([import('./ring.js'), fetch('books/books.json').then((r) => r.json()), document.fonts.load('40px "Libertinus Mono"')]);
      const it = await makeRing({ canvas: glass, small: g.small, others, data, background: '#e8e1d1', font: getComputedStyle(el).fontFamily,
        months: VOLUMES.map((v, i) => ({ src: 'covers/' + String(i + 1).padStart(2, '0') + '.jpg', ratio: v.photo[0] / v.photo[1], thick: v.thick, tall: v.tall, cloth: v.cloth, tone: v.tone, name: v.month, roman: ROMAN[i], numeral: v.numeral })) });
      if (solid === false) return;
      glass.addEventListener('webglcontextlost', () => flat()); solid = it; if (fins.length) fit(); it.warm();
    } catch { flat(); }
  };
  // The quiet moment on the home page is the time to prepare, unless the reader is saving data.
  addEventListener('load', () => setTimeout(() => { if (navigator.connection?.saveData || pos > .02) return; solidify().then(() => { if (!fins.length) build(); }); }, 900));
  const flat = () => { solid = false; if (glass) glass.remove(); glass = null; if (fins.length) { fins.forEach((q) => q.n.remove()); fins = []; build(); if (closed > 0) shut(closed); if (closed === 1) wheel(wanted); } };
  const fit = () => { solid.resize({ W: g.W, V: g.V, R: w3.R, tilt: w3.tilt, y: w3.y, h: w3.h, P: w3.P, pile: w3.pile, line: w3.line }); fanned = -1; };
  const build = () => {
    if (!fins.length) {
      count = g.small ? 60 : 96;
      for (let i = 0; i < count; i++) { const n = document.createElement('span'); n.dataset.fin = i; n.className = 'fin'; ring.appendChild(n); fins.push({ n, c: -1, m: 0 }); }
    }
    const every = count / 12;
    const W = g.W, V = g.V, RAD = Math.PI / 180;
    // The pile the books are collected into. On a wide screen it opens at the same size. On a phone the ring has to fit between
    // the edges of the screen, so it is drawn smaller than the pile promises and tips towards the reader, a rounder and taller ring.
    const R0 = g.small ? Math.min(W * .6, V * .32) : Math.min(W * .33, (V - 110) / 1.42), tilt0 = g.small ? 27 : 19, h0 = R0 * .31, P = R0 / .55;
    const tilt = g.small ? 48 : tilt0, R = g.small ? Math.min(W * .385, (V - 130) / 2.2) : R0, h = g.small ? R * .37 : h0;
    const sin = Math.sin(tilt * RAD), near = R / P * Math.cos(tilt * RAD), low = R * sin * (g.small ? 1 / (1 - near) : 2.2), high = -R * sin * (g.small ? 1 / (1 + near) : .645);
    w3 = { R, tilt, P, pile: { R: R0, tilt: tilt0, h: h0, w: h0 * 260 / 364 }, y: (g.small ? 60 : 84) + (V - (g.small ? 60 : 84)) / 2 - (low + h * 1.1 + high - h * .33) / 2 };
    scene.style.perspective = P + 'px'; scene.style.perspectiveOrigin = '50% ' + w3.y + 'px'; ring.style.top = w3.y + 'px';
    fins.forEach((f) => { f.n.style.width = h * 260 / 364 + 'px'; f.n.style.height = h + 'px'; f.n.style.left = -h * 130 / 364 + 'px'; f.n.style.top = -h / 2 + 'px'; });
    quote.style.top = w3.y + (low - h * 1.1 + high + h * .33) / 2 - (g.small ? 24 : 16) + 'px'; fanned = -1;
    // The order in which the arriving page meets the books, left to right. The last one collected lies on top of the pile.
    const line = turn.map((b, i) => i).sort((a, b) => g.left[a] - g.left[b]);
    w3.line = line; if (solid === false) fins.forEach((q, i) => { q.month = i % every ? -1 : line[11 - i / every]; q.free = i - Math.ceil(i / every); if (q.month >= 0) { q.c = -2 - q.month; q.n.style.backgroundImage = 'none'; q.n.replaceChildren(skin(q.month, h * 260 / 364, h)); } });
    reach = line.map((i) => g.left[i]);
    pile.style.perspective = P + 'px'; pile.style.perspectiveOrigin = '50% ' + w3.y + 'px'; bag.style.top = w3.y + 'px'; w3.w = h * 260 / 364; w3.h = h; if (solid) fit();
    bag.replaceChildren(); books12 = line.map((i, k) => {
      const b = turn[i], w = b.w * g.h, t = b.t * g.h, tall = b.h * g.h, n = document.createElement('span'), face = skin(i, w, tall), side = b.spine.cloneNode(true);
      n.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d;visibility:hidden';
      face.style.left = -w / 2 + 'px'; face.style.top = -tall / 2 + 'px'; side.lastElementChild.style.opacity = 0;
      side.style.cssText += ';visibility:inherit;left:' + -t + 'px;top:' + -tall / 2 + 'px;bottom:auto;font-size:' + g.h + 'px;transform-origin:100% 50%;transform:translateX(' + -w / 2 + 'px) rotateY(-90deg)';
      n.append(face, side); bag.appendChild(n);
      return { i, n, w, t, tall, x: g.left[i] + t / 2 - g.W / 2, y: g.foot[i] - tall / 2 - w3.y, lean: b.lean, own: -38 + ((11 - k) * every - count / 2) * 360 / count * .035 };
    });
  };
  const wrap = (a) => a - 360 * Math.round(a / 360);
  const wheel = (f, dt = 0) => {
    wanted = f; if (!fins.length) build();
    if (solid !== false) {   // the pile is already made of the solid books, so it simply opens
      ring.style.visibility = 'hidden'; pile.style.visibility = 'hidden'; quote.style.opacity = part(f, .75, 1);
      if (!solid) return;
      glass.style.visibility = calm.matches && f <= 0 ? 'hidden' : 'visible'; glass.style.opacity = 1; fanned = f;
      if (f > 0 || !calm.matches) { solid.frame({ f, spin, dt, over: held, calm: calm.matches }); pulse(dt); } return;
    }
    const wide = mix(w3.pile.R * .16, w3.R, ease(f)), big = mix(1.75 * w3.pile.h / w3.h, 1, ease(f)), open = mix(.035, 1, ease(f)), whole = f > .999, moved = fanned !== f, turnBy = wrap(spin) * ease(f); fanned = f;
    ring.style.transform = 'translateY(' + ((1 - ease(f)) * (g.V * .54 - w3.y)).toFixed(1) + 'px) rotateX(' + -mix(w3.pile.tilt, w3.tilt, ease(f)) + 'deg) rotateY(' + turnBy.toFixed(3) + 'deg)';
    fins.forEach((q, i) => {
      const own = -38 + (i - count / 2) * 360 / count * open, at = (own + turnBy) * Math.PI / 180, m = Math.cos(at) < 0 ? -1 : 1;
      if (q.month < 0 && (whole || q.c < 0)) { const c = others[(((q.free + (count - 12) * Math.floor((own + spin - 90) / 360)) % total) + total) % total]; if (c !== q.c) { q.c = c; paint(q.n, c); } }
      if (moved && q.month < 0) q.n.style.opacity = part(f, 0, .1);   // the other covers appear between the twelve
      if (moved || m !== q.m) { q.m = m; q.n.style.transform = 'rotateY(' + own.toFixed(3) + 'deg) translateX(' + wide.toFixed(1) + 'px) scale(' + (m * big).toFixed(4) + ', ' + big.toFixed(4) + ')'; }   // never shown back to front
    });
    quote.style.opacity = part(f, .75, 1); ring.style.visibility = f > 0 ? 'visible' : 'hidden'; pile.style.visibility = f > 0 ? 'hidden' : 'inherit';
  };
  const lift = (i) => {
    if (i === held) return; if (solid !== false) { held = i; return; } if (held >= 0) fins[held].n.style.translate = 'none'; held = i;
    if (i >= 0) { fins[i].n.style.translate = '0 -14%'; if (fins[i].month >= 0) { peek.style.backgroundImage = 'none'; peek.replaceChildren(skin(fins[i].month, peek.offsetWidth, peek.offsetHeight)); } else { peek.replaceChildren(); paint(peek, fins[i].c); } }
    peek.style.opacity = i >= 0 ? 1 : 0; peek.style.scale = i >= 0 ? 1 : .96;
  };
  // If this machine cannot keep up, the picture gets a little coarser, never the motion.
  let slow = 0, beats = 0, before = 0, content = false;
  const pulse = (dt) => {
    if (content || !dt || dt > .09) return; slow += dt; if (++beats < 50) return; const each = slow / beats; slow = beats = 0;
    if (each < .0215) return;
    if (before && each > before * .93) { solid.quality = Math.min(1, solid.quality / .84); solid.detail(true); content = true; }   // coarser was no faster: the screen itself is slow
    else if (solid.quality > .5) { before = each; solid.quality *= .84; solid.detail(solid.quality > .75); } else { content = true; return; }
    fit();
  };
  // The shelf is collected from left to right, in jerks: each book jumps off, turns, and lands on the travelling pile.
  // Nothing else moves. The title and the shelf line fade away on the same still background.
  const knock = .045, stride = .0664;
  const shut = (c) => {
    closed = c; end.style.visibility = c > 0 ? 'visible' : 'hidden'; shelf.inert = c > .5; back.style.pointerEvents = c < 1 ? 'none' : 'auto';
    if (calm.matches) { end.style.opacity = ease(c); word.style.opacity = 1 - ease(c); spots.forEach((x) => { x.style.opacity = 1 - ease(c); }); lines.forEach((l) => { l.style.opacity = part(shown, .28, .36) * .7 * (1 - c); }); pile.style.visibility = 'hidden'; tab(); return; }
    if (c > 0 && !fins.length) build();
    if (!books12.length) { tab(); return; }
    let edge, kick = 0;
    if (c < knock) edge = reach[0];
    else { const u = Math.min(12, (c - knock) / stride), k = Math.min(11, Math.floor(u)), a = reach[k], b = k < 11 ? reach[k + 1] : g.W, q = u - k; edge = mix(a, b, u >= 12 ? 1 : q * q * (3 - 2 * q)); if (u < 12) kick = Math.sin(Math.PI * clamp(q / .45)) * (1 - clamp(q / .45)); }
    const slide = edge - g.W - kick * (g.small ? 5 : 12);
    word.style.opacity = c > 0 ? 1 - ease(part(edge, g.W * .25, g.W * .75)) : 1; lines.forEach((l) => { l.style.opacity = part(shown, .28, .36) * .7 * (c > 0 ? 1 - part(edge, g.W * .55, g.W * .95) : 1); });
    if (solid !== false) {   // solid books: they take over from the shelf's pictures in place, before the first one jumps
      ring.style.visibility = pile.style.visibility = 'hidden'; const there = part(c, 0, knock * .9), u = books12.map((b, k) => clamp((c - knock - k * stride) / (stride * 2.2)));
      books12.forEach((b, k) => { const x = spots[b.i]; x.style.opacity = 1; books[b.i].style.opacity = there === 1 ? 0 : 1; if (c > 0) shades[b.i].style.opacity = .8 * (1 - part(u[k], 0, .3)); });
      if (!solid) return tab();
      glass.style.visibility = c > 0 ? 'visible' : 'hidden'; glass.style.opacity = there;
      if (c > 0) solid.frame({ f: 0, spin, dt: 0, over: -1, calm: false, gather: { from: books12, u, h: g.h, x: Math.min(0, slide + g.W / 2 - w3.pile.h * (g.small ? 1.3 : 2)), y: c < 1 ? kick * .5 : 0 } });
      tab(); return;
    }
    const big = 1.75, home = Math.min(0, slide + g.W - w3.pile.w * big * .75 - g.W / 2), low = g.V * .54 - w3.y;
    books12.forEach((b, k) => {
      const u = clamp((c - knock - k * stride) / (stride * 2.2)), on = c > 0 && c >= knock + k * stride; spots[b.i].style.opacity = on ? 0 : 1; b.n.style.visibility = on ? 'inherit' : 'hidden'; if (!on) return;
      const e = ease(u), hop = Math.sin(Math.PI * u), foot = (b.lean < 0 ? -b.t : b.t) / 2;
      b.n.style.transform = 'translate3d(' + (mix(b.x, home, e)).toFixed(2) + 'px,' + (mix(b.y, low, e) - hop * g.h * .2 - kick * (u === 1 ? 6 : 0)).toFixed(2) + 'px,0)'
        + ' translate(' + foot + 'px,' + b.tall / 2 + 'px) rotate(' + (b.lean * (1 - e) + hop * 9).toFixed(3) + 'deg) translate(' + -foot + 'px,' + -b.tall / 2 + 'px)'
        + ' translate3d(' + (b.t / 2 * (1 - e)).toFixed(2) + 'px,0,' + (-b.w / 2 * (1 - e)).toFixed(2) + 'px) rotateX(' + (-w3.pile.tilt * e).toFixed(3) + 'deg) rotateY(' + mix(90, b.own, e).toFixed(3) + 'deg) translateX(' + (w3.pile.R * .16 * e).toFixed(2) + 'px)'
        + ' scale3d(' + mix(1, big * w3.pile.w / b.w, e).toFixed(4) + ',' + mix(1, big * w3.pile.h / b.tall, e).toFixed(4) + ',' + mix(1, .12, e).toFixed(3) + ')';
    });
    if (c < 1 && fins.length) { ring.style.visibility = 'hidden'; pile.style.visibility = 'inherit'; if (glass) glass.style.visibility = 'hidden'; }
    tab();
  };
  const draw = (p) => {
    shown = p;
    words.forEach((w, i) => { const t = ease(part(p, .02 + i * .012, .2 + i * .012)); w.style.opacity = 1 - t; w.style.translate = '0 ' + (-46 * t) + 'px'; });
    const m = ease(part(p, .07, .35));
    word.style.transform = 'translate(' + g.dx * m + 'px,' + g.dy * m + 'px) scale(' + mix(1, g.size, m) + ')';
    word.style.willChange = m > 0 && m < 1 ? 'transform' : 'auto';   // redrawn sharp once it stops
    ess.style.opacity = ease(part(p, .24, .35));
    marked = m; tab();
    hint.style.opacity = 1 - part(p, 0, .06); if (poster.inert !== p > .1) poster.inert = p > .1;
    lines.forEach((l) => { l.style.opacity = part(p, .28, .36) * .7; });
    const at = books.map((b, i) => { const from = .3 + beat[order[i]] * .5; return part(p, from, from + .19); });
    // How hard book i is hitting the shelf right now, felt by a settled neighbour in the same row.
    const thud = (i, j) => (i < 0 || i > 11 || (i < 6) !== (j < 6) || at[j] < .8) ? 0 : Math.sin(Math.PI * part(at[i], .76, 1)) * mix(.5, 1.7, heft[i]);
    books.forEach((b, i) => {
      const t = at[i], side = i % 2 ? 1 : -1, up = g.h * mix(.25, .11, heft[i]);
      if (calm.matches) { b.style.opacity = shades[i].style.opacity = t; b.style.visibility = t ? 'visible' : 'hidden'; b.style.transform = 'none'; return; }
      let y = 0, a = 0; const tip = mix(1.25, .7, heft[i]);
      if (t < .5) { const u = t / .5; y = mix(g.far[i], -up, 1 - (1 - u) * (1 - u)); a = mix(12, -6, ease(u)); }
      else if (t < .76) { const u = (t - .5) / .26; y = -up * (1 - u * u); a = mix(-6, 2.2, u); }
      else { const u = (t - .76) / .24; y = u < .55 ? -up * mix(1, .3, heft[i]) * (u / .55) * (1 - u / .55) : 0; a = 2.2 * (1 - ease(u)); }
      const push = thud(i - 1, i) - thud(i + 1, i), near = y > 0 ? 0 : clamp(1 + y / (up * 1.15));
      b.style.visibility = t ? 'visible' : 'hidden'; b.style.opacity = 1;
      b.style.transform = 'translateY(' + y.toFixed(2) + 'px) rotate(' + (a * side * tip + push).toFixed(3) + 'deg)';
      b.style.willChange = t > 0 && t < 1 ? 'transform' : 'auto';
      shades[i].style.opacity = t < .3 ? 0 : (.08 + .72 * near * near) * part(t, .3, .5);
      turn[i].near = mix(1.5, 1, near);
    });
    place();
  };
  // The shelf never follows the cursor. An open book stays centred on its own place; the books on
  // each side step aside by one fixed amount, so books that are not in the way do not move at all.
  const place = () => {
    const ready = part(shown, .95, .99), edge = g.small ? 12 : 32, H = g.h;
    for (const row of g.small ? [[0, 6], [6, 12]] : [[0, 12]]) {
      const n = [];
      for (let i = row[0]; i < row[1]; i++) {
        const b = turn[i], t = b.t * H, w = b.w * H, slack = b.h * H * Math.sin(Math.abs(b.lean) * Math.PI / 180);
        const mid = g.left[i] + (t + (b.lean < 0 ? -slack : slack)) / 2;
        n.push({ i, b, t, w, mid, foot: t + slack, o: clamp(b.o) * ready, keep: Math.max(0, edge + w / 2 - mid) - Math.max(0, mid + w / 2 - g.W + edge) });
      }
      const room = Math.max(...n.map((q) => q.w - q.foot)) / 2;
      for (const { i, b, t, w, mid, o } of n) {
        let push = 0; for (const q of n) push += q.o * (q.keep + (q.i === i ? 0 : q.i > i ? -room : room));
        const a = o * Math.PI / 2, d = o * 90, hinge = t * Math.cos(a), f = hinge + w * Math.sin(a), F = mix(t, w, o);
        const x = mix(g.left[i] + t / 2, mid, o) - F / 2 + push;   // F: the space it takes up, growing evenly
        spots[i].style.transform = 'translateX(' + (x + (b.lean < 0 ? 0 : F - f) - g.left[i]).toFixed(2) + 'px)';
        shades[i].style.transform = 'translateX(' + ((b.lean < 0 ? F - t : 2 * f - F - t) / 2).toFixed(2) + 'px) scaleX(' + (b.near * F / t || 1).toFixed(3) + ')';
        b.a.style.width = f + 'px'; b.a.style.transform = 'rotate(' + b.lean * (1 - o) + 'deg) scaleX(' + (F / f).toFixed(4) + ')';
        b.spine.style.left = hinge - t + 'px'; b.cover.style.left = hinge + 'px';
        b.spine.style.transform = d < .05 ? 'none' : 'rotateY(' + -d + 'deg)'; b.cover.style.transform = d > 89.95 ? 'none' : 'rotateY(' + (90 - d) + 'deg)';
        b.spine.style.visibility = d > 89 ? 'hidden' : 'inherit'; b.cover.style.visibility = d < 1 ? 'hidden' : 'inherit';
        b.spine.lastElementChild.style.opacity = .55 * Math.sin(a); b.cover.lastElementChild.style.opacity = .55 * Math.cos(a);
      }
    }
  };
  // Inside a book. Two pages lie open: first the chapters, one for every date of the month, then, once a
  // chapter is picked, a frontispiece and a growing page of writing.
  const inside = $('[data-inside]')[0], read = $('[data-read]')[0], spread = $('[data-spread]')[0], pl = $('[data-left]')[0], pr = $('[data-right]')[0], title = word.closest('h1');
  // The shelf shows this year. Add ?year=2026 to the address to open another year's books.
  const asked = /^\d{4}$/.exec(new URLSearchParams(location.search).get('year') || ''), year = asked ? +asked[0] : new Date().getFullYear();
  // One illustration and one text record per date. Keep decorations outside the editable tree.
  const cuts = [
    ['05','Manuscript-Hunting in Two Continents'], ['09','The Poet and the Pirate'],
    ['02','The Reader'], ['08','Where Are Shakespeare’s Manuscripts?'],
    ['06','The Uses of Collecting'], ['11','The Pageant of Color'],
    ['07','Preserved for Posterity'], ['10','Java Head'], ['17','Jean Pillement, plate 19']
  ];
  const artPath = n => ({
    '02':'art/02.jpg', '05':'art/05.jpg', '06':'art/06.jpg', '07':'art/07.jpg',
    '08':'art/08.jpg', '09':'art/09.jpg', '10':'art/10.jpg', '11':'art/11.jpg',
    '13':'art/13.jpg', '14':'art/14.jpg', '15':'art/15.jpg', '16':'art/16.jpg',
    '17':'art/17.jpg'
  })[n];
  const botanical = n => '<img class="botanical" alt="" src="' + artPath(n) + '">';
  const notes = books.map(() => ({ names: {}, text: {}, raw: {}, pictures: {}, rev: {}, dirty: {}, opened: false }));
  const localKey = (i, d) => 'journal.plates.v1.' + year + '.' + (i + 1) + '.' + d;
  let view = null, busy = false, wide = null, wasY = '', failed = false, kept = false, composing = false;
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const roman = (n) => 'X'.repeat(Math.floor(n / 10)) + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][n % 10];
  const called = (i, d) => notes[i].names[d] || d + ' ' + MONTHS[i];
  const blocks = text => text.split('\n').map(s => '<p>' + (esc(s) || '<br>') + '</p>').join('');
  const unprint = root => {
    let value = '', endBlock = false;
    const visit = node => {
      if (node.nodeType === 3) {
        if (endBlock) value += '\n';
        value += node.data;
        endBlock = false;
      } else if (node.nodeName === 'BR') {
        if (node.parentNode.childNodes.length > 1 && node.nextSibling) value += '\n';
        endBlock = false;
      } else {
        const paragraph = /^(P|DIV|LI)$/.test(node.nodeName);
        if (paragraph && (node.previousSibling || endBlock)) value += '\n';
        if (paragraph) endBlock = false;
        node.childNodes.forEach(visit);
        if (paragraph) endBlock = true;
      }
    };
    root.childNodes.forEach(visit);
    return value;
  };
  // Every date keeps its own record in this browser's storage: name, writing and picture. No account, no cloud.
  // That is all the journal needs. If its starter is running, each record is copied to a file on this Mac as well. ok marks a record that is safely in its file; rev is the version of that file.
  const take = (n,d,data) => {
    delete n.names[d]; delete n.text[d]; delete n.raw[d]; delete n.pictures[d];
    if (typeof data.name === 'string' && data.name) n.names[d] = data.name.slice(0,60);
    if (typeof data.body === 'string' && data.body) { n.text[d] = blocks(data.body); n.raw[d] = data.body; }
    if (Number.isInteger(data.art) && cuts[data.art]) n.pictures[d] = data.art;
  };
  const recall = (i,d) => {
    const n = notes[i];
    try {
      const data = JSON.parse(localStorage.getItem(localKey(i,d)) || 'null') || {};
      take(n,d,data); n.rev[d] = data.rev;
      if (data.ok || data.body === undefined) delete n.dirty[d]; else n.dirty[d] = 1;
    } catch { failed = true; }
  };
  const loadMonth = i => {
    const n = notes[i];
    if (n.opened) return;
    n.opened = true;
    for (let d = 1; d <= new Date(year,i+1,0).getDate(); d++) {
      recall(i,d);
    }
  };
  const filled = (n,d) => !!(n.names[d] || n.raw[d] || n.pictures[d] != null);
  const keep = (i,d) => {
    const n = notes[i], dirty = !!n.dirty[d];
    try {
      if (!filled(n,d) && !(dirty && n.rev[d])) localStorage.removeItem(localKey(i,d));
      else localStorage.setItem(localKey(i,d), JSON.stringify({name:n.names[d],body:n.raw[d] || '',art:n.pictures[d],rev:n.rev[d],ok:dirty ? undefined : 1}));
      failed = false;
      if (!kept) { kept = true; navigator.storage?.persist?.().catch(() => {}); }   // ask the browser not to clear the journal by itself
    } catch { failed = true; }
  };
  const tell = () => {
    const bad = lost || (failed && !mac), status = pr.querySelector('.save-note');
    const message = failed && (lost || !mac) ? 'Couldn’t save here. Copy your text before closing.' : lost ? 'Saved in this browser only. Open the journal again with its starter.' : mac ? 'Saved on this Mac' : 'Saved in this browser';
    if (status) { if (status.textContent !== message) status.textContent = message; status.classList.toggle('issue', bad); }
    read.classList.toggle('save-error', failed && (lost || !mac));
  };
  const remember = (i,d) => {
    const n = notes[i];
    n.dirty[d] = (n.dirty[d] || 0) + 1; keep(i,d);
    if (mac) { clearTimeout(waiting[i + '.' + d]); waiting[i + '.' + d] = setTimeout(send, 400, i, d); }
    if (!mac || lost || failed) tell();
  };
  // Files on this Mac. mac: the starter answers. lost: it did, and then stopped.
  let mac = false, lost = false, again = 0;
  const waiting = {}, sending = {};
  const send = async (i,d) => {
    const n = notes[i], k = i + '.' + d; clearTimeout(waiting[k]);
    if (sending[k] || !n.dirty[d]) return;
    sending[k] = true; const version = n.dirty[d];
    try {
      const body = JSON.stringify({name:n.names[d],body:n.raw[d] || '',art:n.pictures[d],base:n.rev[d]});
      const day = year + '-' + String(i + 1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
      const res = await fetch('api/entries/' + day, {method:'PUT',headers:{'Content-Type':'application/json'},body,keepalive:body.length < 15000});
      if (!res.ok) throw new Error('not saved');
      n.rev[d] = (await res.json()).rev || undefined; lost = false;
      if (n.dirty[d] === version) delete n.dirty[d];
      keep(i,d); sending[k] = false;
      if (n.dirty[d]) send(i,d); else if (view && view.i === i && (!view.d || view.d === d)) tell();
    } catch { sending[k] = false; lost = true; tell(); clearTimeout(again); again = setTimeout(pull, 5000); }
  };
  // Bring in what the files hold. Anything written here that has not reached its file yet goes there first.
  const pull = async () => {
    if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;   // anywhere else, this browser's own storage is the journal
    let files;
    try { const res = await fetch('api/entries/' + year), data = res.ok && await res.json(); if (!data || !data.journal) throw new Error('no starter'); files = data.entries; }
    catch { if (mac) { lost = true; tell(); clearTimeout(again); again = setTimeout(pull, 5000); } return; }
    mac = true; if (lost) { lost = false; tell(); }
    const none = !Object.keys(files).length;
    for (let i = 0; i < 12; i++) {
      loadMonth(i); const n = notes[i]; let changed = false;
      for (let d = 1; d <= new Date(year,i+1,0).getDate(); d++) {
        const file = files[year + '-' + String(i + 1).padStart(2,'0') + '-' + String(d).padStart(2,'0')];
        if (file?.unreadable || sending[i + '.' + d]) continue;
        // The whole year's folder is gone but the entries are still here: write them out again.
        if (none && !n.dirty[d] && filled(n,d)) { n.dirty[d] = 1; n.rev[d] = undefined; }
        if (n.dirty[d]) { send(i,d); continue; }
        if (file ? file.rev === n.rev[d] : !filled(n,d)) continue;
        const open = view && view.i === i && view.d === d; if (open && busy) continue;
        take(n,d,file || {}); n.rev[d] = file?.rev; keep(i,d); changed = true;
        if (open) fill();
      }
      if (changed && view && view.i === i && !view.d && !busy && !inside.querySelector('input.nm')) fill();
    }
  };
  pull(); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  const row = (i,d) => '<li data-ch="' + d + '"><button type="button" class="go"><span class="num">' + roman(d) + '.</span><span class="nm">' + esc(called(i,d)) + '</span>' + (notes[i].text[d] ? '<span class="signed" aria-label="Written">⁕</span>' : '') + '</button><button type="button" class="ed" aria-label="Edit the name of chapter ' + roman(d) + '">Edit</button></li>';
  const rows = (i,a,b) => { let o = ''; for (let d=a; d<=b; d++) o+=row(i,d); return '<ol>' + o + '</ol>'; };
  const headed = (i,t,second) => '<div class="toc-title">' + botanical(second?15:13) + '<h2>' + t + '</h2>' + botanical(second?16:14) + '</div>';
  const backLink = '<button type="button" class="back">Back to contents</button>', outLink = '<button type="button" class="back out">Back to shelf</button>';
  const runningHead = label => '<div class="running"><i>' + label + '</i></div>';
  const plateNo = (i,d) => notes[i].pictures[d] ?? (i + d - 1) % cuts.length;
  const picture = (i,d) => {
    const [id, name] = cuts[plateNo(i,d)];
    return '<button type="button" class="plate" title="Next illustration" aria-label="Change illustration. Now showing ' + esc(name) + '"><img class="engraving cut-' + id + '" draggable="false" alt="' + esc(name) + '" src="' + artPath(id) + '"><span class="change">Change illustration</span></button>';
  };
  const lead = (i,d) => {
    const date = new Date(year,i,d), name = esc(called(i,d));
    const wd = date.toLocaleDateString('en-GB',{weekday:'long'});
    const when = notes[i].names[d] ? wd + ', ' + d + ' ' + MONTHS[i] + ' ' + year : wd + ', ' + year;
    return '<section class="lead">' + runningHead('Volume ' + roman(i+1) + '.') +
      '<div class="frontispiece">' + picture(i,d) + '<h2>' + name + '</h2><div class="weekday">' + when + '</div></div>' +
      '<div class="return">' + backLink + '</div></section>';
  };
  const leftOf = (i,d) => d ? lead(i,d) : headed(i,MONTHS[i]) + rows(i,1,Math.ceil(new Date(year,i+1,0).getDate()/2)) + '<div class="return">' + outLink + '</div>';
  const rightOf = (i,d) => {
    const days = new Date(year,i+1,0).getDate();
    if (!d) return g.small ? '<div class="running mobile-date">' + outLink + '</div>' + headed(i,MONTHS[i]) + rows(i,1,days) : headed(i,'Contents',true) + rows(i,Math.ceil(days/2)+1,days);
    const label = 'Chapter ' + roman(d) + ', ' + esc(called(i,d));
    return '<div class="running mobile-date">' + backLink + '<i>' + d + ' ' + MONTHS[i] + '</i></div>' +
      runningHead(MONTHS[i] + '.') +
      '<div class="manuscript"><div class="crown" aria-hidden="true"></div><div class="mobile-cut">' + picture(i,d) + '</div>' +
      '<h2 class="chapter-number">Chapter ' + roman(d) + '.</h2>' +
      (notes[i].names[d] ? '<i class="chapter-sub">' + esc(called(i,d)) + '</i>' : '') +
      '<div class="write" contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + label + '" aria-placeholder="Begin writing" spellcheck="false">' +
        (notes[i].text[d] || '<p><br></p>') + '</div></div>' +
      '<div class="save-note' + (failed && !mac?' issue':'') + '" role="status">' + (failed && !mac ? 'Storage unavailable. Copy your entry before closing.' : '') + '</div>';
  };
  const setInitial = w => {
    if (!w) return;
    const first = w.firstChild;
    const text = first?.textContent || '';
    w.classList.toggle('has-initial', /^[A-Za-z](?![\u0300-\u036f])/.test(text));
    w.classList.toggle('blank', !w.textContent && w.childNodes.length<=1 && w.querySelectorAll('br').length<2);
  };
  const fill = () => {
    pl.innerHTML = leftOf(view.i,view.d);
    pr.innerHTML = rightOf(view.i,view.d);
    pr.classList.toggle('paper',!!view.d);
    setInitial(pr.querySelector('.write'));
    wide = !g.small;
  };
  // The paper and prints are large. Fetch and decode them before a book is opened, so the cover never waits.
  const warmed = [];
  const warm = srcs => srcs.forEach(src => { const im = new Image(); im.src = src; warmed.push(im); im.decode?.().catch(() => {}); });
  setTimeout(() => warm(['art/paper.png','art/griffins.png',...['13','14','15','16'].map(artPath),...cuts.map(c => artPath(c[0]))]), 1200);
  // Changing a picture never rebuilds the editor or moves its selection.
  const switchArt = () => {
    if (!view?.d || busy) return;
    const {i,d} = view;
    notes[i].pictures[d] = (plateNo(i,d)+1)%cuts.length;
    const [id,name] = cuts[plateNo(i,d)];
    for (const btn of spread.querySelectorAll('.plate')) {
      const image = btn.querySelector('img');
      image.className = 'engraving cut-'+id;
      image.alt = name;
      image.src = artPath(id);
      btn.setAttribute('aria-label','Change illustration. Now showing '+name);
    }
    remember(i,d);
  };
  let running = [], after = null;
  const play = (n, frames, ms, easing, delay = 0) => { const a = n.animate(frames, { duration: ms, delay, easing, fill: 'both' }); running.push(a); return a; };
  const GLIDE = 'cubic-bezier(0.77, 0, 0.175, 1)', SETTLE = 'cubic-bezier(0.32, 0.72, 0, 1)', FLAT = 'translate(0px,0px) scale(1,1)';
  // Nothing you press is ignored. Mid-motion, the motion hurries to its end and your request follows at once.
  const run = (f) => { if (!busy) return f(); after = f; running.forEach((a) => { a.playbackRate = 4; }); };
  const settled = () => { busy = false; running = []; const f = after; after = null; if (f) { f(); return true; } return false; };
  // One leaf, hinged on the spine, with something printed on each side.
  const leaf = (front, back, bare) => {
    const n = document.createElement('div'); n.className = 'leaf' + (bare ? ' bare' : ''); n.inert = true;
    [front, back].forEach((x, k) => { const f = document.createElement('div'); f.className = k ? 'face rear' : 'face'; f.append(x); const s = document.createElement('span'); s.className = 'dim'; f.append(s); n.append(f); });
    spread.append(n); return n;
  };
  const swing = async (n, from, to, ms, delay = 0) => {
    const dims = [...n.querySelectorAll('.dim')].map((x) => play(x, [{ opacity: 0 }, { opacity: n.classList.contains('bare') ? .12 : .22 }, { opacity: 0 }], ms, 'ease-in-out', delay));
    await play(n, [{ transform: 'perspective(2600px) rotateY(' + from + 'deg)' }, { transform: 'perspective(2600px) rotateY(' + to + 'deg)' }], ms, GLIDE, delay).finished; dims.forEach((x) => x.cancel());
  };
  const copy = (page) => { const c = page.cloneNode(true); c.style.visibility = 'visible'; return c; };
  const face = (i) => { const e = parseFloat(getComputedStyle(spread).fontSize) * .5, c = document.createElement('div'); c.className = 'boards'; c.append(skin(i, pr.offsetWidth + e, pr.offsetHeight + 2 * e)); return c; };
  // Where the closed book stands on the shelf, as a transform of the open one.
  const onShelf = (i, cover) => {
    const b = turn[i], k = stage.getBoundingClientRect().width / g.W || 1, s = (b.o > .9 ? b.cover : b.spine).getBoundingClientRect(), S = spread.getBoundingClientRect(), T = cover.getBoundingClientRect();
    const w = b.w * g.h * k, h = b.h * g.h * k, x = s.left + s.width / 2 - w / 2, y = s.bottom - h, sx = w / T.width, sy = h / T.height;
    return 'translate(' + (x - S.left - sx * (T.left - S.left)) / k + 'px,' + (y - S.top - sy * (T.top - S.top)) / k + 'px) scale(' + sx + ',' + sy + ')';
  };
  const clear = (o, ms) => [shelf, title].forEach((n) => { const was = getComputedStyle(n).opacity; n.style.opacity = o; if (ms) n.animate([{ opacity: was }, { opacity: o }], { duration: ms, easing: 'ease-out' }); });
  const show = (i, d) => { loadMonth(i); view = { i, d }; inside.style.visibility = 'visible'; inside.style.setProperty('--cloth', CLOTH[i]); read.setAttribute('aria-label', MONTHS[i]); fill(); read.scrollTop = 0; };
  const penAt = () => { const w = pr.querySelector('.write'); if (!w) return; w.focus({ preventScroll: true }); const last = w.lastElementChild || w; const r = document.createRange(); r.selectNodeContents(last); r.collapse(!last.textContent); const s = w.getRootNode().getSelection?.() || getSelection(); s.removeAllRanges(); s.addRange(r); };
  const bar = document.querySelector('meta[name="theme-color"]'), cream = bar.content;
  const enter = (i) => { if (i >= 0) stage.style.setProperty('--room', ROOM[i]); stage.classList.toggle('reading', i >= 0); bar.content = i >= 0 ? ROOM[i] : cream; };
  const openBook = async (i) => {
    if (busy || view) return; busy = true; wasY = el.style.overflowY; el.style.overflowY = 'hidden'; shelf.inert = true; show(i, 0); enter(i);
    if (calm.matches) { clear(0); await play(inside, [{ opacity: 0 }, { opacity: 1 }], 200, 'ease').finished; }
    else {
      read.classList.add('moving'); pl.style.visibility = 'hidden';
      const cover = face(i), n = leaf(cover, copy(pl)), from = onShelf(i, cover);
      spots[i].style.opacity = 0; clear(0, 260);
      // One gesture: the cover is already turning while the book is still on its way.
      const fly = play(spread, [{ transform: from }, { transform: FLAT }], 780, SETTLE); await Promise.all([fly.finished, swing(n, 0, -180, 720, 160)]);
      pl.style.visibility = ''; n.remove(); fly.cancel(); read.classList.remove('moving');
    }
    if (!settled()) refit(); if (view && !busy) read.focus({ preventScroll: true });
  };
  const closeBook = async () => {
    if (busy || !view) return; busy = true; const i = view.i; read.scrollTop = 0; enter(-1);
    const b = turn[i]; front = i; next = null; b.o = 1; b.v = 0; place();
    if (calm.matches) { clear(1); await play(inside, [{ opacity: 1 }, { opacity: 0 }], 160, 'ease').finished; inside.getAnimations().forEach((x) => x.cancel()); }
    else {
      read.classList.add('moving');
      const cover = face(i), n = leaf(cover, copy(pl)), to = onShelf(i, cover);
      pl.style.visibility = 'hidden';
      const fly = play(spread, [{ transform: FLAT }, { transform: to }], 560, GLIDE, 100); setTimeout(() => clear(1, 320), 200);
      await swing(n, -180, 0, 440); pr.style.visibility = 'hidden'; await fly.finished; clear(1);
      spots[i].style.opacity = 1; inside.style.visibility = 'hidden'; n.remove(); fly.cancel(); pl.style.visibility = pr.style.visibility = ''; read.classList.remove('moving');
    }
    spots[i].style.opacity = 1; inside.style.visibility = 'hidden'; pl.innerHTML = pr.innerHTML = ''; view = null; shelf.inert = false; el.style.overflowY = wasY; el.focus({ preventScroll: true });
    next = { i: -1, t: performance.now() + 500 };
    settled();
  };
  const turnTo = async (d) => {
    if (busy || !view) return; busy = true; const was = view.d, ahead = !!d; read.scrollTop = 0;
    if (calm.matches) { view.d = d; fill(); await play(spread, [{ opacity: 0 }, { opacity: 1 }], 200, 'ease').finished; }
    else {
      read.classList.add('moving'); const oldL = copy(pl), oldR = copy(pr); view.d = d; const newL = copy(pl); newL.innerHTML = leftOf(view.i, d); let n;
      if (ahead) { pr.innerHTML = rightOf(view.i, d); pr.classList.add('paper'); setInitial(pr.querySelector('.write')); n = leaf(oldR, newL, true); penAt(); await swing(n, 0, -180, 560); pl.innerHTML = leftOf(view.i, d); }
      else { const newR = copy(pr); newR.innerHTML = rightOf(view.i, 0); newR.classList.remove('paper'); pl.innerHTML = leftOf(view.i, 0); n = leaf(newR, oldL, true); await swing(n, -180, 0, 460); fill(); }
      n.remove(); read.classList.remove('moving');
    }
    if (settled()) return; refit(); if (d) { if (document.activeElement !== pr.querySelector('.write')) penAt(); } else { const b = !g.small && pl.querySelector('[data-ch="' + was + '"] .go') || pr.querySelector('[data-ch="' + was + '"] .go'); if (b && b.offsetParent) b.focus({ preventScroll: !g.small }); else read.focus(); }
  };
  // Rename a chapter where it stands. Enter or a click elsewhere keeps the new name, Escape leaves the old one, an empty name brings the date back.
  const rename = (li) => {
    const d = +li.dataset.ch, i = view.i; let done = false;
    li.innerHTML = '<span class="num">' + roman(d) + '.</span><input class="nm" maxlength="60" aria-label="Name of chapter ' + roman(d) + '"><button type="button" class="ed on">Save</button>';
    const box = li.querySelector('input'); box.value = called(i, d); box.focus(); box.select();
    const finish = (keep, stay) => {
      if (done) return; done = true;
      if (keep) { const t = box.value.trim(); if (!t || t === d + ' ' + MONTHS[i]) delete notes[i].names[d]; else notes[i].names[d] = t; remember(i,d); }
      const s = document.createElement('ol'); s.innerHTML = row(i, d); const fresh = s.firstElementChild; li.replaceWith(fresh); if (stay) fresh.querySelector('.ed').focus();
    };
    box.addEventListener('blur', () => finish(true)); li.querySelector('.ed').addEventListener('pointerdown', (e) => { e.preventDefault(); }); li.querySelector('.ed').addEventListener('click', (e) => { e.stopPropagation(); finish(true, true); });
    box.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); finish(true, true); } if (e.key === 'Escape') { e.stopPropagation(); finish(false, true); } });
  };
  inside.addEventListener('click', (e) => {
    const t = e.target, li = t.closest('[data-ch]'); if (!view) return;
    if (li && t.closest('.ed:not(.on)')) { const d = li.dataset.ch; return run(() => { const now = inside.querySelector('.pg:not([style*="hidden"]) [data-ch="' + d + '"]'); if (now) rename(now); }); }
    if (li && t.closest('.go')) { const d = +li.dataset.ch; return void run(() => turnTo(d)); }
    if (t.closest('.plate')) { switchArt(); return; }
    if (t.closest('.out')) return void run(closeBook);
    if (t.closest('.back')) return void run(() => turnTo(0));
    if (view.d && pr.contains(t) && !t.closest('.write, .lead')) return penAt();
    if (!view.d && !t.closest('.pg, .leaf')) run(closeBook);
  });
  inside.addEventListener('keydown', (e) => { if (e.key === 'Escape' && view && !e.isComposing) { e.preventDefault(); run(() => { if (!view) return; if (view.d) turnTo(0); else closeBook(); }); } });
  // Write native paragraphs. Apply the carved initial with CSS, outside the saved text.
  inside.addEventListener('focusin', e => {
    if (e.target.matches('.write')) document.execCommand('defaultParagraphSeparator',false,'p');
  });
  inside.addEventListener('beforeinput', e => {
    if (e.target.closest('.write') && /^format/.test(e.inputType)) e.preventDefault();
  });
  inside.addEventListener('paste', e => {
    if (!e.target.closest('.write')) return;
    e.preventDefault();
    document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n'));
  });
  inside.addEventListener('drop', e => { if (e.target.closest('.write')) e.preventDefault(); });
  // A freshly typed glyph settles into the paper. No spans, selection rewrites or delays.
  let drying;
  const freshInk = e => {
    if (calm.matches || !globalThis.CSS?.highlights || !globalThis.Highlight ||
        e.inputType !== 'insertText' || e.isComposing || !e.data) return;
    const s = e.target.getRootNode().getSelection?.() || getSelection();
    const n = s?.focusNode, end = s?.focusOffset;
    if (n?.nodeType !== 3 || end < e.data.length || !e.target.contains(n)) return;
    const r = document.createRange();
    r.setStart(n,end-e.data.length); r.setEnd(n,end);
    const ink = new Highlight(r);
    CSS.highlights.set('journal-wet-ink',ink);
    clearTimeout(drying);
    drying = setTimeout(() => {
      if (CSS.highlights.get('journal-wet-ink') === ink) CSS.highlights.delete('journal-wet-ink');
    },240);
  };
  const noteInput = e => {
    const w = e.target.closest('.write');
    if (!view?.d || !w || !pr.contains(w)) return;
    const {i,d} = view;
    if (!e.isComposing) { setInitial(w); freshInk(e); }
    const text = unprint(w);
    if (text.trim()) { notes[i].raw[d] = text; notes[i].text[d] = blocks(text); }
    else { delete notes[i].raw[d]; delete notes[i].text[d]; }
    composing = e.isComposing; if (!composing) remember(i,d);
  };
  inside.addEventListener('input', noteInput);
  inside.addEventListener('compositionend', noteInput);
  // The same journal open in a second tab: take over what was written there, unless this page is being edited.
  addEventListener('storage', (e) => {
    const k = e.key && e.key.split('.'), pre = 'journal.plates.v1.' + year + '.'; if (!k || !e.key.startsWith(pre)) return;
    const i = k[4] - 1, d = +k[5]; if (!notes[i]?.opened || !d) return;
    const here = view && !busy && view.i === i && (view.d ? view.d === d : true), typing = inside.querySelector('.write:focus, input.nm');
    if (here && view.d && typing) return;
    recall(i,d); if (here && !typing) fill();
  });
  // Leaving the page in the middle of a composed character still keeps it.
  addEventListener('pagehide', () => {
    if (view?.d && composing) remember(view.i,view.d);
    if (mac) notes.forEach((n,i) => Object.keys(n.dirty).forEach((d) => send(i,+d)));
  });
  const refit = () => {
    if (view && !busy && wide === g.small) {
      if (!view.d) fill();
      else wide = !g.small;
    }
  };

  // A new window size keeps your place in the scroll, so settled books stay settled.
  const resized = () => { measure(); if (fins.length) { build(); if (closed > 0) { shut(closed); if (closed === 1) wheel(wanted); } } el.scrollTop = pos * el.clientHeight; refit(); }; addEventListener('resize', resized);
  measure(); document.fonts.ready.then(measure);
  // Counted in screens of scroll: the shelf is complete at 2 and rests until 2.6, the books are collected at 4.8, the wheel is open at 6.
  // Until REST nothing on the shelf changes, so the books can be looked at in peace.
  const stops = [0, 2, 6], REST = 2.58, LEAVE = 2.6;
  // The bar travels along the same scroll, slowly enough to watch. Any scroll or touch takes over.
  let trip = null;
  const travel = (to, now) => {
    const from = el.scrollTop, far = Math.abs(to - from) / el.clientHeight;
    if (calm.matches || far < .01) { trip = null; el.scrollTop = to; return false; }
    trip = { from, to, t0: now, ms: Math.max(300, (to > from ? 1050 : 500) * far) }; return true;
  };
  // The shelf is a stopping place. A scroll that began on another page ends here, however hard it was.
  // The next one leaves, and once it has, the journey finishes by itself: it never stops half way.
  let gate = null, touching = false, moved = 0, way = 0, seen = 0, wheeled = 0, push = 0;
  const gesture = (touch) => { const at = el.scrollTop / (el.clientHeight || 1); gate = at < 1.99 ? { way: 1, touch } : at > LEAVE ? { way: -1, touch } : null; };
  el.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaY);
    if (e.timeStamp - wheeled > 160) gesture(false);
    else if (gate?.at && e.timeStamp - gate.at > 600 && d > push * 1.6 + 8) gate = null;   // a second push, while the first still coasts
    wheeled = e.timeStamp; push = d;
  }, { passive: true });
  el.addEventListener('keydown', (e) => { if (!e.repeat) gesture(false); });
  el.addEventListener('touchstart', () => { touching = true; gesture(true); }, { passive: true });
  ['touchend', 'touchcancel'].forEach((t) => el.addEventListener(t, (e) => { touching = e.touches.length > 0; }, { passive: true }));
  const settle = (now) => {
    const h = el.clientHeight || 1; let at = el.scrollTop / h;
    if (trip || view) { seen = at; return; }
    if (gate && (at - 2) * gate.way > 0) {
      gate.at ??= now;
      if (!gate.touch && now - gate.at > 1800) gate = null; else { el.scrollTop = 2 * h; at = 2; moved = now; }
    }
    if (Math.abs(at - seen) > .0005) { way = Math.sign(at - seen); moved = now; }
    seen = at; const quiet = now - moved;
    if (touching || !moved || quiet < 250) return;
    gate = null;
    if (at > 1.8 && at < 1.998) travel(2 * h, now);
    else if (at > 2.002 && at < LEAVE) { if (quiet > 900) { el.scrollTop = 2 * h; seen = 2; } }   // a small scroll is forgotten
    else if (at >= LEAVE && at < 5.99) travel(way > 0 || at > 5.6 ? 6 * h : 2 * h, now);
  };
  // Drag (or swipe sideways) to spin the wheel. Point at a cover, or tap it, to see it up front.
  let grab = null, over = -1;
  const finAt = (e) => { if (solid) { const r = back.getBoundingClientRect(), k = r.width / back.clientWidth || 1; return solid.pick((e.clientX - r.left) / k, (e.clientY - r.top) / k, over); } const n = e.target.closest && e.target.closest('[data-fin]'); return n ? +n.dataset.fin : -1; };
  back.addEventListener('pointerdown', (e) => { if (fanned < 1) return; grab = { x: e.clientX, moved: 0, t: performance.now() }; });
  back.addEventListener('pointermove', (e) => {
    if (grab) {
      const dx = e.clientX - grab.x, now = performance.now(); grab.x = e.clientX; grab.moved += Math.abs(dx);
      if (grab.moved > 5) { if (!grab.on) { grab.on = true; back.setPointerCapture(e.pointerId); back.style.cursor = 'grabbing'; over = -1; } const by = dx * 90 / w3.R; spin += by; pace = mix(pace, by / Math.max(.008, (now - grab.t) / 1000), .4); }
      grab.t = now; return;
    }
    if (e.pointerType !== 'touch') over = fanned === 1 ? finAt(e) : -1;
  });
  const drop = (e) => { if (grab && !grab.on && e.type === 'pointerup' && e.pointerType === 'touch') { const i = finAt(e); over = i === over ? -1 : i; } if (grab && performance.now() - grab.t > 90) pace = 0; grab = null; back.style.cursor = 'grab'; };
  back.addEventListener('pointerup', drop); back.addEventListener('pointercancel', drop);
  back.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') over = -1; });
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault(); if (view) { run(() => { if (!view) { if (i !== 1) a.click(); return; } closeBook().then(() => { if (i !== 1) a.click(); }); }); return; }
    const to = Math.min(stops[i] * el.clientHeight, el.scrollHeight - el.clientHeight);
    if (travel(to, performance.now())) { bound = i; tab(); } else bound = -1;
  }));
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((t) => el.addEventListener(t, () => { trip = null; if (bound >= 0) { bound = -1; tab(); } }, { passive: true }));
  // Hover (or tap, or Tab key) turns a book to its cover, once all the books have landed.
  const bookAt = (e) => books.indexOf(e.target.closest ? e.target.closest('[data-book]') : null);
  let next = null, finger = false;
  const between = (e) => {
    const r = spots.map((x) => x.firstElementChild.nextElementSibling.firstElementChild.getBoundingClientRect()).filter((q) => e.clientY > q.top && e.clientY < q.bottom);
    return r.some((q) => q.right <= e.clientX) && r.some((q) => q.left >= e.clientX);
  };
  const ask = (i, at, wait) => { if (!next || next.i !== i) next = { i, t: at + wait }; };
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const i = bookAt(e); point = { cx: e.clientX, cy: e.clientY };
    if (i < 0 && front >= 0 && between(e)) { next = null; return; }   // in a gap between two books: leave the open one open
    ask(i, performance.now(), i < 0 ? 140 : 50);
  });
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { point = null; ask(-1, performance.now(), 140); } });
  stage.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
  stage.addEventListener('click', (e) => { const i = bookAt(e); if (i >= 0) e.preventDefault(); if (view) return; if (i >= 0 && (!finger || i === front) && shown > .985 && pos < REST) { openBook(i); return; } if (finger) { point = null; next = { i, t: 0 }; } });
  stage.addEventListener('focusin', (e) => { const i = bookAt(e); if (i >= 0 && e.target.matches(':focus-visible')) { point = null; next = { i, t: 0 }; } });
  stage.addEventListener('focusout', (e) => { if (bookAt(e) >= 0 && !point) next = { i: -1, t: 0 }; });
  // Follow the scroll with a little glide, both down and up.
  let last = 0;
  const step = (now) => {
    if (trip) { const u = clamp((now - trip.t0) / trip.ms); el.scrollTop = mix(trip.from, trip.to, u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)); if (u === 1) trip = null; }
    settle(now);
    const goal = el.scrollTop / (el.clientHeight || 1), dt = Math.min(100, now - last); last = now;
    const was = pos; pos = calm.matches || Math.abs(goal - pos) < .0008 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 110));
    if (!calm.matches) {   // However fast the scroll, the collecting is never skipped: it plays at a pace the eye can follow.
      if (pos > REST && was < 6) pos = Math.min(pos, Math.max(was, REST) + dt * .00085); if (pos < was && was > REST) pos = Math.max(pos, was - dt * .0024);
      if (was <= REST && pos > REST && turn.some((b) => b.o > .01)) pos = REST;   // an open book closes first
    }
    const wait = solid === false ? 9 : !calm.matches && !(solid && fins.length && solid.dressed()) ? 2.6 : !(solid && solid.ready()) ? 4.85 : 9;
    if (pos > wait) {   // the shelf waits for its solid books, the pile for the last covers, though not for ever
      pos = wait; patience += dt; if (patience > 9000) flat();
    }
    const p = clamp(pos / 2), c = pos > 4.798 ? 1 : part(pos, 2.6, 4.8), f = pos > 5.997 ? 1 : part(pos, 4.9, 6);
    if (bound >= 0 && !trip && pos === goal) bound = -1;   // arrived: the bookmark follows the scroll again
    if (p !== shown) draw(p);
    if (c !== closed) shut(c);
    if (pos > 1.2 && !fins.length) build();
    if (pos > .4) solidify();
    if (solid && fins.length && !seenOnce) {   // everything is loaded, and drawn once unseen, before it is needed
      if (!solid.ready()) solid.prepare(spin, trip ? 1 : 2); else { seenOnce = true; if (c <= 0) solid.frame({ f: 1, spin, dt: 0, over: -1, calm: calm.matches }); }
    }
    if (c > 0) {
      const calmly = calm.matches || over >= 0 || (grab && grab.on) ? 0 : 7, s = Math.min(.05, dt / 1000);   // 7 degrees a second; it waits while you look
      if (f < 1) { over = -1; pace = 0; } else if (!(grab && grab.on)) { pace += (calmly - pace) * (1 - Math.exp(-s * (over >= 0 ? 9 : 2))); spin += pace * s; }
      lift(over); if (c === 1 && (f < 1 ? f !== fanned : true)) wheel(calm.matches ? 1 : f, dt / 1000);
    }
    if (shown < .97 || pos >= REST) { front = -1; next = null; } else if (next && now >= next.t && shown > .985) { front = next.i; next = null; }
    let busy = false; const s = Math.min(.033, dt / 1000);
    turn.forEach((b, i) => {
      const want = +(i === front); if (b.o === want && !b.v) return;
      busy = true; b.v += (49 * (want - b.o) - 14 * b.v) * s; b.o += b.v * s;   // the approved turn: a spring with no bounce
      if (calm.matches || (Math.abs(want - b.o) < .0005 && Math.abs(b.v) < .005)) { b.o = want; b.v = 0; }
    });
    if (busy) place();
    // The shelf can slide under a cursor that is standing still: turn the book it now rests on.
    else if (front < 0 && point && !next && shown > .985 && pos < REST) { const i = bookAt({ target: el.getRootNode().elementFromPoint(point.cx, point.cy) || el }); if (i >= 0) ask(i, now, 50); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  // New pictures every 3 seconds, starting from a random set.
  let now = slots.map(() => Math.floor(Math.random() * 3));
  slots.forEach((s, i) => s.forEach((im, n) => { im.style.opacity = +(n === now[i]); }));
  const swap = (i) => {
    if (i === 1 && veil.classList.contains('on')) return;   // the picture that became the card waits for it
    const old = slots[i][now[i]]; now[i] = (now[i] + 1 + Math.floor(Math.random() * 2)) % 3;
    const next = slots[i][now[i]]; old.style.zIndex = 0; next.style.zIndex = 1; next.style.opacity = 1;
    next.animate([{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }).onfinish = () => { old.style.opacity = 0; };
  };
  setInterval(() => { if (calm.matches || shown > .2) return; slots.forEach((s, i) => setTimeout(swap, i * 180, i)); }, 3000);

  // The guide. The picture showing in the headline lifts out and grows into a card; closing plays the same path backwards.
  const veil = $('[data-veil]')[0], card = $('[data-card]')[0], crop = $('[data-crop]')[0], guide = $('[data-words]')[0], nav = $('.running-nav')[0], GUIDE = 'my-journal-guide-opened';
  const lifting = 'cubic-bezier(0.32, 0.72, 0, 1)'; let fresh = true, moving = false, hopping = 0;
  try { fresh = !localStorage.getItem(GUIDE); } catch {}
  const known = () => { fresh = false; clearTimeout(hopping); poster.classList.remove('fresh'); poster.setAttribute('aria-label', 'How to use this journal'); };
  if (fresh) poster.classList.add('fresh'); else known();
  // Two hops, the second smaller, then a rest. The first click ends it for good.
  const hop = () => {
    if (!fresh) return; hopping = setTimeout(hop, 4200);
    if (calm.matches || shown > .01 || document.hidden || poster.matches(':hover')) return;
    poster.animate([
      { translate: '0 0', scale: '1 1', rotate: '0deg', easing: 'ease-out' }, { translate: '0 0', scale: '1.04 .93', rotate: '0deg', offset: .12, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { translate: '0 -24%', scale: '.98 1.03', rotate: '-2.5deg', offset: .32, easing: 'cubic-bezier(.6,0,.8,.3)' }, { translate: '0 0', scale: '1.05 .92', rotate: '0deg', offset: .5, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { translate: '0 -10%', scale: '1 1.01', rotate: '1.5deg', offset: .68, easing: 'cubic-bezier(.6,0,.8,.3)' }, { translate: '0 0', scale: '1.02 .97', rotate: '0deg', offset: .84, easing: 'ease-out' }, { translate: '0 0', scale: '1 1', rotate: '0deg' }], { duration: 1050 });
  };
  if (fresh) hopping = setTimeout(hop, 1600);
  // Closed, the card lies exactly on the picture and shows nothing but the picture. The paper unrolls from under it on the way.
  const WHOLE = { transform: 'translate(0px,0px) scale(1)', clipPath: 'inset(0 0 0px 0 round 10px)' };
  const folded = () => {
    const a = poster.getBoundingClientRect(), b = card.getBoundingClientRect(), k = a.width / b.width;
    return { transform: 'translate(' + (a.x - b.x) + 'px,' + (a.y - b.y) + 'px) scale(' + k + ')', clipPath: 'inset(0 0 ' + (b.height - crop.offsetHeight) + 'px 0 round ' + parseFloat(getComputedStyle(poster).borderTopLeftRadius) / k + 'px)' };
  };
  const held_ = (on) => { nav.inert = title.inert = on; el.style.overflowY = on ? 'hidden' : ''; };
  const openGuide = () => {
    if (moving || veil.classList.contains('on')) return;
    known(); try { localStorage.setItem(GUIDE, '1'); } catch {}
    poster.getAnimations().forEach((a) => a.cancel());
    $('[data-verb]')[0].textContent = g.small || !matchMedia('(any-hover: hover)').matches ? 'Tap' : 'Click';
    const twin = slots[1][now[1]].cloneNode(); twin.removeAttribute('data-pic'); twin.alt = ''; twin.style.opacity = 1; crop.replaceChildren(twin);
    veil.classList.add('on');
    if (calm.matches) card.animate([{ opacity: 0 }, { opacity: 1 }], 200);
    else { card.animate([folded(), WHOLE], { duration: 560, easing: lifting }); guide.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 180, easing: 'ease-out', fill: 'backwards' }); }
    poster.classList.add('away'); held_(true); card.focus({ preventScroll: true });
  };
  const closeGuide = async () => {
    if (moving || !veil.classList.contains('on')) return; moving = true; veil.classList.add('going');
    const back_ = calm.matches ? card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }) : card.animate([WHOLE, folded()], { duration: 380, easing: lifting, fill: 'forwards' });
    if (!calm.matches) guide.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    await back_.finished; poster.classList.remove('away'); veil.classList.remove('on', 'going'); [card, guide].forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
    held_(false); moving = false; poster.focus({ preventScroll: true });
  };
  poster.addEventListener('click', openGuide);
  veil.addEventListener('click', (e) => { if (!card.contains(e.target)) closeGuide(); });
  veil.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeGuide(); } });
  $('[data-begin]')[0].addEventListener('click', async () => { await closeGuide(); el.focus({ preventScroll: true }); links[1].click(); });

  el.focus({ preventScroll: true });   // so the arrow keys and Space scroll straight away
})();
