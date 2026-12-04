const beats = [...document.querySelectorAll('.beat')];
const track = document.getElementById('track');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Split text into words for per-word effects.
document.querySelectorAll('[data-fx="words"] p, [data-fx="spread"] p, [data-fx="flip"] p, [data-fx="final"] p').forEach(p => {
  p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span class="word">${w}</span>`).join(' ');
});

const STEP = 1;            // viewport heights of scroll per beat
const IN = 0.55, HOLD = 0.4; // portions of a beat: entering, holding; rest is exit
const clamp = v => Math.min(1, Math.max(0, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;

function size() {
  track.style.height = `${(beats.length - 1) * STEP * innerHeight + innerHeight}px`;
  render();
}

// Each effect gets e (0→1 entering) and x (0→1 exiting) and returns styles.
const fx = {
  intro: (e, x) => ({ o: 1 - x, f: 14 * x, t: `scale(${1 + x * .15})` }),
  blur: (e, x) => ({ o: e * (1 - x), f: 30 * (1 - e) + 30 * x, t: `scale(${1.08 - .08 * e + .05 * x})` }),
  'slide-left': (e, x) => ({ o: Math.min(1, e * 2) * (1 - x), f: 8 * (1 - e), t: `translateX(${(1 - e) * 70 - x * 70}vw) rotate(${(1 - e) * 4}deg)` }),
  'slide-right': (e, x) => ({ o: Math.min(1, e * 2) * (1 - x), f: 8 * (1 - e), t: `translateX(${-(1 - e) * 70 + x * 70}vw) rotate(${-(1 - e) * 4}deg)` }),
  tilt: (e, x) => ({ o: e * (1 - x), f: 12 * (1 - e) + 20 * x, t: `perspective(1200px) rotateY(${(1 - e) * -35}deg) rotateZ(${(1 - e) * -6}deg) scale(${1 - x * .1})` }),
  'zoom-out': (e, x) => ({ o: e * (1 - x), f: 20 * (1 - e) + 24 * x, t: `scale(${1.6 - .6 * e - x * .2})` }),
  'zoom-in': (e, x) => ({ o: e * (1 - x), f: 14 * (1 - e) + 24 * x, t: `scale(${.6 + .4 * e + x * .4})` }),
  wipe: (e, x) => ({ o: 1 * (e > 0) * (1 - x), f: 24 * x, clip: `inset(${(1 - e) * 50}% ${(1 - e) * 50}% round 6px)`, t: `scale(${1 + x * .08})` }),
  drop: (e, x) => ({ o: Math.min(1, e * 1.5) * (1 - x), f: 10 * (1 - e) + 24 * x, t: `translateY(${-(1 - e) * 60 + x * 20}vh) rotate(${(1 - e) * 10}deg)` }),
  focus: (e, x) => ({ o: e * (1 - x), f: 24 * (1 - e) + 20 * x, t: `scale(${1 + x * .12})`, ls: (1 - e) * .6 }),
  rise: (e, x) => ({ o: e * (1 - x), f: 16 * (1 - e) + 16 * x, t: `translateY(${(1 - e) * 30 - x * 20}vh)`, ls: (1 - e) * .3 }),
};

// Word-level effects
const wordFx = {
  words: (w, i, n, e, x) => {
    const we = clamp((e - (i / n) * .6) / .4);
    return { o: we * (1 - x), f: 18 * (1 - we) + 18 * x, t: `translateY(${(1 - we) * .6}em)` };
  },
  spread: (w, i, n, e, x) => {
    const mid = (n - 1) / 2, d = (i - mid);
    const we = ease(e);
    return { o: we * (1 - x), f: 14 * (1 - we) + 14 * x, t: `translate(${d * (1 - we) * 1.2}em, ${Math.abs(d) * (1 - we) * .4}em) scale(${1 + x * .2})` };
  },
  flip: (w, i, n, e, x) => {
    const we = ease(clamp((e - (i / n) * .5) / .5));
    return { o: we * (1 - x), f: 10 * (1 - we) + 18 * x, t: `perspective(600px) rotateX(${(1 - we) * -90}deg) translateY(${-x * .5}em)` };
  },
  final: (w, i, n, e, x) => {
    const we = clamp((e - (i / n) * .5) / .5);
    return { o: we, f: 20 * (1 - we), t: `scale(${1.4 - .4 * we})` };
  },
};

function apply(el, s) {
  el.style.opacity = s.o;
  el.style.filter = s.f > .1 ? `blur(${s.f}px)` : 'none';
  el.style.transform = s.t || 'none';
  if (s.clip !== undefined) el.style.clipPath = s.clip;
  if (s.ls !== undefined) el.style.letterSpacing = `${s.ls}em`;
}

function render() {
  const pos = scrollY / (innerHeight * STEP);
  beats.forEach((el, i) => {
    const u = pos - i;
    const isLast = i === beats.length - 1;
    // Intro starts fully shown; last beat never exits.
    let e = i === 0 ? 1 : ease(clamp((u + IN) / IN));
    let x = isLast ? 0 : easeIn(clamp((u - HOLD) / (1 - HOLD)));
    if (reduce) { apply(el, { o: e * (1 - x) }); return; }
    const visible = e > 0 && x < 1;
    el.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;
    const name = el.dataset.fx;
    if (wordFx[name]) {
      el.style.opacity = 1;
      const words = el.querySelectorAll('.word');
      words.forEach((w, j) => apply(w, wordFx[name](w, j, words.length, e, x)));
    } else {
      apply(el, fx[name](e, x));
    }
  });
}

let ticking = false;
addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(() => { render(); ticking = false; }); }
}, { passive: true });
addEventListener('resize', size);
size();
