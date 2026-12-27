// visit statistics: approximate data only, no cookies; opening the page once with #nolog switches it off in this browser
(() => {
  const to = 'https://visits.runlong-liao.workers.dev/v', page = document.documentElement, id = crypto.randomUUID?.(), query = new URLSearchParams(location.search);
  let on = id && navigator.sendBeacon && location.hostname === 'runlong-liao.github.io';
  try { if (location.hash === '#nolog') localStorage.setItem('nolog', '1'); if (localStorage.getItem('nolog')) on = false; } catch {}
  if (!on) return;
  const dark = () => (page.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  const send = (kind, more) => navigator.sendBeacon(to, JSON.stringify({ id, kind, ...more }));
  const paper = e => e?.closest('article')?.querySelector('h3').textContent.trim().split(':')[0];
  const read = {};
  let seen = false, secs = 0, depth = 0, active = Date.now(), last = 0;
  const view = () => { // counted when the page is first on the screen, not for a tab that is never opened
    if (seen || document.hidden) return;
    seen = true;
    send('view', { ref: document.referrer, campaign: query.get('utm_source') || query.get('from') || '', path: location.pathname, lang: navigator.language, screen: screen.width + '×' + screen.height, dark: dark(), touch: navigator.maxTouchPoints > 1, auto: navigator.webdriver });
  };
  const end = () => { if (seen && secs !== last) { last = secs; send('end', { secs, depth, read, load: performance.getEntriesByType('navigation')[0]?.duration }); } };
  for (const type of ['scroll', 'pointermove', 'pointerdown', 'keydown']) addEventListener(type, () => { active = Date.now(); }, { passive: true });
  setInterval(() => {
    if (document.hidden || Date.now() - active > 6e4) return;
    secs++;
    depth = Math.max(depth, Math.min(100, Math.round((scrollY + innerHeight) / page.scrollHeight * 100)));
    const name = paper(document.elementFromPoint(innerWidth / 2, innerHeight / 2));
    if (name) read[name] = (read[name] || 0) + 1;
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) end(); else { active = Date.now(); view(); } });
  addEventListener('pagehide', end);
  const act = e => {
    const more = e.target.closest?.('.more[aria-expanded=true]'), link = e.target.closest?.('a[href]');
    if (more) send('open', { value: paper(more) });
    else if (link) send('link', { value: [paper(link), link.closest('h3,.pic') ? 'paper' : link.textContent.trim() || link.getAttribute('aria-label') || link.hostname].filter(Boolean).join(' · ') });
    else if (e.target.closest?.('#theme')) send('theme', { value: dark() ? 'dark' : 'light' });
  };
  document.addEventListener('click', act);
  document.addEventListener('auxclick', e => { if (e.button === 1) act(e); });
  view();
})();
