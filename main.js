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
