/* Opening gate: dark navy panels, gold mark, name + line. Runs once per session.
   Content stays in the HTML underneath; the gate is a fixed overlay so there is no layout shift. */
(function () {
  if (window.__khGate) return;
  window.__khGate = 1;

  var q = new URLSearchParams(location.search), T = q.get('t');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem('khGateSeen') === '1'; } catch (e) {}
  if (window.matchMedia && window.matchMedia('print').matches) return;
  if (reduce || (seen && !T)) return;

  function build() {
    var g = document.createElement('div');
    g.id = 'gate';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML =
      '<div class="p r"></div><div class="p l"></div><div class="veil"></div><div class="seam"></div>' +
      '<div class="core">' +
      '<div class="mark"><svg viewBox="0 0 64 64" fill="none" stroke="#E8C97F" stroke-width="1.4" stroke-linecap="round">' +
      '<path d="M32 8v40"/><path d="M20 16h24"/><path d="M14 24l6-8 6 8-6 10z"/><path d="M38 24l6-8 6 8-6 10z"/><path d="M24 56h16"/>' +
      '</svg></div>' +
      '<div class="l1">موقع المستشار خالد عبد الناصر</div>' +
      '<div class="l2">حلول قانونية واضحة في القانون الإماراتي</div>' +
      '</div>' +
      '<button type="button" class="skip" tabindex="-1" aria-hidden="true">تخطّي</button>';
    return g;
  }

  function run() {
    var g = build();
    document.body.appendChild(g);
    var mark = g.querySelector('.mark'), l1 = g.querySelector('.l1'), l2 = g.querySelector('.l2'),
        pr = g.querySelector('.p.r'), pl = g.querySelector('.p.l'), seam = g.querySelector('.seam'),
        skip = g.querySelector('.skip');
    var wrap = document.querySelector('.kh') || document.querySelector('.kh-w');
    var prevOverflow = document.documentElement.style.overflow;

    function finish() {
      try { sessionStorage.setItem('khGateSeen', '1'); } catch (e) {}
      if (g && g.parentNode) g.parentNode.removeChild(g);
      document.documentElement.style.overflow = prevOverflow;
      if (wrap) { wrap.style.transform = ''; wrap.style.opacity = ''; }
      window.removeEventListener('pointerdown', finish, true);
      window.removeEventListener('touchstart', finish, true);
      window.removeEventListener('wheel', finish, true);
      window.removeEventListener('click', finish, true);
      window.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish(); }
    window.__khGateFinish = finish;
    window.addEventListener('beforeprint', finish);

    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function render(t) {
      var m = clamp((t - 80) / 240), a = clamp((t - 220) / 240), b = clamp((t - 460) / 240), out = clamp((t - 880) / 220);
      var p = clamp((t - 900) / 760), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      mark.style.opacity = (m * (1 - out)).toFixed(3);
      l1.style.opacity = (a * (1 - out)).toFixed(3); l1.style.transform = 'translateY(' + ((1 - a) * 6).toFixed(2) + 'px)';
      l2.style.opacity = (b * (1 - out)).toFixed(3); l2.style.transform = 'translateY(' + ((1 - b) * 6).toFixed(2) + 'px)';
      pr.style.transform = 'rotateY(' + (-e * 96).toFixed(2) + 'deg)';
      pl.style.transform = 'rotateY(' + (e * 96).toFixed(2) + 'deg)';
      if (wrap) {
        wrap.style.transform = 'scale(' + (1 + 0.03 * (1 - e)).toFixed(4) + ')';
        wrap.style.opacity = (0.55 + 0.45 * e).toFixed(3);
      }
      seam.style.opacity = (p > 0 && p < 1 ? (1 - Math.abs(p - .5) * 2) : 0).toFixed(3);
      if (t > 520) skip.classList.add('on');
      g.style.opacity = (1 - clamp((t - 1600) / 300)).toFixed(3);
      return t >= 1900;
    }

    if (T) { render(parseInt(T, 10)); document.documentElement.style.overflow = prevOverflow; return; }

    document.documentElement.style.overflow = 'hidden';
    ['pointerdown', 'touchstart', 'wheel', 'click'].forEach(function (ev) {
      window.addEventListener(ev, finish, { passive: true, capture: true });
    });
    window.addEventListener('keydown', onKey, true);
    skip.addEventListener('click', function (e) { e.stopPropagation(); finish(); });

    var start = performance.now();
    function loop() {
      var t = performance.now() - start;
      if (render(t)) { finish(); return; }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  if (document.body) run();
  else document.addEventListener('DOMContentLoaded', run, { once: true });
})();
