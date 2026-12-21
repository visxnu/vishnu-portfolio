import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parseContributionsHtml, pickRepos, summarise } from '../src/lib/github';
import fixture from './fixtures/github.json' with { type: 'json' };

// The test build renders tests/fixtures/github.json (see playwright.config.ts). Its snapshot
// date is in the past, so the browser tries to refresh from the GitHub API, which each test stubs.
const apiRepo = (name: string, pushed: string, extra: Record<string, unknown> = {}) => ({
  name, html_url: `https://github.com/visxnu/${name}`, description: `${name} description`, language: 'Python',
  stargazers_count: 0, pushed_at: pushed, fork: false, archived: false, ...extra,
});

test.beforeEach(async ({ page }) => {
  await page.route(/onrender\.com/, (r) => r.fulfill({ status: 204, body: '' }));
});

test.describe('build-time parsing', () => {
  test('parses the public contributions page', () => {
    const html = `
      <h2 class="f4 text-normal mb-2">  1,204 contributions in the last year </h2>
      <table><tbody>
        <tr><td tabindex="0" data-ix="0" style="width: 10px" data-date="2026-12-13" id="contribution-day-component-0-0" data-level="0" role="gridcell" class="ContributionCalendar-day"></td>
            <td data-date="2026-12-20" id="contribution-day-component-0-1" data-level="2" class="ContributionCalendar-day"></td></tr>
        <tr><td data-date="2026-12-14" id="contribution-day-component-1-0" data-level="4" class="ContributionCalendar-day"></td></tr>
        <tr><td data-date="2026-12-15" id="d3" data-level="1"></td></tr>
        <tr><td data-date="2026-12-16" id="d4" data-level="0"></td></tr>
        <tr><td data-date="2026-12-17" id="d5" data-level="0"></td></tr>
        <tr><td data-date="2026-12-18" id="d6" data-level="0"></td></tr>
        <tr><td data-date="2026-12-19" id="d7" data-level="0"></td></tr>
      </tbody></table>
      <tool-tip id="t1" for="contribution-day-component-0-0" popover="manual">No contributions on December 13th.</tool-tip>
      <tool-tip id="t2" for="contribution-day-component-0-1" popover="manual">5 contributions on December 20th.</tool-tip>
      <tool-tip id="t3" for="contribution-day-component-1-0" popover="manual">1,012 contributions on December 14th.</tool-tip>
      <tool-tip id="t4" for="d3" popover="manual">1 contribution on December 15th.</tool-tip>`;
    const cal = parseContributionsHtml(html);
    expect(cal.total).toBe(1204);
    expect(cal.weeks.map((w) => w.length)).toEqual([7, 1]);
    expect(cal.weeks[0][0]).toEqual({ date: '2026-12-13', count: 0, level: 0 });
    expect(cal.weeks[0][1]).toEqual({ date: '2026-12-14', count: 1012, level: 4 });
    expect(cal.weeks[0][2].count).toBe(1);
    expect(cal.weeks[1][0]).toEqual({ date: '2026-12-20', count: 5, level: 2 });
    expect(summarise(cal).longest).toBe(2);
  });

  test('keeps own, active repositories, newest first, without the profile README repo', () => {
    const list = [
      apiRepo('old', '2025-01-01T00:00:00Z'),
      apiRepo('visxnu', '2026-12-20T00:00:00Z'),
      apiRepo('forked', '2026-12-19T00:00:00Z', { fork: true }),
      apiRepo('archived', '2026-12-18T00:00:00Z', { archived: true }),
      apiRepo('new', '2026-12-17T00:00:00Z'),
    ];
    expect(pickRepos(list as never, 'visxnu').map((r) => r.name)).toEqual(['new', 'old']);
  });

  test('throws on a page with no calendar so the build falls back', () => {
    expect(() => parseContributionsHtml('<html>rate limited</html>')).toThrow();
  });
});

test.describe('GitHub section', () => {
  test('renders the graph, stats and repositories from the build snapshot', async ({ page }) => {
    await page.route(/api\.github\.com/, (r) => r.abort());
    await page.goto('/');
    const s = page.locator('#github');
    await expect(s.getByRole('heading', { name: 'Live from GitHub' })).toBeVisible();
    const days = fixture.calendar.weeks.flat().length;
    await expect(s.locator('rect[data-d]')).toHaveCount(days);
    await expect(s.getByRole('img', { name: new RegExp(`${fixture.calendar.total.toLocaleString('en-GB')} contributions from`) })).toBeAttached();
    await expect(s.locator('.stats dd').first()).toHaveText(fixture.calendar.total.toLocaleString('en-GB'));
    await expect(s.locator('.repo')).toHaveCount(6);
    await expect(s.locator('.repo h4 a').first()).toHaveAttribute('href', 'https://github.com/visxnu/vishnu-portfolio');
    // Repositories with a case study on this site link to it.
    await expect(s.locator('.repo', { hasText: 'fraudshield-upi-fraud-detection' }).getByRole('link', { name: 'Case study' })).toHaveAttribute('href', '/work/fraudshield');
    // Dates become relative once the script runs; the network failure leaves the snapshot in place.
    await expect(s.locator('time[data-gh-ago]').first()).toHaveText(/ago|yesterday|today|hour|minute/);
    await expect(s.locator('[data-gh-status]')).toBeEmpty();
  });

  test('a stale snapshot refreshes from the GitHub API', async ({ page }) => {
    const now = new Date().toISOString();
    await page.route(/api\.github\.com\/users\/visxnu\/repos/, (r) =>
      r.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: [apiRepo('brand-new-repo', now, { stargazers_count: 4 }), apiRepo('visxnu', now), apiRepo('a-fork', now, { fork: true }), apiRepo('documind-rag-assistant', '2026-12-01T00:00:00Z')] }),
    );
    await page.goto('/');
    const repos = page.locator('#github .repo');
    await expect(repos).toHaveCount(2);
    await expect(repos.first().locator('h4')).toHaveText(/brand-new-repo/);
    await expect(repos.first()).toContainText('★ 4');
    await expect(repos.first().getByRole('link', { name: 'Case study' })).toBeHidden();
    await expect(repos.nth(1).getByRole('link', { name: 'Case study' })).toHaveAttribute('href', '/work/documind');
  });

  test('the developer view shows every repository and notes the role; other roles show four', async ({ page }) => {
    await page.route(/api\.github\.com/, (r) => r.abort());
    await page.goto('/dev');
    const s = page.locator('#github');
    await expect(s.locator('.dev-note')).toBeVisible();
    await expect(s.locator('.repo:visible')).toHaveCount(6);
    await page.goto('/data');
    await expect(s.locator('.dev-note')).toBeHidden();
    await expect(s.locator('.repo:visible')).toHaveCount(4);
  });

  test('hovering a day reads out its count', async ({ page, isMobile }) => {
    test.skip(isMobile, 'hover only');
    await page.route(/api\.github\.com/, (r) => r.abort());
    await page.goto('/');
    const day = fixture.calendar.weeks.flat().find((d) => d.count > 1)!;
    await page.locator(`#github rect[data-d="${day.date}"]`).hover();
    await expect(page.locator('[data-gh-hover]')).toHaveText(new RegExp(`^${day.count} contributions on `));
  });

  test('on small screens the graph scrolls and starts at the latest weeks', async ({ page }) => {
    await page.route(/api\.github\.com/, (r) => r.abort());
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/');
    const scroller = page.locator('[data-gh-scroller]');
    await scroller.scrollIntoViewIfNeeded();
    const [left, max] = await scroller.evaluate((el) => [el.scrollLeft, el.scrollWidth - el.clientWidth]);
    expect(max).toBeGreaterThan(0);
    expect(left).toBeGreaterThanOrEqual(max - 1);
  });

  test('the command palette jumps to the section', async ({ page }) => {
    await page.route(/api\.github\.com/, (r) => r.abort());
    await page.goto('/work/fraudshield');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox', { name: 'Search commands' }).fill('github activity');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/#github$/);
    await expect(page.locator('#github')).toBeInViewport();
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`passes axe checks (${scheme})`, async ({ page }) => {
      await page.route(/api\.github\.com/, (r) => r.abort());
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('/dev');
      const results = await new AxeBuilder({ page }).include('#github').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
