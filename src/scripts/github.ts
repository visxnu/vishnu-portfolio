/**
 * Client side of the GitHub section.
 * - Relative dates ("3 days ago") so the build snapshot never reads as stale text.
 * - Hover read-out for the contribution graph.
 * - Fallback: if the build had no repositories, or the snapshot is over a day old, fetch the
 *   public repository list from the GitHub REST API (no token, CORS-enabled, 60 requests per
 *   hour per visitor). Results are cached for the session. Any failure leaves the build
 *   snapshot and the profile link in place.
 */
interface Snapshot {
  login: string;
  fetchedAt: string | null;
  hasRepos: boolean;
  caseStudies: Record<string, string>;
  colors: Record<string, string>;
}
interface ApiRepo {
  name: string; html_url: string; description: string | null; language: string | null;
  stargazers_count: number; pushed_at: string; fork: boolean; archived: boolean;
}

const DAY = 86_400_000;
const CACHE_MS = 30 * 60_000;
let ready = false;

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
export function ago(iso: string, now = Date.now()): string {
  const diff = Date.parse(iso) - now;
  const abs = Math.abs(diff);
  if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), 'minute');
  if (abs < DAY) return rtf.format(Math.round(diff / 3_600_000), 'hour');
  if (abs < 30 * DAY) return rtf.format(Math.round(diff / DAY), 'day');
  if (abs < 365 * DAY) return rtf.format(Math.round(diff / (30 * DAY)), 'month');
  return rtf.format(Math.round(diff / (365 * DAY)), 'year');
}

function relativeDates(root: ParentNode) {
  root.querySelectorAll<HTMLTimeElement>('time[data-gh-ago]').forEach((t) => {
    if (!t.dateTime) return;
    t.textContent = ago(t.dateTime);
    t.title = new Date(t.dateTime).toLocaleString();
  });
}

function graphHover(section: HTMLElement) {
  const svg = section.querySelector<SVGSVGElement>('[data-gh-graph]');
  const out = section.querySelector<HTMLElement>('[data-gh-hover]');
  if (!svg || !out) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  svg.addEventListener('pointerover', (e) => {
    const r = (e.target as Element).closest('rect[data-d]');
    if (!r) return;
    const c = Number(r.getAttribute('data-c'));
    const d = fmt.format(new Date(`${r.getAttribute('data-d')}T00:00:00Z`));
    out.textContent = `${c === 0 ? 'No' : c} contribution${c === 1 ? '' : 's'} on ${d}`;
  });
  svg.addEventListener('pointerleave', () => (out.textContent = ''));

  // On narrow screens the graph scrolls sideways: start at the most recent weeks.
  const scroller = section.querySelector<HTMLElement>('[data-gh-scroller]');
  if (scroller && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = scroller.scrollWidth;
}

async function fetchRepos(login: string): Promise<ApiRepo[]> {
  const key = `gh-repos:${login}`;
  try {
    const hit = JSON.parse(sessionStorage.getItem(key) || 'null') as { t: number; repos: ApiRepo[] } | null;
    if (hit && Date.now() - hit.t < CACHE_MS) return hit.repos;
  } catch { /* storage unavailable */ }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}/repos?sort=pushed&per_page=30&type=owner`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const all = (await res.json()) as ApiRepo[];
    const repos = all
      .filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== login.toLowerCase())
      .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
      .slice(0, 6);
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), repos })); } catch { /* ignore */ }
    return repos;
  } finally {
    clearTimeout(timer);
  }
}

function render(section: HTMLElement, snap: Snapshot, repos: ApiRepo[]) {
  const list = section.querySelector<HTMLOListElement>('[data-gh-repos]');
  const tpl = section.querySelector<HTMLTemplateElement>('template[data-gh-row]');
  if (!list || !tpl) return;
  const rows = repos.map((r) => {
    const li = (tpl.content.firstElementChild as HTMLElement).cloneNode(true) as HTMLElement;
    const a = li.querySelector('h4 a') as HTMLAnchorElement;
    a.href = r.html_url.startsWith('https://github.com/') ? r.html_url : `https://github.com/${snap.login}`;
    (li.querySelector('[data-f="name"]') as HTMLElement).textContent = r.name;
    (li.querySelector('[data-f="desc"]') as HTMLElement).textContent = r.description ?? '';
    const lang = li.querySelector('[data-f="lang"]') as HTMLElement;
    if (r.language) {
      (lang.querySelector('span') as HTMLElement).textContent = r.language;
      (lang.querySelector('.dot') as HTMLElement).style.setProperty('--c', snap.colors[r.language] ?? 'var(--muted)');
    } else lang.hidden = true;
    const stars = li.querySelector('[data-f="stars"]') as HTMLElement;
    if (r.stargazers_count > 0) {
      stars.textContent = `★ ${r.stargazers_count}`;
      stars.setAttribute('aria-label', `${r.stargazers_count} stars`);
    } else stars.hidden = true;
    (li.querySelector('time') as HTMLTimeElement).dateTime = r.pushed_at;
    const cs = li.querySelector('[data-f="cs"]') as HTMLAnchorElement;
    const slug = snap.caseStudies[r.html_url.toLowerCase()];
    if (slug) cs.href = `/work/${slug}`;
    else cs.hidden = true;
    return li;
  });
  list.replaceChildren(...rows);
  relativeDates(list);
}

export function initGitHub() {
  if (ready) return;
  ready = true;
  const section = document.querySelector<HTMLElement>('[data-gh]');
  const raw = section?.querySelector('[data-gh-snapshot]')?.textContent;
  if (!section || !raw) return;
  const snap = JSON.parse(raw) as Snapshot;

  relativeDates(section);
  graphHover(section);

  const stale = !snap.fetchedAt || Date.now() - Date.parse(snap.fetchedAt) > DAY;
  if (snap.hasRepos && !stale) return;

  const status = section.querySelector<HTMLElement>('[data-gh-status]');
  fetchRepos(snap.login)
    .then((repos) => {
      if (repos.length) render(section, snap, repos);
      if (status) status.textContent = repos.length || snap.hasRepos ? '' : 'No public repositories to show yet.';
    })
    .catch(() => {
      // Keep whatever the build rendered. Only explain when there is nothing to show.
      if (status && !snap.hasRepos) status.textContent = 'GitHub could not be reached just now. The full list is on my GitHub profile.';
    });
}
