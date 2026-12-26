// theme switch
const root = document.documentElement, button = document.getElementById('theme'), system = matchMedia('(prefers-color-scheme: dark)');
const dark = () => (root.dataset.theme || (system.matches ? 'dark' : 'light')) === 'dark';
const tell = () => button.setAttribute('aria-pressed', String(dark()));
button.addEventListener('click', () => {
  root.dataset.theme = dark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  tell();
});
system.addEventListener('change', tell);
tell();

// overviews: pictures load when a work comes into view, animations when the pointer reaches the button
const load = imgs => imgs.forEach(img => { img.loading = 'eager'; });
const near = new IntersectionObserver(seen => seen.forEach(e => {
  if (!e.isIntersecting) return;
  near.unobserve(e.target);
  load([...e.target.querySelectorAll('.fold img')].filter(img => !img.closest('picture')));
}), { rootMargin: '200px' });
for (const more of document.querySelectorAll('.more')) {
  const fold = document.getElementById(more.getAttribute('aria-controls'));
  near.observe(more.closest('article'));
  for (const type of ['pointerenter', 'focus', 'touchstart']) more.addEventListener(type, () => load(fold.querySelectorAll('img')), { once: true, passive: true });
  more.addEventListener('click', () => more.setAttribute('aria-expanded', String(fold.classList.toggle('open'))));
}

// GitHub stars, refreshed at most once an hour
for (const el of document.querySelectorAll('[data-stars]')) {
  const key = 'stars:' + el.dataset.stars;
  const show = n => { el.textContent = n < 1000 ? n : (n / 1000).toFixed(1).replace('.0', '') + 'k'; };
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (old && Date.now() - old.t < 36e5) { show(old.n); continue; }
  } catch {}
  fetch('https://api.github.com/repos/' + el.dataset.stars).then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !Number.isInteger(d.stargazers_count)) return;
    show(d.stargazers_count);
    try { localStorage.setItem(key, JSON.stringify({ n: d.stargazers_count, t: Date.now() })); } catch {}
  }).catch(() => {});
}

// visits
{
  const to = 'https://visits.runlong-liao.workers.dev/v', id = crypto.randomUUID?.(), query = new URLSearchParams(location.search);
  let on = id && location.hostname === 'runlong-liao.github.io';
  try { if (location.hash === '#nolog') localStorage.setItem('nolog', '1'); if (localStorage.getItem('nolog')) on = false; } catch {}
  if (on) {
    const send = (kind, more) => navigator.sendBeacon(to, JSON.stringify({ id, kind, ...more }));
    const paper = e => e?.closest('article')?.querySelector('h3').textContent.trim().split(':')[0];
    let secs = 0, depth = 0, active = Date.now(), last = -1;
    const read = {};
    send('view', { ref: document.referrer, campaign: query.get('utm_source') || query.get('from') || '', path: location.pathname, lang: navigator.language, screen: screen.width + '×' + screen.height, dark: dark(), touch: navigator.maxTouchPoints > 1, auto: navigator.webdriver });
    for (const type of ['scroll', 'pointermove', 'pointerdown', 'keydown']) addEventListener(type, () => { active = Date.now(); }, { passive: true });
    setInterval(() => {
      if (document.hidden || Date.now() - active > 6e4) return;
      secs++;
      depth = Math.max(depth, Math.min(100, Math.round((scrollY + innerHeight) / root.scrollHeight * 100)));
      const name = paper(document.elementFromPoint(innerWidth / 2, innerHeight / 2));
      if (name) read[name] = (read[name] || 0) + 1;
    }, 1000);
    const end = () => { if (secs !== last) { last = secs; send('end', { secs, depth, read, load: performance.getEntriesByType('navigation')[0]?.duration }); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) end(); });
    addEventListener('pagehide', end);
    const act = e => {
      const more = e.target.closest?.('.more[aria-expanded=true]'), link = e.target.closest?.('a[href]');
      if (more) send('open', { value: paper(more) });
      else if (link) send('link', { value: [paper(link), link.closest('h3,.pic') ? 'paper' : link.textContent.trim() || link.getAttribute('aria-label') || link.hostname].filter(Boolean).join(' · ') });
      else if (e.target.closest?.('#theme')) send('theme', { value: dark() ? 'dark' : 'light' });
    };
    document.addEventListener('click', act);
    document.addEventListener('auxclick', e => { if (e.button === 1) act(e); });
  }
}
