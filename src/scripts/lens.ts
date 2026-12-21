/** Role lens: re-tailors the page for one role without a reload. Links work without JS. */
type View = 'all' | 'ai' | 'data' | 'dev';
interface LensData { [k: string]: { label: string; metaTitle: string; metaDescription: string; cv: { href: string; label: string } } }

let ready = false;

function data(): LensData | null {
  const el = document.getElementById('lens-data');
  return el ? JSON.parse(el.textContent || '{}') : null;
}

function apply(view: View, d: LensData, announce = true) {
  const r = d[view];
  if (!r) return;
  const root = document.documentElement;
  root.dataset.role = view;
  document.querySelectorAll<HTMLAnchorElement>('[data-lens]').forEach((a) => {
    if (a.dataset.lens === view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-cv]').forEach((a) => (a.href = r.cv.href));
  document.querySelectorAll<HTMLElement>('[data-cv-text]').forEach((s) => (s.textContent = r.cv.label));
  const home = document.querySelector<HTMLAnchorElement>('.site-header .mark');
  if (home) home.href = view === 'all' ? '/' : `/${view}`;
  document.title = r.metaTitle;
  document.querySelector('meta[name="description"]')?.setAttribute('content', r.metaDescription);
  if (announce) {
    const live = document.getElementById('lens-live');
    if (live) live.textContent = `Showing the ${r.label === 'Overall' ? 'overall' : r.label} view`;
  }
  revealActive();
  document.dispatchEvent(new CustomEvent('lens:change', { detail: view }));
}

/** Keep the active lens option visible when the track scrolls sideways on small screens. */
function revealActive() {
  const a = document.querySelector<HTMLElement>('[data-lens][aria-current="page"]');
  const track = a?.closest<HTMLElement>('ul');
  if (!a || !track || track.scrollWidth <= track.clientWidth) return;
  track.scrollLeft = a.offsetLeft - (track.clientWidth - a.offsetWidth) / 2;
}

function withTransition(fn: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!reduce && typeof doc.startViewTransition === 'function') doc.startViewTransition(fn);
  else fn();
}

export function initLens() {
  if (ready) return;
  ready = true;
  revealActive();
  const d = data();
  if (!d) return;

  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-lens]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const view = a.dataset.lens as View;
    e.preventDefault();
    if (document.documentElement.dataset.role === view) return;
    history.pushState({ view }, '', a.getAttribute('href'));
    withTransition(() => apply(view, d));
  });

  window.addEventListener('popstate', () => {
    const seg = location.pathname.replace(/\/$/, '').split('/').pop() || '';
    const view = (['ai', 'data', 'dev'].includes(seg) ? seg : 'all') as View;
    withTransition(() => apply(view, d));
  });
}
