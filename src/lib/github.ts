/**
 * Build-time GitHub data: recent public repositories and the contribution calendar.
 *
 * Runs only during `astro build` (never in the browser), so a GITHUB_TOKEN set in the
 * build environment is never shipped to visitors. Every source is optional: if GitHub is
 * slow, rate-limited or unreachable the build still succeeds and the section falls back to
 * a client-side fetch of public repositories (see src/scripts/github.ts).
 *
 * Environment variables (all optional):
 *   GITHUB_TOKEN    a token with no scopes; raises the rate limit and enables the GraphQL calendar
 *   GITHUB_FIXTURE  path to a JSON snapshot to use instead of the network (tests, offline work)
 *   GITHUB_OFFLINE  set to 1 to skip the network entirely
 */
import { readFile } from 'node:fs/promises';

export interface Repo {
  name: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  pushedAt: string;
  topics: string[];
}

export interface Day { date: string; count: number; level: 0 | 1 | 2 | 3 | 4; }

export interface Calendar {
  total: number;
  /** Columns of 7 days, Sunday first, oldest week first. The first week may start part-way. */
  weeks: Day[][];
}

export interface Activity {
  login: string;
  profileUrl: string;
  publicRepos: number | null;
  repos: Repo[];
  calendar: Calendar | null;
  fetchedAt: string;
}

const TIMEOUT_MS = 8000;
const UA = 'portfolio-site-build';

function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

async function get(url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: { 'User-Agent': UA, ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res;
}

function apiHeaders(token?: string): Record<string, string> {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

interface ApiRepo {
  name: string; html_url: string; description: string | null; language: string | null;
  stargazers_count: number; forks_count: number; pushed_at: string; fork: boolean; archived: boolean;
  topics?: string[];
}

/** Public, non-fork, non-archived repositories, most recently pushed first. The profile README repo is skipped. */
export function pickRepos(list: ApiRepo[], login: string, limit = 6): Repo[] {
  return list
    .filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== login.toLowerCase())
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, limit)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      pushedAt: r.pushed_at,
      topics: r.topics ?? [],
    }));
}

async function fetchRepos(login: string, token?: string) {
  const headers = apiHeaders(token);
  const [user, repos] = await Promise.all([
    get(`https://api.github.com/users/${login}`, { headers }).then((r) => r.json() as Promise<{ public_repos: number }>),
    get(`https://api.github.com/users/${login}/repos?sort=pushed&per_page=100&type=owner`, { headers }).then(
      (r) => r.json() as Promise<ApiRepo[]>,
    ),
  ]);
  return { publicRepos: user.public_repos, repos: pickRepos(repos, login) };
}

const LEVELS: Record<string, Day['level']> = {
  NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4,
};

/** Exact calendar through the GraphQL API. Needs a token (any token, no scopes). */
async function fetchCalendarGraphQL(login: string, token: string): Promise<Calendar> {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  const res = await get('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...apiHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json = (await res.json()) as {
    data?: { user?: { contributionsCollection: { contributionCalendar: {
      totalContributions: number;
      weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[];
    } } } };
  };
  const cal = json.data?.user?.contributionsCollection.contributionCalendar;
  if (!cal) throw new Error('GraphQL returned no calendar');
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 })),
    ),
  };
}

function attr(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
}

/**
 * Parses the public contributions fragment at github.com/users/<login>/contributions.
 * Day cells carry data-date and data-level; the counts are in the <tool-tip> for each cell.
 */
export function parseContributionsHtml(html: string): Calendar {
  const tips = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    const n = m[2].match(/([\d,]+)\s+contributions?/);
    tips.set(m[1], n ? Number(n[1].replace(/,/g, '')) : 0);
  }

  const days: Day[] = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="[^"]*"[^>]*>/g)) {
    const tag = m[0];
    const date = attr(tag, 'data-date')!;
    const level = Math.min(4, Math.max(0, Number(attr(tag, 'data-level') ?? 0))) as Day['level'];
    const id = attr(tag, 'id');
    days.push({ date, level, count: (id ? tips.get(id) : undefined) ?? (level > 0 ? 1 : 0) });
  }
  if (days.length < 7) throw new Error('No contribution days found');
  days.sort((a, b) => a.date.localeCompare(b.date));

  const weeks: Day[][] = [];
  for (const d of days) {
    const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    if (dow === 0 || weeks.length === 0) weeks.push([]);
    weeks[weeks.length - 1].push(d);
  }

  const heading = html.match(/([\d,]+)\s+contributions?\s+in the last year/);
  const total = heading ? Number(heading[1].replace(/,/g, '')) : days.reduce((s, d) => s + d.count, 0);
  return { total, weeks };
}

async function fetchCalendarHtml(login: string): Promise<Calendar> {
  const res = await get(`https://github.com/users/${login}/contributions`, { headers: { Accept: 'text/html' } });
  return parseContributionsHtml(await res.text());
}

async function settle<T>(label: string, p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    console.warn(`[github] ${label} unavailable: ${(e as Error).message}`);
    return null;
  }
}

let cached: Promise<Activity | null> | undefined;

/** Fetched once per build and shared by every page that renders the section. */
export function getActivity(login: string): Promise<Activity | null> {
  cached ??= load(login);
  return cached;
}

async function load(login: string): Promise<Activity | null> {
  const fixture = env('GITHUB_FIXTURE');
  if (fixture) return JSON.parse(await readFile(fixture, 'utf8')) as Activity;
  if (env('GITHUB_OFFLINE') === '1') return null;

  const token = env('GITHUB_TOKEN');
  const [repos, calendar] = await Promise.all([
    settle('repositories', fetchRepos(login, token)),
    settle(
      'contribution calendar',
      token
        ? fetchCalendarGraphQL(login, token).catch(() => fetchCalendarHtml(login))
        : fetchCalendarHtml(login),
    ),
  ]);
  if (!repos && !calendar) return null;
  return {
    login,
    profileUrl: `https://github.com/${login}`,
    publicRepos: repos?.publicRepos ?? null,
    repos: repos?.repos ?? [],
    calendar,
    fetchedAt: new Date().toISOString(),
  };
}

/** Summary figures for the calendar, worked out at build time. */
export function summarise(cal: Calendar) {
  const days = cal.weeks.flat();
  let longest = 0, run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const active = days.filter((d) => d.count > 0).length;
  const byMonth = new Map<string, number>();
  for (const d of days) byMonth.set(d.date.slice(0, 7), (byMonth.get(d.date.slice(0, 7)) ?? 0) + d.count);
  const busiest = [...byMonth].sort((a, b) => b[1] - a[1])[0];
  return { active, longest, busiest: busiest && busiest[1] > 0 ? { month: busiest[0], count: busiest[1] } : null };
}
