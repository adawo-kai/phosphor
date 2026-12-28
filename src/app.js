const { gsap, ScrollTrigger, ScrambleTextPlugin, Lenis, Flickity } = window;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const quart = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2;
if (!gsap || !ScrollTrigger || !ScrambleTextPlugin || !Lenis) document.documentElement.classList.add('bare'); else start();

function start() {
gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);
history.scrollRestoration = 'manual'; scrollTo(0, 0);
const setVh = () => document.documentElement.style.setProperty('--vh', innerHeight * .01 + 'px');
setVh(); addEventListener('resize', setVh);

// ——— text: every decoding element becomes words and characters, a plain copy stays for screen readers
function split(el) {
  const plain = el.cloneNode(true); plain.querySelectorAll('br').forEach(b => b.replaceWith(' '));
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = plain.textContent.replace(/\s+/g, ' ').trim();
  const view = document.createElement('span'); view.ariaHidden = 'true'; view.append(...el.childNodes);
  const out = [];
  (function walk(n) {
    [...n.childNodes].forEach(k => {
      if (k.nodeType === 3) {
        const f = document.createDocumentFragment();
        k.textContent.replace(/\s+/g, ' ').split(/( )/).forEach(p => {
          if (!p) return;
          if (p === ' ') return f.append(' ');
          const w = document.createElement('span'); w.className = 'w';
          [...p].forEach(ch => { const c = document.createElement('span'); c.className = 'c'; c.dataset.o = c.textContent = ch; w.append(c); out.push(c); });
          f.append(w);
        });
        k.replaceWith(f);
      } else if (k.nodeName.toLowerCase() === 'svg') out.push(k);
      else if (k.nodeType === 1) walk(k);
    });
  })(view);
  el.append(sr, view); el._c = out; el.classList.add('dc');
  return el;
}
const letters = a => a.filter(c => c.dataset.o);
const reset = a => { gsap.killTweensOf(a); letters(a).forEach(c => c.textContent = c.dataset.o); };
const show = el => { reset(el._c); gsap.set(el._c, { opacity: 1 }); };
const hide = el => { reset(el._c); gsap.set(el._c, { opacity: 0 }); };
function decode(el, S, duration = .3, revealDelay = .2) {
  if (RM) return show(el);
  hide(el);
  el._c.forEach((c, i) => {
    gsap.set(c, { opacity: 1, delay: i * S });
    if (c.dataset.o) gsap.to(c, { duration, delay: i * S, scrambleText: { text: '{original}', speed: 0, chars: '01', tweenLength: false, revealDelay } });
  });
}
const again = c => { reset([c]); gsap.set(c, { opacity: 1 }); if (c.dataset.o && !RM) gsap.to(c, { duration: .3, scrambleText: { text: c.dataset.o, speed: 0, chars: '01', tweenLength: false, revealDelay: .2 } }); };
$$('[data-ts],[data-dc],[data-m],.ab').forEach(split);
$$('[data-hover-scramble]').forEach(a => a.addEventListener('mouseenter', () => [...a.querySelectorAll('.c')].forEach((c, i) => setTimeout(again, 20 * i, c))));

// ——— smooth scroll
const lenis = new Lenis({ duration: 1, smoothWheel: !RM });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
lenis.stop();

// ——— hero
const header = $('.home-header'), main = $('main'), loopBox = $('.loop'), loop = $('.loop video'), wrap = $('.dive'), vDive = $('.v-dive'), vBack = $('.v-back'), shade = $('.shade'), boot = $('.boot'), hit = $('.hit'), corner = $('.corner'), skip = $('.skip'), hair = $('.hair'), about = $('.about'), ab = $('.ab');
const [ln1, ln2] = $$('.ln'), extras = [corner, skip, hair];
let state = 'boot', tl, auto, gen = 0, free = 0, topSince = 0, dived = 0;
const now = () => performance.now() / 1000;
const setState = s => { document.body.dataset.state = state = s; main.inert = s !== 'page'; hit.hidden = s !== 'idle'; if (s === 'page') free = now(); if (s !== 'idle') bubbleOut(); };

function place() {
  const w = innerWidth, h = innerHeight, s = Math.max(w / 1920, h / 1080);
  Object.assign(boot.style, { left: (w - 1920 * s) / 2 + 820 * s + 'px', top: (h - 1080 * s) / 2 + 408 * s + 'px', fontSize: Math.max(7, 19 * s) + 'px' });
}
place(); addEventListener('resize', place);
async function type() {
  const g = ++gen, wait = ms => new Promise(r => setTimeout(r, ms)), caret = document.createElement('u'); caret.textContent = '_';
  boot.replaceChildren(caret);
  for (const [i, line] of ['> booting creative tools...', '> loading community...', '> ready.'].entries()) {
    if (i) caret.before('\n');
    for (const ch of line) {
      if (g !== gen) return;
      if (ch === '>') { const p = document.createElement('i'); p.textContent = ch; caret.before(p); } else caret.before(ch);
      if (!RM) await wait(34);
    }
    if (!RM) await wait(260);
  }
}
const play = v => { const p = v.play(); return p ? p.catch(() => false) : p; };
function done() { // the overlay is gone, the stage is free
  gsap.set(header, { display: 'none' }); loop.pause(); vDive.pause(); vBack.pause(); gen++;
  if (vBack.readyState) vBack.currentTime = 1;
}
function release() { lenis.start(); setState('page'); ScrollTrigger.update(); }
function finish(d = .8) { // cut any hero motion short
  tl?.kill(); auto?.kill(); show(ab); gsap.set(about, { autoAlpha: 1 }); release();
  tl = gsap.timeline().to(header, { autoAlpha: 0, duration: RM ? .3 : d, ease: 'power2.inOut' }).add(done);
}
const ready = v => new Promise(r => { if (v.readyState > 2) return r(); const t = setTimeout(r, 2500); v.addEventListener('canplay', () => { clearTimeout(t); r(); }, { once: true }); });

async function dive() {
  if (state !== 'idle') return;
  auto?.kill(); setState('dive');
  const id = dived = now(); gsap.delayedCall(14, () => { if (state === 'dive' && dived === id) finish(); }); // a video that never arrives must not lock anyone in
  if (RM) return finish(.6);
  hide(ab); await ready(vDive); if (state !== 'dive') return;
  tl?.kill(); gsap.killTweensOf([wrap, shade, boot, ln1, ln2, ...extras]);
  vDive.currentTime = 0; gsap.set(vDive, { opacity: 1 }); gsap.set(vBack, { opacity: 0 }); gsap.set(shade, { opacity: 1 });
  const ok = await play(vDive); if (state !== 'dive' || dived !== id) return;
  if (ok === false) return finish();
  const D = vDive.duration || 6.16;
  tl = gsap.timeline()
    .fromTo(wrap, { autoAlpha: 0 }, { autoAlpha: 1, duration: .45, ease: 'sine.inOut' }, 0)
    .to(shade, { opacity: 0, duration: 1.8, ease: 'sine.inOut' }, .35)
    .to(boot, { opacity: 0, duration: .35 }, 0)
    .to(ln1, { xPercent: -100, duration: 1.5, ease: 'power4.in' }, 0)
    .to(ln2, { xPercent: 100, duration: 1.5, ease: 'power4.in' }, 0)
    .to(extras, { autoAlpha: 0, duration: 1.5, ease: 'power4.in' }, 0)
    .add(() => { gsap.set(loopBox, { autoAlpha: 0 }); loop.pause(); gen++; }, 1.05)
    .add(() => hold(D, tl), D - 1)
    .to(header, { autoAlpha: 0, duration: 2, ease: 'none' }, D - .5)
    .add(release, D + .5)
    .add(done, D + 1.5);
}
function hold(D, mine) { // a slow computer: the text waits until the camera is inside the screen
  if (state !== 'dive' || tl !== mine) return;
  if (vDive.currentTime < D - 1.35 && !vDive.paused && !vDive.ended) { mine.pause(); gsap.delayedCall(.12, hold, [D, mine]); } else { decode(ab, .015, .15, .15); mine.play(); }
}
function back() {
  if (state !== 'page') return;
  setState('back'); lenis.stop(); lenis.scrollTo(0, { immediate: true, force: true });
  tl?.kill(); gsap.killTweensOf([header, wrap, shade, loopBox, boot, ln1, ln2, ...extras]);
  gsap.set(header, { display: 'block', autoAlpha: 0 }); gsap.set(loopBox, { autoAlpha: 1 }); gsap.set([ln1, ln2], { autoAlpha: 1 });
  loop.pause(); loop.currentTime = 0;
  const land = () => { play(loop); setState('idle'); decode(corner, .0125); type(); };
  if (RM) {
    gsap.set([ln1, ln2], { xPercent: 0 }); gsap.set(extras, { autoAlpha: 1 }); gsap.set(boot, { opacity: 1 }); gsap.set(wrap, { autoAlpha: 0 });
    tl = gsap.timeline().to(header, { autoAlpha: 1, duration: .6 }).add(land); return;
  }
  gsap.set(ln1, { xPercent: -100 }); gsap.set(ln2, { xPercent: 100 }); gsap.set(extras, { autoAlpha: 0 }); gsap.set(boot, { opacity: 0 }); boot.replaceChildren();
  gsap.set(wrap, { autoAlpha: 1 }); gsap.set(vBack, { opacity: 1 }); gsap.set(vDive, { opacity: 0 }); gsap.set(shade, { opacity: 0 });
  vBack.currentTime = 1; vBack.playbackRate = 1.4; play(vBack);
  const rd = ((vBack.duration || 6.16) - 1) / 1.4;
  tl = gsap.timeline()
    .to(header, { autoAlpha: 1, duration: .5, ease: 'sine.inOut' }, 0)
    .to(shade, { opacity: 1, duration: 1.6, ease: 'sine.inOut' }, rd - 1.7)
    .add(land, rd - .55)
    .to([ln1, ln2], { xPercent: 0, duration: 1.5, ease: 'power4.out' }, rd - .55)
    .to(extras, { autoAlpha: 1, duration: .8 }, rd - .55)
    .to(boot, { opacity: 1, duration: .5 }, rd - .55)
    .to(wrap, { autoAlpha: 0, duration: .45, ease: 'sine.inOut' }, rd - .45);
}
hit.addEventListener('click', dive);
skip.addEventListener('click', () => {
  if (state !== 'idle') return;
  auto?.kill(); tl?.kill(); show(ab); release();
  const o = { duration: RM ? .3 : 1, ease: 'power4.inOut' };
  tl = gsap.timeline().to(header, { autoAlpha: 0, ...o }, 0).fromTo(about, { autoAlpha: 0 }, { autoAlpha: 1, ...o }, 0).add(done);
});
const down = () => { if (state === 'idle') dive(); else if (state === 'dive' && now() - dived > 3.2) finish(); };
const up = () => { if (state === 'page' && now() - free > .7 && scrollY <= 1 && topSince && now() - topSince > .2) back(); };
gsap.ticker.add(() => { if (state === 'page' && scrollY <= 1) topSince ||= now(); else topSince = 0; });
addEventListener('wheel', e => { if (e.ctrlKey) return; if (e.deltaY > 0) down(); else if (e.deltaY < 0) up(); }, { passive: true });
let ty = null;
addEventListener('touchstart', e => ty = e.touches.length === 1 ? e.touches[0].clientY : null, { passive: true });
addEventListener('touchmove', e => { if (ty === null) return; const d = ty - e.touches[0].clientY; if (Math.abs(d) < 14) return; ty = null; d > 0 ? down() : up(); }, { passive: true });
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const plain = !e.target.closest?.('a,button,.flickity-carousel');
  if (['ArrowDown', 'PageDown'].includes(e.key) || plain && ['Enter', ' '].includes(e.key)) { if (state !== 'page') { e.preventDefault(); down(); } }
  else if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) up();
});

// ——— anchors
const how = $('.how'), credits = $('#credits');
const H = () => how.offsetHeight / 5, topOf = el => el.getBoundingClientRect().top + scrollY;
function go(y, onComplete) { lenis.scrollTo(y, { duration: 1, easing: quart, force: true, immediate: RM, onComplete }); }
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); menuClose();
  const id = a.hash;
  if (state === 'boot') return;
  if (id === '#top') { if (state !== 'page') return; if (scrollY <= 1) back(); else go(0, back); return; }
  if (state !== 'page') finish();
  const to = id === '#offer' ? panels[0] : credits; to.tabIndex = -1;
  go(id === '#offer' ? topOf(how) + H() : topOf(credits), () => to.focus({ preventScroll: true })); // the keyboard continues from where the page went
}));
$$('.down').forEach((b, i) => b.addEventListener('click', () => go(i < 3 ? topOf(how) + (i + 2) * H() : topOf(credits))));

// ——— menu
const menu = $('.menu'), tab = $('.tab'), rows = $$('[data-m]').flatMap(e => e._c);
let opened = 0, menuT = [];
function menuOpen() {
  if (menu.classList.contains('open')) return;
  opened = now(); menu.classList.add('open'); tab.ariaExpanded = 'true';
  if (RM) return gsap.set(rows, { opacity: 1 });
  reset(rows); gsap.set(rows, { opacity: 0 }); menuT = rows.map((c, i) => setTimeout(again, 400 + 20 * i, c));
}
function menuClose() { menuT.forEach(clearTimeout); menu.classList.remove('open'); tab.ariaExpanded = 'false'; }
menu.addEventListener('pointerenter', e => e.pointerType === 'mouse' && menuOpen());
menu.addEventListener('pointerleave', e => e.pointerType === 'mouse' && menuClose());
menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menuClose(); });
tab.addEventListener('click', () => { if (!menu.classList.contains('open')) menuOpen(); else if (now() - opened > .35) menuClose(); });
addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menuClose(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { menuClose(); tab.focus(); } });

// ——— cursor bubble
const bub = $('.bub'), bubT = $('.bub span'), mouse = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
let over = '', dragging = false;
function bubbleOut() { const b = $('.bub'); if (b?.classList.contains('on')) { b.classList.remove('on'); b.classList.add('out'); } over = ''; }
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  if (!bub.classList.contains('on')) Object.assign(pos, { x: e.clientX, y: e.clientY });
  mouse.x = e.clientX; mouse.y = e.clientY;
  const t = dragging ? over : e.target.closest?.('[data-cursor-bubble-text]')?.dataset.cursorBubbleText || '';
  if (t === over) return;
  if (!t) return bubbleOut();
  over = t; bub.classList.remove('out'); bub.classList.add('on');
  gsap.killTweensOf(bubT); bubT.textContent = t;
  if (!RM) gsap.to(bubT, { duration: .8, delay: .4, scrambleText: { text: t.toUpperCase(), speed: .8, chars: '01' } });
}, { passive: true });
document.documentElement.addEventListener('mouseleave', bubbleOut);
gsap.ticker.add(() => {
  if (!over && !bub.classList.contains('out')) return;
  const k = 1 - (1 - (dragging ? .75 : .15)) ** gsap.ticker.deltaRatio();
  pos.x += (mouse.x - pos.x) * k; pos.y += (mouse.y - pos.y) * k;
  bub.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
});

// ——— stage: how far the offer has travelled
const panels = $$('.panel'), steps = $$('.step'), rail = $('.rail'), track = $('.track'), scene = $('.scene');
let P = -1, slide = 0, mobile = false;
const mm = gsap.matchMedia(), range = { trigger: how, start: '0% 0%', end: () => '+=' + H(), scrub: true, invalidateOnRefresh: true };
const leave = t => t.fromTo(ab, { autoAlpha: 1, filter: 'blur(0em)', scale: 1 }, { autoAlpha: 0, filter: 'blur(.5em)', scale: .8, ease: 'none', duration: .32 }, 0).fromTo(scene, { xPercent: -100 }, { xPercent: 0, ease: 'power1.out', duration: 1 }, 0);
mm.add('(min-width:991px)', () => { leave(gsap.timeline({ scrollTrigger: range }).fromTo(panels[0], { xPercent: 110 }, { xPercent: 0, ease: 'power1.out', duration: 1 }, 0)); });
mm.add('(max-width:990px)', () => {
  mobile = true; rail.append(...panels);
  leave(gsap.timeline({ scrollTrigger: range }).fromTo(track, { yPercent: 100 }, { yPercent: 0, ease: 'power1.out', duration: 1 }, 0));
  return () => { mobile = false; panels.forEach((p, i) => { steps[i].append(p); p.inert = false; }); };
});
let pending = $$('[data-dc]');
gsap.ticker.add((t, dt) => {
  P = -how.getBoundingClientRect().top / H();
  document.body.classList.toggle('past', P > 4.02);
  panels.forEach((p, i) => p.style.setProperty('--o', mobile || i > 2 ? 1 : 1 - clamp((P - i - 1.04) / .42))); // the old panel fades before the next one covers it
  if (mobile) {
    const seg = Math.max(0, Math.floor(P - 1)), goal = clamp(seg + smooth(((P - 1 - seg) - .18) / .64), 0, 3);
    slide += (goal - slide) * (RM ? 1 : 1 - .88 ** (dt / 16.7));
    rail.style.transform = `translate3d(${-slide * 100}%,0,0)`;
    panels.forEach((p, i) => p.inert = Math.round(slide) !== i);
  }
  if (state !== 'page' || !pending.length) return;
  pending = pending.filter(el => {
    const r = el.getBoundingClientRect(), i = panels.indexOf(el.closest('.panel'));
    if (r.top > innerHeight * .9 || r.left > innerWidth * .94 || r.bottom < 0 || mobile && i >= 0 && Math.abs(slide - i) > .7) return true;
    decode(el, +el.dataset.dc); return false;
  });
});

// ——— credits: marquee
const strip = $('.mq-s'), names = ['BIT FOREST', 'KERNEL KIDS', 'NULL ISLAND', 'RAM RIDERS', 'SIGNAL LOST', 'BYTE HARBOR', 'SPRITE CLUB'];
let mq, dir = 1, seen = false, mqW = 0;
function marquee() {
  if (mqW === innerWidth) return; mqW = innerWidth;
  mq?.kill(); const one = names.map(n => `<span>${n}</span><i>/</i>`).join('');
  strip.innerHTML = `<div class="mq-c">${one}</div>`;
  const w = strip.firstChild.offsetWidth, k = Math.ceil(innerWidth * 1.3 / w); strip.firstChild.innerHTML = one.repeat(k); strip.append(strip.firstChild.cloneNode(true));
  const d = 22 * w * k / innerWidth * (innerWidth <= 540 ? .25 : innerWidth <= 1024 ? .5 : 1);
  mq = gsap.fromTo(strip.children, { xPercent: 0 }, { xPercent: -100, ease: 'none', duration: d, repeat: -1, paused: true }).totalProgress(.5).timeScale(dir);
  if (seen && !RM) mq.play().timeScale(dir);
}
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (RM || !mq) return; seen ? mq.resume().timeScale(dir) : mq.pause(); }).observe($('.mq'));
lenis.on('scroll', ({ direction }) => { if (direction && direction !== dir) { dir = direction; mq?.timeScale(dir); } });
gsap.fromTo(strip, { x: () => innerWidth * .1 }, { x: () => -innerWidth * .1, ease: 'none', scrollTrigger: { trigger: '.mq', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });

// ——— credits: posters
const car = $('.flickity-carousel');
let fl;
if (Flickity) {
  fl = new Flickity(car, { watchCSS: true, contain: false, wrapAround: false, dragThreshold: 10, prevNextButtons: false, pageDots: false, cellAlign: 'center', selectedAttraction: .015, friction: .25, percentPosition: true, initialIndex: 1 });
  const turn = () => { const W = innerWidth; fl.slides?.forEach((s, i) => {
    const x = fl.x < 0 ? s.target - Math.abs(fl.x) : s.target + fl.x, n = clamp(x / W, -1, 1);
    fl.cells[i].element.style.transform = `scale(${1 - Math.abs(n) * .5}) perspective(${W}px) rotateY(${n * 45}deg)`;
  }); };
  fl.on('scroll', turn); addEventListener('resize', () => requestAnimationFrame(turn)); turn();
  fl.on('staticClick', (e, p, c, i) => { if (typeof i === 'number') fl.select(i); });
  fl.on('change', i => { $('#said').textContent = $$('.meta')[i]?.innerText.replace(/\s+/g, ' ') + `, ${i + 1} of ${fl.cells.length}`; });
  fl.on('dragStart', () => dragging = true); fl.on('dragEnd', () => dragging = false);
  let last = 0, queued = 0;
  const step = d => { last = now(); fl.select(fl.selectedIndex + d); setTimeout(() => { const q = queued; queued = 0; if (q && fl.selectedIndex + q in fl.cells) step(q); }, 500); };
  car.addEventListener('wheel', e => {
    const d = Math.sign(e.deltaY); if (!d || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (!(fl.selectedIndex + d in fl.cells)) { queued = 0; return; }
    e.preventDefault(); e.stopPropagation();
    if (now() - last < .5) { if (now() - last > .2) queued = d; } else step(d);
  }, { passive: false });
}

let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { marquee(); ScrollTrigger.refresh(); }, 200); });
document.fonts.ready.then(() => { marquee(); ScrollTrigger.refresh(); });

// ——— loader
const bar = $('.ld-b'); for (let i = 0; i < 25; i++) bar.append(document.createElement('i'));
play(loop);
function enter() { scrollTo(0, 0); lenis.scrollTo(0, { immediate: true, force: true }); }
function idle() {
  setState('idle'); $$('[data-ts]').forEach(e => decode(e, +e.dataset.ts));
  gsap.delayedCall(RM ? 0 : .7, () => { if (state === 'idle') type(); });
}
setState('boot');
if (RM) { gsap.set('.ld', { opacity: 1 }); gsap.set('.ld-b i', { opacity: 1 }); $('.ld-n').textContent = '100%'; gsap.delayedCall(.2, () => { enter(); gsap.set('.loader', { display: 'none' }); idle(); auto = gsap.delayedCall(.6, dive); }); }
else {
  const n = { v: 0 };
  gsap.timeline()
    .to('.ld', { opacity: 1, duration: .5 }, 0)
    .to(n, { v: 100, duration: 2.2, snap: { v: 1 }, onUpdate: () => $('.ld-n').textContent = n.v + '%' }, .3)
    .set('.ld-b i', { opacity: 1, stagger: .075 }, .6)
    .to('.ld-w', { duration: .8, scrambleText: { text: 'Booting creative web ...', speed: .8 } }, 1.6)
    .to('.ld', { scale: .5, duration: 1.4, ease: 'power4.in' }, 2.6)
    .to('.loader', { autoAlpha: 0, duration: .8, ease: 'power2.inOut' }, 3)
    .add(enter, 3).add(idle, 3.5);
  const wait = () => { if ($('.menu').classList.contains('open')) auto = gsap.delayedCall(1.5, wait); else dive(); }; // nobody is torn away from an open menu
  auto = gsap.delayedCall(7.3, wait);
}

computer().catch(e => console.warn('3D scene is off:', e.message));

// ——— the computer
async function computer() {
  const [T, { GLTFLoader }, { MeshoptDecoder }, { RoomEnvironment }] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'), import('three/addons/environments/RoomEnvironment.js')]);
  const canvas = $('.scene canvas'), gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 20);
  const env = () => { const p = new T.PMREMGenerator(gl); sc.environment = p.fromScene(new RoomEnvironment(), .04).texture; p.dispose(); }; env(); sc.environmentIntensity = .55; canvas.addEventListener('webglcontextrestored', env);
  const light = (c, i, x, y, z) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); };
  light('#ffe1c4', 2.4, -1.6, 2.4, 2.2); light('#ff8a3d', 2.2, 2.2, 1.2, -1.8); light('#ff9d5c', .6, 1.5, -.4, 2); sc.add(new T.AmbientLight('#6b3a20', .6));
  const pc = new T.Group(), raw = new T.Group(); pc.rotation.order = 'YXZ'; raw.position.set(.004, -.2985, -.045); pc.add(raw); sc.add(pc);
  const [glb] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('https://cdn.jsdelivr.net/gh/MahumSamar/crt-dive-studio-model@v1/pc.glb'), document.fonts.load('700 42px "Sometype Mono"'), document.fonts.load('500 20px "Sometype Mono"')]);
  glb.scene.updateMatrixWorld(true);
  const ray = new T.Raycaster(), roof = [];
  for (const x of [-.07, -.045, -.02, .005, .03]) for (const z of [-.135, -.12, -.105]) { ray.set(new T.Vector3(x, 2, z), new T.Vector3(0, -1, 0)); const y = ray.intersectObject(glb.scene, true)[0]?.point.y; if (y) roof.push(y); }
  const top = roof.length ? Math.max(...roof) : .587; // the roof is ribbed, the slot rests on its highest rib
  raw.add(glb.scene);

  // live screen
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; const g = cv.getContext('2d');
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const plane = new T.PlaneGeometry(.464, .268, 24, 16), pa = plane.attributes.position, V0 = -.016;
  for (let i = 0; i < pa.count; i++) { const u = pa.getX(i), v = pa.getY(i) + V0; pa.setXYZ(i, u, v, .0954 - .47 * u * u - .85 * (v + .0255) ** 2 + .003); }
  const cx = -.0205, cy = .404, scr = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  scr.position.set(cx, cy, 0); scr.rotation.x = -.199; raw.add(scr);
  const glow = new T.PointLight('#ff6a1a', .45, 1.4, 1.6); glow.position.set(cx, cy - .05, .35); raw.add(glow);

  // floppy
  const lb = document.createElement('canvas'); lb.width = 448; lb.height = 464; const q = lb.getContext('2d');
  q.fillStyle = '#1c1a19'; q.fillRect(0, 0, 448, 464); q.fillStyle = '#a7a39c'; q.fillRect(112, 0, 224, 138); q.fillStyle = '#1c1a19'; q.fillRect(232, 20, 60, 98);
  q.fillStyle = '#ff8a3d'; q.beginPath(); q.roundRect(40, 176, 368, 288, [14, 14, 0, 0]); q.fill(); q.fillStyle = '#f2ede6'; q.beginPath(); q.roundRect(40, 176, 368, 84, [14, 14, 0, 0]); q.fill();
  q.fillStyle = '#1c1a19'; q.font = '700 54px "Sometype Mono"'; q.fillText('PHOSPHOR', 64, 236); q.font = '700 58px "Sometype Mono"'; q.fillText('WORLD_01', 64, 344); q.font = '500 38px "Sometype Mono"'; q.fillText('64K  OPEN', 64, 412);
  const lt = new T.CanvasTexture(lb); lt.colorSpace = T.SRGBColorSpace; lt.anisotropy = 8;
  const body = new T.MeshStandardMaterial({ color: '#1c1a19', roughness: .55 }), face = new T.MeshStandardMaterial({ map: lt, roughness: .55 });
  const disk = new T.Mesh(new T.BoxGeometry(.112, .0045, .116), [body, body, face, body, body, body]); raw.add(disk);

  // coin and its slot
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const k2d = cc.getContext('2d');
  k2d.fillStyle = '#ffffff'; k2d.fillRect(0, 0, 256, 256); k2d.fillStyle = '#c9a06a'; k2d.beginPath(); k2d.arc(128, 128, 104, 0, 7); k2d.fill(); k2d.fillStyle = '#e9cfa4'; k2d.beginPath(); k2d.arc(128, 128, 94, 0, 7); k2d.fill(); k2d.fillStyle = '#8a5a22';
  ['1111', '1001', '1001', '1111', '1000', '1000'].forEach((r, y) => [...r].forEach((c, x) => +c && k2d.fillRect(80 + x * 24, 58 + y * 24, 24, 24)));
  const ct = new T.CanvasTexture(cc); ct.colorSpace = T.SRGBColorSpace; ct.anisotropy = 4; const gold = { color: '#ffb52e', metalness: 1, roughness: .28, emissive: '#3a1200' }, side = new T.MeshStandardMaterial(gold), flat = new T.MeshStandardMaterial({ ...gold, map: ct, bumpMap: ct, bumpScale: 1.5 });
  const coin = new T.Mesh(new T.CylinderGeometry(.042, .042, .008, 48).rotateX(Math.PI / 2), [side, flat, flat]); raw.add(coin);
  const box = (w, h, d, c, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: c, roughness: .7 })); m.position.set(-.02, y, -.12); raw.add(m); };
  box(.11, .034, .03, '#8d877f', top - .0165); box(.092, .034, .011, '#000', top - .016);

  // drawing the screen
  const art = ['....RRRRRR....', '..RRFFFFFFRR..', '.RFFHHFFFFFFR.', '.RFHFPPPPFFFR.', 'RFFHFPPPPPFFFR', 'RFHFFPPFFPPFFR', 'RFHFFPPFFPPFFR', 'RFFFFPPPPPFFFR', 'RFFFFPPPPFFFFR', '.RFFFPPFFFFFR.', '.RFFFPPFFFFFR.', '..RRFFFFFFRR..', '....RRRRRR....'], ink = { R: '#c2500e', F: '#ffb347', H: '#fff0c9', P: '#8a3206' };
  let mode = 'load', glitch = 0, lastDraw = 0;
  const say = (s, x, y, f, a = 1) => { g.font = f + ' "Sometype Mono"'; g.globalAlpha = a; g.fillText(s, x, y); g.globalAlpha = 1; };
  function draw(t) {
    g.clearRect(0, 0, 640, 400); g.save(); g.beginPath(); g.roundRect(6, 6, 628, 388, 46); g.clip();
    let r = g.createRadialGradient(320, 190, 20, 320, 200, 380); r.addColorStop(0, '#4a1a06'); r.addColorStop(1, '#120400'); g.fillStyle = r; g.fillRect(0, 0, 640, 400);
    g.fillStyle = '#ffb36b'; g.shadowColor = '#ff5a10'; g.shadowBlur = 14; g.textAlign = 'left';
    if (mode === 'load') {
      say('> LOAD WORLD', 104, 140, '700 42px'); say('> READY', 104, 200, '700 42px'); if (RM || t % 1 < .5) g.fillRect(106, 228, 24, 8); say('DSK WORLD_01  64K OK', 106, 318, '500 20px', .7);
    } else if (mode === 'logo') {
      g.textAlign = 'center'; say('PHOSPHOR', 320, 205, '700 82px'); say('OPEN CREATIVE WEB  v1.0', 320, 252, '500 22px', .75);
      for (let i = 0; i < 4; i++) { g.save(); g.transform(1, 0, -.5, 1, 320 + (i - 1.5) * 34, 300); g.fillRect(-11, -13, 22, 26); g.restore(); }
    } else {
      g.shadowBlur = 0;
      const fire = (o, f) => { for (let i = 0; i < 22; i++) { const d = (i - 10.5) / 11, n = Math.round(f * (1 - d * d) * (9 + 3 * Math.sin(9 * t + 1.7 * i + o) + 2 * Math.sin(13.3 * t + .6 * i + o))); for (let j = 0; j < n; j++) { g.fillStyle = j < n * .35 ? '#ffd27a' : j < n * .7 ? '#ff8a3d' : '#d8380c'; g.fillRect(320 + (i - 11) * 13, 296 - j * 13, 13, 13); } } }; fire(0, 1.25);
      const y0 = 124 + Math.round(2 * Math.sin(3 * t)); art.forEach((row, y) => [...row].forEach((c, x) => { if (ink[c]) { g.fillStyle = ink[c]; g.fillRect(236 + x * 12, y0 + y * 12, 12, 12); } })); fire(2, .34);
      g.fillStyle = '#ffb36b'; g.shadowBlur = 14; g.textAlign = 'center'; say('1UP  CREDIT 01', 320, 352, '700 26px');
    }
    g.shadowBlur = 0;
    if (glitch > .03) for (let i = 0; i < 10; i++) { g.globalAlpha = glitch * (.3 + .7 * Math.random()); g.fillStyle = '#ff7a2a'; g.fillRect(Math.random() * 300 - 60, Math.random() * 400, 200 + Math.random() * 440, 2 + Math.random() * 14); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.34)'; for (let y = RM ? 0 : (t * 30) % 4 - 4; y < 400; y += 4) g.fillRect(0, y, 640, 1.6);
    r = g.createRadialGradient(320, 200, 120, 320, 200, 390); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = r; g.fillRect(0, 0, 640, 400);
    g.restore(); tex.needsUpdate = true;
  }

  // scroll states: P, rotY, rotX, y, scale
  const K = [[0, -.78, .16, 0, .94], [1, -.55, .2, 0, 1], [2, .38, .12, 0, 1], [3, -.22, .42, -.02, 1], [4.6, -1.05, .18, .2, .96]];
  const at = (p, c) => { if (p <= 0) return K[0][c]; for (let i = 1; i < K.length; i++) if (p < K[i][0]) return K[i - 1][c] + (K[i][c] - K[i - 1][c]) * smooth((p - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[4][c]; };
  const cur = { ry: K[0][1], rx: K[0][2], y: 0, s: .94, f: 0, c: 0 };
  let lookY = -.03;
  function size() {
    const w = scene.clientWidth, h = scene.clientHeight; if (!w || !h) return; const a = w / h, small = innerWidth <= 990, d = small ? a >= 1 ? 2.75 : 3 : a < .75 ? 3.45 : 3.05;
    gl.setSize(w, h, false); cam.aspect = a; cam.position.set(0, .34 * d, d); lookY = small ? -.02 : -.03; cam.lookAt(0, lookY, 0); cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(scene); size();
  let visible = true; new IntersectionObserver(([e]) => visible = e.isIntersecting).observe($('.stage'));
  function frame(t, dt) {
    const k = RM ? 1 : 1 - (1 - .085) ** (dt / 16.7), k2 = Math.min(1, k * 1.3);
    const f = P < .55 ? 0 : P < 1 ? (P - .55) / .45 * .5 : P < 1.6 ? .5 + (P - 1) / .6 * .5 : 1, c = clamp((P - 2.35) / .65);
    cur.ry += (at(P, 1) - cur.ry) * k; cur.rx += (at(P, 2) - cur.rx) * k; cur.y += (at(P, 3) - cur.y) * k; cur.s += (at(P, 4) - cur.s) * k; cur.f += (f - cur.f) * k2; cur.c += (c - cur.c) * k2;
    const m = P < 1.55 ? 'load' : P < 2.6 ? 'logo' : 'coin'; if (m !== mode) { mode = m; glitch = RM ? 0 : 1; lastDraw = 0; }
    glitch *= .9 ** (dt / 16.7);
    if (!visible || state === 'idle' || state === 'boot' || P < -.02 || P > 4.99) return;
    pc.rotation.set(cur.rx, cur.ry, RM ? 0 : .012 * Math.sin(.9 * t)); pc.position.y = cur.y + (RM ? 0 : .012 * Math.sin(1.4 * t)); pc.scale.setScalar(cur.s);
    const h = 1 - clamp(2 * cur.f), ins = clamp(2 * (cur.f - .5));
    disk.visible = ins < .985; disk.position.set(.205, .054 + .13 * h + (RM ? 0 : .008 * Math.sin(2 * t) * h), .488 + .16 * h - .136 * ins); disk.rotation.set(.55 * h, -.35 * h, .12 * h);
    coin.visible = cur.c > .004 && cur.c < .99; coin.position.set(-.02, top + .3 - .36 * cur.c ** 2, -.12); coin.rotation.y = 6 * (1 - Math.min(1, cur.c / .82)); coin.scale.setScalar(clamp(cur.c * 9));
    glow.intensity = .45 + (RM ? 0 : .1 * Math.sin(7 * t)) + glitch * .8;
    if (t - lastDraw > 1 / 24) { lastDraw = t; draw(t); }
    gl.render(sc, cam);
  }
  draw(0); disk.position.set(.205, .184, .648); gl.render(sc, cam);
  gsap.ticker.add(frame);
}
}
