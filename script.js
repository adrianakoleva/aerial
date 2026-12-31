// Two lengths of silk hanging in the hero. They drift slowly and answer the pointer.
(() => {
  const c = document.getElementById('silks'), g = c.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, wind = 0, target = 0, visible = true, raf = 0;

  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth; h = c.clientHeight;
    c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    draw(performance.now());
  };

  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

  function panel(side, t, dark, light) {
    const N = 46, S = 36, narrow = w < 640;
    const top = w * (narrow ? .9 : .76), wide = Math.min(w * (narrow ? .12 : .17), 260), move = narrow ? .35 : 1;
    const at = (u, v) => {
      const open = Math.pow(v, 1.7);
      const half = 11 + wide * open * .62;
      const sway = Math.sin(t / 2600 + v * 2.6 + side) * 26 * v * move + wind * 90 * v * v * move;
      const drift = side * wide * .62 * open + Math.sin(v * 7 + side * 1.3) * 12 * v;
      const ripple = Math.sin(u * 9 + v * 5 + t / 1900) * 7 * v;
      return [top + side * 7 + drift + sway + ripple + (u - .5) * 2 * half, v * (h + 30) - 10];
    };
    for (let i = 0; i < N; i++) {
      const a = i / N, b = 1; // each strip runs to the far edge, so no seams show
      const fold = .5 + .5 * Math.sin(a * 21 + side + Math.sin(t / 3000 + a * 4) * .7);
      g.fillStyle = `rgb(${mix(dark, light, fold)})`;
      g.beginPath();
      for (let s = 0; s <= S; s++) g.lineTo(...at(a, s / S));
      for (let s = S; s >= 0; s--) g.lineTo(...at(b, s / S));
      g.fill();
    }
  }

  function draw(t) {
    g.clearRect(0, 0, w, h);
    panel(1, t, [96, 6, 36], [160, 12, 56]);
    panel(-1, t, [140, 9, 48], [214, 30, 84]);
  }
  function loop(t) {
    wind += (target - wind) * .03; target *= .985;
    draw(t);
    raf = visible ? requestAnimationFrame(loop) : 0;
  }

  addEventListener('resize', size);
  size();
  if (still) return;
  let last = null;
  c.parentElement.addEventListener('pointermove', e => {
    if (last !== null) target = Math.max(-1, Math.min(1, target + (e.clientX - last) / 500));
    last = e.clientX;
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }).observe(c);
})();

// Contact form
(() => {
  const form = document.getElementById('form'), status = form.querySelector('.status');
  const button = form.querySelector('button'), endpoint = form.dataset.endpoint;
  if (endpoint) button.textContent = 'Send message';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = new FormData(form);
    if (!endpoint) {
      const body = `${d.get('message')}\n\nName: ${d.get('name')}\nEmail: ${d.get('email')}\nEvent date: ${d.get('date') || 'not set'}\nVenue and ceiling height: ${d.get('venue') || 'not set'}`;
      location.href = `mailto:hello@adrianakoleva.com?subject=${encodeURIComponent('Booking enquiry from ' + d.get('name'))}&body=${encodeURIComponent(body)}`;
      status.textContent = 'Your email app should open with the message ready to send. If it doesn’t, write to hello@adrianakoleva.com.';
      return;
    }
    button.disabled = true;
    try {
      const r = await fetch(endpoint, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
      if (!r.ok) throw 0;
      form.reset(); status.textContent = 'Message sent. I’ll reply by email.';
    } catch { status.textContent = 'The message wasn’t sent. Check your connection and try again, or email hello@adrianakoleva.com.'; }
    button.disabled = false;
  });
})();
