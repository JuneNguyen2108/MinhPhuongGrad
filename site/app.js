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
  addEventListener('resize', frameFilm);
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

  /* ---------- stars that drift, confetti that bursts ---------- */
  const canvas = $('#motes'), g = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const token = n => css.getPropertyValue(n).trim();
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
