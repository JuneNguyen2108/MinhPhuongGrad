/* Background music.
   assets/music.mp3 is Music.mp3 from 3:18 to the end, looped.
   To use your own song instead: replace that file, keeping the same name. */
window.createMusic = function () {
  const MUSIC_FILE = 'assets/music.mp3' + (window.v || '');
  let ctx, master, audio, timer, next = 0, step = 0, on = false;

  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const chords = [[50, 57, 62, 66], [45, 52, 57, 61], [47, 54, 59, 62], [42, 49, 54, 57], [43, 50, 55, 59], [38, 45, 50, 54], [43, 50, 55, 59], [45, 52, 57, 61]];
  const themes = [
    [78, 76, 74, 73, 71, 69, 71, 73],
    [74, 73, 71, 69, 67, 66, 67, 64],
    [74, 78, 81, 79, 78, 74, 78, 76, 74, 71, 74, 81, 79, 83, 81, 79]
  ];
  const BEAT = .42; // eighth note

  function note(midi, at, vol, dur) {
    [[1, 'sine', 1], [2, 'sine', .22], [3.01, 'triangle', .05]].forEach(([mult, type, amp]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = hz(midi) * mult;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol * amp, at + .012);
      g.gain.exponentialRampToValueAtTime(.0001, at + dur / mult);
      o.connect(g); g.connect(master);
      o.start(at); o.stop(at + dur + .05);
    });
  }

  // 8 chords x 4 eighths per cycle
  function schedule() {
    while (next < ctx.currentTime + .6) {
      const chord = Math.floor(step / 4) % 8, i = step % 4, theme = themes[Math.floor(step / 32) % 3];
      note(chords[chord][[0, 1, 2, 3][i]], next, .11, 1.8);
      if (theme.length === 8 && i === 0) note(theme[chord], next, .17, 3);
      if (theme.length === 16 && i % 2 === 0) note(theme[chord * 2 + i / 2], next, .15, 2);
      next += BEAT; step++;
    }
  }

  function init() {
    if (MUSIC_FILE) { audio = new Audio(MUSIC_FILE); audio.loop = true; return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .0001;
    const out = ctx.createDynamicsCompressor();
    const delay = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    delay.delayTime.value = .31; fb.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 2600;
    master.connect(out); master.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(out);
    out.connect(ctx.destination);
  }

  return {
    // call inside a tap: unlocks sound on phones, stays silent until play()
    prime() {
      if (!ctx && !audio) init();
      if (audio) { audio.muted = true; audio.play().catch(() => {}); }
    },
    play() {
      if (!ctx && !audio) init();
      on = true;
      if (audio) { audio.muted = false; audio.play().catch(() => {}); return; }
      if (!ctx) return;
      ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(.8, ctx.currentTime, .5);
      next = ctx.currentTime + .08;
      clearInterval(timer); timer = setInterval(schedule, 120); schedule();
    },
    rewind() { if (audio) audio.currentTime = 0; },
    pause() {
      on = false;
      if (audio) { audio.pause(); return; }
      if (!ctx) return;
      clearInterval(timer);
      master.gain.setTargetAtTime(.0001, ctx.currentTime, .1);
    },
    get on() { return on; }
  };
};
