import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = ['/', '/ai', '/data', '/dev', '/work/shopassist', '/work/fraudshield', '/work/documind', '/work/ecommerce-analytics'];

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

// Keep tests off the real demo hosts.
test.beforeEach(async ({ page }) => {
  await page.route(/onrender\.com/, (r) => r.fulfill({ status: 204, body: '' }));
  await page.route(/api\.github\.com/, (r) => r.fulfill({ json: [] }));
});

for (const path of pages) {
  test(`${path} loads cleanly with title, description and one h1`, async ({ page }) => {
    const errors = trackErrors(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(/Vishnu/);
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBeTruthy();
    await expect(page.locator('h1:visible')).toHaveCount(1);
    expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toMatch(/og\.png$/);
    expect(errors).toEqual([]);
  });

  test(`${path} has no horizontal scroll at 360px`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto(path);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`${path} passes axe accessibility checks (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
}

test('every internal link and download resolves', async ({ page, request }) => {
  const hrefs = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    for (const h of await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))) {
      hrefs.add(h.split('#')[0] || '/');
    }
  }
  for (const h of hrefs) {
    const res = await request.get(h);
    expect(res.status(), h).toBe(200);
  }
  for (const f of ['/robots.txt', '/sitemap-index.xml', '/og.png', '/favicon.svg']) {
    expect((await request.get(f)).status(), f).toBe(200);
  }
});

test('unknown pages return the 404 page', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t here.');
});

test('role lens re-tailors the page, updates the URL and CV, and supports Back', async ({ page }) => {
  await page.goto('/');
  const headline = page.locator('h1');
  await expect(headline).toContainText('I build AI systems, data products');
  const cv = page.locator('.ctas [data-cv]');

  await page.getByRole('link', { name: 'Data Analyst', exact: true }).click();
  await expect(page).toHaveURL(/\/data$/);
  await expect(headline).toContainText('I turn raw data into decisions');
  await expect(cv).toHaveAttribute('href', /Data_Analyst_CV\.pdf$/);
  await expect(cv).toContainText('Download Data Analyst CV');
  await expect(page).toHaveTitle(/Data Analyst/);
  await expect(page.locator('#p-ecommerce-analytics')).toBeVisible();
  await expect(page.locator('#p-shopassist')).toBeHidden();

  await page.getByRole('link', { name: 'Software Developer', exact: true }).click();
  await expect(page).toHaveURL(/\/dev$/);
  await expect(cv).toHaveAttribute('href', /Software_Developer_CV\.pdf$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/data$/);
  await expect(headline).toContainText('I turn raw data into decisions');
});

test('role pages are pre-rendered for their role', async ({ page }) => {
  await page.goto('/ai');
  await expect(page.locator('html')).toHaveAttribute('data-role', 'ai');
  await expect(page.locator('h1')).toContainText('LLM agents');
  await expect(page.locator('.ctas [data-cv]')).toHaveAttribute('href', /AI_Engineer_CV\.pdf$/);
  await expect(page.getByRole('link', { name: 'AI Engineer', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('CV downloads are real PDFs', async ({ request }) => {
  for (const f of ['AI_Engineer', 'Data_Analyst', 'Software_Developer']) {
    const res = await request.get(`/cv/Vishnu_Unnikrishnan_${f}_CV.pdf`);
    expect(res.status()).toBe(200);
    expect((await res.body()).subarray(0, 4).toString()).toBe('%PDF');
  }
});

test('show all projects reveals all eleven and resets on lens change', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('.list .row:visible');
  await expect(rows).toHaveCount(6);
  const toggle = page.locator('[data-work-toggle]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(rows).toHaveCount(11);
  await page.getByRole('link', { name: 'AI Engineer', exact: true }).click();
  await expect(rows).toHaveCount(5);
});

test('contact form validates, sends, and handles failure', async ({ page }) => {
  await page.goto('/#contact');
  const form = page.locator('[data-contact-form]');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#cf-name-err')).toHaveText('Please enter your name.');
  await expect(page.locator('#cf-name')).toBeFocused();

  await page.fill('#cf-name', 'Test Recruiter');
  await page.fill('#cf-email', 'not-an-email');
  await page.fill('#cf-message', 'Hello');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#cf-email-err')).toContainText('doesn’t look right');
  await expect(page.locator('#cf-message-err')).toContainText('at least');

  let posted = '';
  await page.route('https://api.web3forms.com/submit', async (r) => {
    posted = r.request().postData() || '';
    await r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
  });
  await page.fill('#cf-email', 'recruiter@example.com');
  await page.fill('#cf-message', 'We have an AI engineer role in Dubai.');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('[data-result]')).toContainText('Your message has been sent');
  expect(posted).toContain('test-key');
  expect(posted).toContain('AI engineer role in Dubai');
  await expect(page.locator('#cf-name')).toHaveValue('');

  await page.unroute('https://api.web3forms.com/submit');
  await page.route('https://api.web3forms.com/submit', (r) => r.fulfill({ status: 500, body: '{"success":false}' }));
  await page.fill('#cf-name', 'Test Recruiter');
  await page.fill('#cf-email', 'recruiter@example.com');
  await page.fill('#cf-message', 'Second attempt that fails.');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('[data-result]')).toContainText('could not be sent');
});

test('mobile menu opens, closes with Escape, and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const btn = page.locator('[data-menu-btn]');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-menu')).toBeHidden();
  await expect(btn).toBeFocused();
  await btn.click();
  await page.locator('#mobile-menu').getByRole('link', { name: 'Experience' }).click();
  await expect(page.locator('#mobile-menu')).toBeHidden();
  await expect(page).toHaveURL(/#experience$/);
});

test('copy email button copies the address', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Copy email address' }).click();
  await expect(page.locator('.copied')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('vishnuu1690@gmail.com');
});

test('demo hosts are woken when the work list is on screen', async ({ page }) => {
  const hits: string[] = [];
  await page.route(/onrender\.com/, (r) => { hits.push(r.request().url()); return r.fulfill({ status: 204, body: '' }); });
  await page.goto('/');
  await page.locator('#work').scrollIntoViewIfNeeded();
  await expect.poll(() => hits.length).toBe(4);
});
