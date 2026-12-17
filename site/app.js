(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap, ST = window.ScrollTrigger;
  const gate = $('#gate'), seal = $('#seal'), main = $('main'), controls = $('.controls');
  const film = $('#film');
  const fresh = window.v || ''; // new on every load, so nothing comes from the cache

  /* ---------- countdown to 08:15 Hà Nội time ---------- */
  const due = Date.parse('2026-12-26T08:15:00+07:00');
  const countdown = $('#countdown'), today = $('#today');
  const digits = $$('#countdown b');
  const tick = () => {
    const s = Math.floor((due - Date.now()) / 1000);
    countdown.hidden = s <= 0; today.hidden = s > 0;
    if (s <= 0) return;
    const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    digits.forEach((b, i) => {
      const text = String(parts[i]).padStart(2, '0');
      if (b.textContent === text) return;
      b.textContent = text;
      // each new number drops into its circle
      if (!reduce && b.animate) b.animate([{ transform: 'translateY(-70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
  };
  tick(); setInterval(tick, 1000);

  /* ---------- the opening film ---------- */
  const LOOP_FROM = 5; // after the entrance, the rest of the film repeats seamlessly
  let shape = '', opened = false;
  const play = v => v.play().catch(() => {});
  function frameFilm() {
    const a = innerWidth / innerHeight;
    const next = a > 1 ? 'landscape' : 'portrait';
    // crop only when the screen is close to the film's own shape, so no words are cut
    const fits = a > 1 ? a >= 1.65 && a <= 1.82 : a >= .44 && a <= .525;
    film.classList.toggle('whole', !fits);
    film.classList.toggle('narrower', !fits && a > (next === 'portrait' ? .525 : 1.82));
    if (next === shape) return;
    const resume = !film.paused, at = film.currentTime;
    shape = next;
    film.style.setProperty('--film', shape === 'portrait' ? '1080 / 2100' : '16 / 9');
    film.poster = `assets/film/poster-${shape}.jpg${fresh}`;
    if (reduce) return;
    film.src = `assets/film/${shape}.mp4${fresh}`;
    if (at) film.addEventListener('loadedmetadata', () => { film.currentTime = at; if (resume) play(film); }, { once: true });
  }
  frameFilm();
  film.addEventListener('ended', () => { film.currentTime = LOOP_FROM; play(film); });
  if (!reduce) {
    // the film rests while it is off screen
    new IntersectionObserver(([e]) => { if (opened) e.isIntersecting ? play(film) : film.pause(); }, { threshold: .1 }).observe($('#cover'));
  }

  /* ---------- music ---------- */
  const music = window.createMusic();
  const sound = $('#sound');
  const setSound = on => { on ? music.play() : music.pause(); sound.setAttribute('aria-pressed', String(on)); };
  sound.addEventListener('click', () => setSound(!music.on));
  let resumeOnShow = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resumeOnShow = music.on; if (music.on) music.pause(); }
    else if (resumeOnShow) music.play();
  });

  /* ---------- the ribbon: her sash leaves the film and runs down to the letter ---------- */
  const ribbon = $('#ribbon');
  const NS = 'http://www.w3.org/2000/svg';
  const css = getComputedStyle(document.documentElement);
  const token = n => css.getPropertyValue(n).trim();
  const make = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };
  let trail = [], reveal = null, tip = null, sashY = 0, pageH = 0;

  const starPoints = r => [...Array(16)].map((_, i) => {
    const a = i * Math.PI / 8, k = i % 4 === 0 ? 1 : i % 2 === 0 ? .44 : .14;
    return `${(Math.sin(a) * r * k).toFixed(1)},${(-Math.cos(a) * r * k).toFixed(1)}`;
  }).join(' ');

  function layoutRibbon() {
    const W = main.clientWidth; pageH = main.offsetHeight;
    const cover = $('#cover'), invite = $('#invite'), when = $('#when'), thanks = $('#thanks');
    // where the sash sits inside the film, whether the film is cropped or shown whole
    const wide = shape === 'landscape';
    const vw = wide ? 1920 : 1080, vh = wide ? 1080 : 2100;
    const box = { x: film.offsetLeft, y: film.offsetTop, w: film.offsetWidth || W, h: film.offsetHeight || cover.offsetHeight };
    const scale = (film.classList.contains('whole') ? Math.min : Math.max)(box.w / vw, box.h / vh);
    const cw = vw * scale, ch = vh * scale;
    const left = box.x + (box.w - cw) / 2, topY = box.y + (box.h - ch) / 2;
    const right = Math.min(W, left + cw);
    const thick = (wide ? 188 : 210) * scale;
    sashY = topY + ch * .85;

    const edge = Math.max(11, Math.min(W * .05, 80));
    const gapAt = s => Math.min(90, s.offsetHeight * .1);
    const b1 = when.offsetTop, b2 = thanks.offsetTop;
    const waxSeal = $('.letter > .wax');
    const stage = $('.stage'), letter = $('.letter');
    // measured from layout, not from the screen, so the letter's entrance does not move it
    const sealX = thanks.offsetLeft + $('.thanks-grid').offsetLeft + stage.offsetLeft + letter.offsetLeft + letter.offsetWidth / 2;
    const sealY = thanks.offsetTop + $('.thanks-grid').offsetTop + stage.offsetTop + letter.offsetTop + waxSeal.offsetHeight * .1;
    const g1 = gapAt(invite), g2 = gapAt(when);
    // only the very tail of the film's sash, so her name stays clear; further in where the film's sides fade
    const x0 = right - (film.classList.contains('narrower') ? cw * .075 : 8);

    // cubic pieces: [start, control, control, end]
    const pieces = [];
    let at = [x0, sashY];
    const to = (c1, c2, end) => { pieces.push([at, c1, c2, end]); at = end; };
    to([right + 24, sashY - 12], [W + 26, sashY + 100], [W - edge, sashY + 190]);
    to([W - edge - 30, sashY + 300], [W - edge + 16, b1 - g1 - 140], [W - edge, b1 - g1]);
    to([W - edge - 10, b1 + 10], [edge + 10, b1 - 10], [edge, b1 + g1]);
    to([edge - 12, b1 + g1 + 180], [edge + 30, b2 - g2 - 180], [edge, b2 - g2]);
    to([edge - 6, b2 + 30], [sealX - W * .28, sealY - 70], [sealX, sealY]);

    trail = [];
    let length = 0, last = null;
    pieces.forEach(([p0, p1, p2, p3], n) => {
      for (let i = n ? 1 : 0; i <= 70; i++) {
        const t = i / 70, u = 1 - t;
        const at3 = k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k];
        const p = { x: at3(0), y: at3(1) };
        if (last) length += Math.hypot(p.x - last.x, p.y - last.y);
        p.s = length; trail.push(p); last = p;
      }
    });

    // the sash is as wide as it is in the film where it starts, then narrows to a slim ribbon
    const slim = Math.max(15, Math.min(W * .03, 30));
    const widthAt = s => slim + (thick - slim) * Math.pow(Math.max(0, 1 - s / 260), 2);
    const offset = (k) => trail.map((p, i) => {
      const a = trail[Math.max(0, i - 1)], b = trail[Math.min(trail.length - 1, i + 1)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const w = widthAt(p.s) * k;
      return `${(p.x - (b.y - a.y) / d * w).toFixed(1)} ${(p.y + (b.x - a.x) / d * w).toFixed(1)}`;
    });

    ribbon.textContent = '';
    ribbon.setAttribute('viewBox', `0 0 ${W} ${pageH}`);
    const defs = make('defs', {}, ribbon);
    const grad = make('linearGradient', { id: 'cloth', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: sashY, y2: sealY }, defs);
    ['--sash-dark', '--sash-light', '--sash', '--sash-light', '--sash', '--sash-light', '--sash-dark'].forEach((n, i) => make('stop', { offset: i / 6, 'stop-color': token(n) }, grad));
    const clip = make('clipPath', { id: 'drawn' }, defs);
    reveal = make('rect', { x: 0, y: 0, width: W, height: pageH }, clip);
    const body = make('g', { 'clip-path': 'url(#drawn)' }, ribbon);
    make('path', { d: `M ${offset(.5).join(' L ')} L ${offset(-.5).reverse().join(' L ')} Z`, fill: 'url(#cloth)' }, body);
    [-.36, .36].forEach(k => make('path', { d: `M ${offset(k).join(' L ')}`, fill: 'none', stroke: token('--white'), 'stroke-width': Math.max(.8, slim * .05), opacity: .75 }, body));
    tip = make('polygon', { points: starPoints(slim * 1.15), fill: token('--gold') }, ribbon);
    drawRibbon();
  }

  // the ribbon unrolls a little ahead of the scroll, with a star riding its tip
  function drawRibbon() {
    if (!reveal) return;
    const still = reduce || !gsap;
    // nothing is added to the film until the page starts to move
    const front = still ? pageH : scrollY < 4 ? 0 : Math.min(pageH, sashY - 30 + scrollY * 1.45);
    reveal.setAttribute('height', Math.max(0, front));
    let p = null;
    for (const q of trail) { if (q.y > front) break; p = q; }
    const done = still || front >= trail[trail.length - 1].y || scrollY < 8;
    tip.style.display = done || !p ? 'none' : '';
    if (p) tip.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${front % 360})`);
  }

  let pending = 0;
  const relayout = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(layoutRibbon); };
  addEventListener('resize', () => { frameFilm(); relayout(); });
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(main);
  if (document.fonts) document.fonts.ready.then(relayout);
  layoutRibbon();

  /* ---------- stars that drift, confetti that bursts ---------- */
  const canvas = $('#motes'), g = canvas.getContext('2d');
  const COLOURS = ['--gold', '--white', '--rose', '--sash', '--pink-deep', '--gold'].map(token);
  let W = 0, H = 0;
  const sizeCanvas = () => {
    const d = Math.min(devicePixelRatio, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  };
  sizeCanvas(); addEventListener('resize', sizeCanvas);
  const star = (x, y, r, colour, alpha) => {
    g.globalAlpha = alpha; g.fillStyle = colour; g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, k = i % 4 === 0 ? 1 : i % 2 === 0 ? .44 : .14;
      g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * r * k, y - Math.cos(a) * r * k);
    }
    g.fill();
  };
  const drift = [...Array(innerWidth < 700 ? 10 : 22)].map((_, i) => ({ x: Math.random(), y: Math.random(), r: 4 + Math.random() * 7, v: .008 + Math.random() * .016, f: Math.random() * 7, c: COLOURS[i % 2] }));
  const bits = [];
  let last = 0;
  function paint(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    g.clearRect(0, 0, W, H);
    for (const p of drift) {
      p.y -= p.v * dt; p.f += dt;
      if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
      star(p.x * W + Math.sin(p.f) * 14, p.y * H, p.r, p.c, .2 + .6 * Math.abs(Math.sin(p.f * 1.4)));
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      p.life -= dt; if (p.life <= 0) { bits.splice(i, 1); continue; }
      p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.6 * dt) + 420 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(Math.cos(p.a * 1.7), 1);
      g.globalAlpha = Math.min(1, p.life); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
    }
    g.globalAlpha = 1;
    requestAnimationFrame(paint);
  }
  const burst = (x, y, n, power) => {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (.25 + Math.random()) * power;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .45, w: 4 + Math.random() * 5, h: 6 + Math.random() * 8, a, spin: (Math.random() - .5) * 14, c: COLOURS[i % COLOURS.length], life: 1.1 + Math.random() * 1.6 });
    }
  };
  const burstFrom = (el, n, power) => { const r = el.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, n, power); };
  if (!reduce) {
    requestAnimationFrame(paint);
    addEventListener('click', e => { if (opened && !e.target.closest('button, a')) burst(e.clientX, e.clientY, 22, 240); });
  }

  /* ---------- opening the curtain ---------- */
  scrollTo(0, 0);
  document.body.classList.add('locked');
  main.inert = true;

  const unlock = () => {
    gate.style.display = 'none';
    document.body.classList.remove('locked');
    main.inert = false;
    controls.hidden = false;
    music.rewind();
    setSound(true); // the verse begins once the curtain is gone
    layoutRibbon();
    if (ST) ST.refresh();
  };

  seal.addEventListener('click', () => {
    seal.disabled = true;
    opened = true;
    music.prime();
    if (reduce || !gsap) { unlock(); return; }
    // start the film inside the tap so phones allow playback, then hold its first frame until the curtain parts
    film.currentTime = 0;
    play(film);
    film.pause();
    burst(innerWidth / 2, innerHeight / 2, 70, 520);
    gsap.timeline({ onComplete: unlock })
      .to(seal, { scale: 1.3, rotation: 14, duration: .3, ease: 'power2.out' })
      .to(seal, { scale: 0, rotation: -60, autoAlpha: 0, duration: .45, ease: 'back.in(2)' })
      .to('.gate-ui', { autoAlpha: 0, duration: .5 }, '<.1')
      .add(() => play(film))
      .to('.drape-l', { scaleX: .12, duration: 1.7, ease: 'power3.inOut' })
      .to('.drape-r', { scaleX: .12, duration: 1.7, ease: 'power3.inOut' }, '<')
      .to('.valance', { yPercent: -130, duration: 1.2, ease: 'power2.in' }, '<.3')
      .to('.drape-l', { xPercent: -100, duration: .6, ease: 'power2.in' }, '-=.3')
      .to('.drape-r', { xPercent: 100, duration: .6, ease: 'power2.in' }, '<');
  });

  if (!gsap || !ST || reduce) return;

  /* ---------- each screen performs when it arrives ---------- */
  gsap.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });
  ST.create({ start: 0, end: 'max', onUpdate: drawRibbon });

  const wipeFrom = { clipPath: 'inset(-30% 100% -30% 0)' };
  const wipeTo = { clipPath: 'inset(-30% -6% -30% 0)', duration: 1.4, ease: 'power1.inOut' };
  const rise = { autoAlpha: 0, y: 30, filter: 'blur(8px)', duration: 1.1, ease: 'expo.out' };

  gsap.timeline({ scrollTrigger: { trigger: '#invite', start: 'top 55%' } })
    .from('.cap', { y: -innerHeight * .3, rotation: -200, autoAlpha: 0, duration: 1.3, ease: 'bounce.out' })
    .fromTo('.invite h2', wipeFrom, wipeTo, .3)
    .from('.invite .rise', { ...rise, stagger: 1.4 }, .9)
    .fromTo('.name .write', wipeFrom, { ...wipeTo, stagger: .6 }, 1.3)
    .from('.divider', { scaleX: 0, autoAlpha: 0, duration: .9, ease: 'expo.out' }, 2.1);

  gsap.timeline({ scrollTrigger: { trigger: '#when', start: 'top 50%' } })
    .from('.date circle', { strokeDashoffset: 1, duration: 1.5, stagger: .2, ease: 'power2.inOut' })
    .from('.day span', { scale: 2.6, autoAlpha: 0, filter: 'blur(14px)', duration: 1.1, ease: 'expo.out' }, .7)
    .add(() => burstFrom($('.day'), 46, 330), .95)
    .from('.date .rise', { ...rise, stagger: .15 }, .9)
    .from('.unit', { scale: .2, autoAlpha: 0, duration: .9, stagger: .12, ease: 'elastic.out(1, .6)' }, 1.2)
    .fromTo('.venue', wipeFrom, wipeTo, 1.8)
    .from('.place > .rise', rise, 2.4);

  // letter words are inked one after another
  const words = [];
  $$('.letter-body p').forEach(p => {
    const parts = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    parts.forEach(w => { const s = document.createElement('span'); s.textContent = w; words.push(s); p.append(s, ' '); });
  });
  // the envelope arrives, breaks its seal, opens, and the letter rises out of it
  gsap.set('.letter', { autoAlpha: 0, y: 90, scale: .5, transformOrigin: '50% 50%' });
  gsap.set(words, { opacity: 0 });
  gsap.timeline({ scrollTrigger: { trigger: '.stage', start: 'top 60%' } })
    .fromTo('.envelope', { autoAlpha: 0, y: 70, rotation: -6 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .8, ease: 'back.out(1.6)' })
    .to('.env-seal', { scale: 0, rotation: 90, duration: .35, ease: 'back.in(2)' }, '+=.15')
    .to('.env-flap', { rotationX: 180, duration: .6, ease: 'power2.inOut' })
    .set('.env-flap', { autoAlpha: 0 })
    .add(() => burstFrom($('.envelope'), 34, 300))
    .to('.letter', { autoAlpha: 1, y: 0, scale: 1, duration: 1.1, ease: 'expo.out' })
    .to('.envelope', { y: 160, autoAlpha: 0, duration: .7, ease: 'power2.in' }, '<')
    .to(words, { opacity: 1, duration: .4, stagger: .02 }, '<.4');

  const caps = $$('.caps svg');
  const toss = () => {
    caps.forEach((c, i) => {
      gsap.timeline({ delay: i * .08 })
        .fromTo(c, { y: 90, x: 0, rotation: 0, autoAlpha: 0 }, { y: -60 - Math.random() * 90, x: (i - 2.5) * 12, rotation: (i % 2 ? 1 : -1) * (180 + Math.random() * 180), autoAlpha: 1, duration: .9, ease: 'power2.out' })
        .to(c, { y: '+=130', rotation: '+=90', autoAlpha: 0, duration: 1, ease: 'power1.in' });
    });
    burstFrom($('.bye'), 50, 360);
  };
  gsap.timeline({ scrollTrigger: { trigger: '.goodbye', start: 'top 72%' } })
    .add(toss)
    .fromTo('.bye', wipeFrom, wipeTo, .2)
    .fromTo('.thank', wipeFrom, wipeTo, 1)
    .from('.goodbye .rise', rise, 1.6)
    .fromTo('.sign', wipeFrom, wipeTo, 2.2);
  // a tap on the goodbye throws the caps again
  $('.goodbye').addEventListener('click', toss);

  addEventListener('load', () => ST.refresh());
  if (document.fonts) document.fonts.ready.then(() => ST.refresh());
})();
