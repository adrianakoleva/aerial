// The menu: each word turns light or dark to suit the section behind it, and the current section is marked
(() => {
  const bar = document.querySelector('.bar'), title = document.querySelector('h1');
  const words = [...bar.querySelectorAll('a')], links = [...bar.querySelectorAll('div a')];
  const parts = [document.querySelector('.hero'), ...document.querySelectorAll('main section')];
  const pale = ['about', 'contact'];
  const up = document.querySelector('.up');
  const waveOf = p => p.querySelector('.wave');

  // which section shows at this point, following the curve where two sections meet
  function at(x, y) {
    let i = parts.findLastIndex(p => p.getBoundingClientRect().top <= y);
    if (i < 1) return parts[0];
    const wave = waveOf(parts[i]), r = wave.getBoundingClientRect();
    if (y < r.bottom) {
      const pt = wave.createSVGPoint();
      pt.x = (x - r.left) / r.width * 1440;
      pt.y = (y - r.top) / r.height * 150;
      if (wave.querySelector('.edge').isPointInFill(pt)) i--;
    }
    return parts[i];
  }

  // the language link opens the same section in the other language
  const lang = bar.querySelector('.lang'), other = lang.getAttribute('href');
  lang.addEventListener('click', () => {
    const now = bar.querySelector('[aria-current]');
    lang.href = other + (now ? now.hash : '');
  });

  let due = false;
  function update() {
    due = false;
    const head = title.getBoundingClientRect();
    bar.classList.toggle('on-hero', head.bottom > 60);

    words.forEach(a => {
      const r = a.getBoundingClientRect();
      a.classList.toggle('dark', pale.includes(at(r.left + r.width / 2, r.top + r.height / 2).id));
    });

    const u = up.getBoundingClientRect(), under = at(u.left + u.width / 2, u.top + u.height / 2);
    up.classList.toggle('dark', pale.includes(under.id));
    up.classList.toggle('away', parts[0].getBoundingClientRect().bottom > innerHeight * .75);
    up.style.setProperty('--patch', getComputedStyle(under).backgroundColor);

    // melt only where the background is one flat colour, never across a curve
    const i = parts.findLastIndex(p => p.getBoundingClientRect().top <= 0);
    const here = parts[Math.max(i, 0)], next = parts[i + 1];
    const clear = !next || next.getBoundingClientRect().top > 110;
    const begun = i > 0 ? here.querySelector('h2').getBoundingClientRect().top < 44 : head.top < 140;
    bar.classList.toggle('melt', clear && begun);
    if (clear && begun) bar.style.setProperty('--under', getComputedStyle(here).backgroundColor);

    let now = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .4) - 1;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = links.length - 1;
    links.forEach((a, k) => k === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  const ask = () => { if (!due) { due = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  addEventListener('load', ask);
  update();
})();

// The ribbons between sections unroll the first time each one comes into view
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.replace('waiting', 'seen');
    seen.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.wave').forEach(w => { w.classList.add('waiting'); seen.observe(w); });
})();

// Showreel: the video downloads only when someone presses play
(() => {
  const video = document.getElementById('reel'), play = document.querySelector('.play');
  video.controls = false;
  play.hidden = false;
  play.onclick = () => {
    play.hidden = true;
    video.controls = true;
    video.play();
    video.focus();
  };
})();

// Photo album: one photo at a time, with arrows, swipe and arrow keys
(() => {
  const strip = document.querySelector('.photos'), n = strip.children.length;
  const count = document.querySelector('.count');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0, moving;
  const label = () => { const t = `${at + 1} ${document.documentElement.lang === 'bg' ? 'от' : 'of'} ${n}`; if (count.textContent !== t) count.textContent = t; };
  const go = i => {
    const wrap = i < 0 || i >= n;
    at = (i + n) % n;
    label();
    // hold the number steady until the slide has settled
    clearTimeout(moving); moving = setTimeout(() => { moving = 0; }, 700);
    strip.scrollTo({ left: at * strip.clientWidth, behavior: wrap || calm.matches ? 'instant' : 'smooth' });
  };
  document.querySelector('.back').onclick = () => go(at - 1);
  document.querySelector('.forward').onclick = () => go(at + 1);
  strip.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
  });
  strip.addEventListener('scroll', () => {
    if (moving) return;
    at = Math.round(strip.scrollLeft / strip.clientWidth); label();
  }, { passive: true });
  addEventListener('resize', () => strip.scrollTo({ left: at * strip.clientWidth, behavior: 'instant' }));
})();

// Photo viewer: opens gallery photos full screen
(() => {
  const links = [...document.querySelectorAll('.photos a')], box = document.getElementById('viewer');
  const img = box.querySelector('img');
  let at = 0, x0 = 0;
  const show = i => {
    at = (i + links.length) % links.length;
    img.src = links[at].href;
    img.alt = links[at].querySelector('img').alt;
  };
  links.forEach((a, i) => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); show(i); box.showModal();
  }));
  box.querySelector('.prev').onclick = () => show(at - 1);
  box.querySelector('.next').onclick = () => show(at + 1);
  box.querySelector('.close').onclick = () => box.close();
  box.addEventListener('close', () => links[at].focus());
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  box.addEventListener('touchstart', e => { x0 = e.changedTouches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - x0;
    if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1));
  });
})();

// Contact form
(() => {
  const form = document.getElementById('form'), status = form.querySelector('.status');
  const button = form.querySelector('button'), endpoint = form.dataset.endpoint;
  const say = document.documentElement.lang === 'bg' ? {
    open: 'Имейл приложението Ви ще се отвори с готовото съобщение. Ако това не стане, пишете на contact@adrianakoleva.com.',
    sent: 'Съобщението е изпратено. Ще Ви отговоря по имейл.',
    failed: 'Съобщението не беше изпратено. Проверете връзката си и опитайте отново или пишете на contact@adrianakoleva.com.'
  } : {
    open: 'Your email app should open with the message ready to send. If it doesn’t, write to contact@adrianakoleva.com.',
    sent: 'Message sent. I’ll reply by email.',
    failed: 'The message wasn’t sent. Check your connection and try again, or email contact@adrianakoleva.com.'
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = new FormData(form);
    if (!endpoint) {
      const body = `${d.get('message')}\n\nName: ${d.get('name')}\nEmail: ${d.get('email')}`;
      location.href = `mailto:contact@adrianakoleva.com?subject=${encodeURIComponent('Booking enquiry from ' + d.get('name'))}&body=${encodeURIComponent(body)}`;
      status.textContent = say.open;
      return;
    }
    button.disabled = true;
    try {
      const r = await fetch(endpoint, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
      if (!r.ok) throw 0;
      form.reset(); status.textContent = say.sent;
    } catch { status.textContent = say.failed; }
    button.disabled = false;
  });
})();
