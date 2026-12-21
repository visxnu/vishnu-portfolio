import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.route(/onrender\.com/, (r) => r.fulfill({ status: 204, body: '' }));
  await page.route(/api\.github\.com/, (r) => r.fulfill({ json: [] }));
});

const palette = (page: Page) => page.locator('[data-cmdk]');
const search = (page: Page) => page.getByRole('combobox', { name: 'Search commands' });

async function openPalette(page: Page) {
  await page.keyboard.press('Control+k');
  await expect(palette(page)).toBeVisible();
  await expect(search(page)).toBeFocused();
}

test.describe('command palette', () => {
  test('Ctrl+K opens it, Escape closes it, and focus returns', async ({ page }) => {
    await page.goto('/');
    const cv = page.locator('.site-header [data-cv]');
    await cv.focus();
    await openPalette(page);
    await page.keyboard.press('Escape');
    await expect(palette(page)).toBeHidden();
    await expect(cv).toBeFocused();
    await page.keyboard.press('Meta+k');
    await expect(palette(page)).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(palette(page)).toBeHidden();
  });

  test('filters as you type, moves with arrow keys, and opens a case study with Enter', async ({ page }) => {
    await page.goto('/');
    await openPalette(page);
    const input = search(page);
    await input.fill('fraud');
    const options = page.locator('[data-cmdk-option]:visible');
    await expect(options).toHaveCount(1);
    await expect(options.first()).toHaveAttribute('aria-selected', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', (await options.first().getAttribute('id'))!);

    await input.fill('cv');
    await expect(options).toHaveCount(3);
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');

    await input.fill('zzzz');
    await expect(page.locator('[data-cmdk-empty]')).toBeVisible();
    await expect(page.locator('[data-cmdk-status]')).toHaveText('0 results');

    await input.fill('documind');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/work\/documind$/);
  });

  test('downloads a CV', async ({ page }) => {
    await page.goto('/');
    await openPalette(page);
    await search(page).fill('data analyst cv');
    const download = page.waitForEvent('download');
    await page.keyboard.press('Enter');
    expect((await download).suggestedFilename()).toBe('Vishnu_Unnikrishnan_Data_Analyst_CV.pdf');
    await expect(palette(page)).toBeHidden();
  });

  test('copies the email address', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/work/fraudshield');
    await openPalette(page);
    await search(page).fill('copy email');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-cmdk-toast]')).toHaveText('Email address copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('vishnuu1690@gmail.com');
  });

  test('switches the role view on the home page without a reload', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1));
    await openPalette(page);
    await search(page).fill('data analyst view');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/data$/);
    await expect(page.locator('html')).toHaveAttribute('data-role', 'data');
    expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
  });

  test('jumps to a home section from a case study', async ({ page }) => {
    await page.goto('/work/shopassist');
    await openPalette(page);
    await search(page).fill('contact');
    await page.locator('[data-cmdk-option]:visible', { hasText: 'Contact' }).first().click();
    await expect(page).toHaveURL(/\/#contact$/);
  });

  test('opens from the header on desktop and from the menu on phones', async ({ page }) => {
    await page.goto('/');
    const headerBtn = page.locator('.cmdk-btn');
    if (await headerBtn.isVisible()) {
      await headerBtn.click();
    } else {
      await page.locator('[data-menu-btn]').click();
      await page.locator('#mobile-menu').getByRole('button', { name: /Search projects/ }).click();
      await expect(page.locator('#mobile-menu')).toBeHidden();
    }
    await expect(palette(page)).toBeVisible();
    await expect(search(page)).toBeFocused();
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`passes axe checks while open (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('/');
      await openPalette(page);
      await search(page).fill('c');
      const results = await new AxeBuilder({ page }).include('[data-cmdk]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
});

test.describe('case study demos', () => {
  for (const slug of ['fraudshield', 'shopassist', 'documind', 'ecommerce-analytics']) {
    test(`${slug} has a demo labelled as illustrative`, async ({ page }) => {
      await page.goto(`/work/${slug}`);
      const demo = page.locator('[data-demo]');
      await expect(demo).toBeVisible();
      await expect(demo.locator('.demo-note')).toContainText('Illustrative');
    });
  }

  test('FraudShield: the threshold slider changes the trade-off, and the best threshold lowers cost', async ({ page }) => {
    await page.goto('/work/fraudshield');
    const recall = page.locator('[data-fd-recall]');
    const cost = page.locator('[data-fd-cost]');
    const range = page.locator('[data-fd-range]');
    await expect(recall).toHaveText('82.6%');
    const parse = async () => Number((await cost.textContent())!.replace(/[^\d]/g, ''));
    const before = await parse();

    await range.fill('-900');
    await expect(recall).toHaveText('100.0%');
    await range.focus();
    await page.keyboard.press('ArrowRight');
    await expect(range).toHaveValue('-895');
    await expect(range).toHaveAttribute('aria-valuetext', /catches .* of fraud/);

    await page.getByRole('button', { name: 'Find the lowest-cost threshold' }).click();
    expect(await parse()).toBeLessThan(before);
  });

  test('ShopAssist: each guardrail layer acts on the right message', async ({ page }) => {
    await page.goto('/work/shopassist');
    const layer = (name: string) => page.locator(`[data-layer="${name}"]`);
    const outcome = page.locator('[data-gd-result]');

    await expect(outcome).toContainText('is delivered');

    await page.getByRole('button', { name: 'Prompt injection' }).click();
    await expect(layer('inject')).toHaveAttribute('data-s', 'block');
    await expect(layer('agent')).toHaveAttribute('data-s', 'skip');
    await expect(outcome).toContainText('Blocked before the model');

    await page.getByRole('button', { name: 'Personal data' }).click();
    await expect(layer('pii')).toHaveAttribute('data-s', 'act');
    await expect(layer('pii')).toContainText('[CARD]');
    await expect(layer('pii')).toContainText('[PHONE]');

    await page.getByRole('button', { name: 'Large refund' }).click();
    await expect(layer('gate')).toHaveAttribute('data-s', 'block');
    await expect(outcome).toContainText('human approval queue');

    await page.getByRole('button', { name: 'Made-up order' }).click();
    await expect(outcome).toContainText('isn’t there');

    await page.fill('#gd-msg', 'I want a refund for order 3002');
    await expect(layer('gate')).toHaveAttribute('data-s', 'act');
    await expect(outcome).toContainText('Shall I go ahead?');
    await expect(page.getByRole('button', { name: 'Small refund' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('DocuMind: cites the page, uses both searches, and refuses when the answer is missing', async ({ page }) => {
    await page.goto('/work/documind');
    const answer = page.locator('[data-rd-answer]');
    await expect(answer).toContainText('page 2');

    await page.getByRole('button', { name: 'What is form IT-7 for?' }).click();
    await expect(answer).toContainText('page 5');
    await page.getByRole('tab', { name: /Vector/ }).click();
    await expect(page.locator('[data-rd-list="meaning"]')).toContainText('No match');

    await page.getByRole('button', { name: 'Is there free parking?' }).click();
    await expect(answer).toContainText('Refused');
    await expect(answer).toContainText('couldn’t find this');

    await page.fill('#rp-input', 'Can I get reimbursed for a taxi?');
    await page.keyboard.press('Enter');
    await expect(answer).toContainText('page 4');
  });

  test('DocuMind: the pipeline stages are keyboard tabs and show the fusion maths', async ({ page }) => {
    await page.goto('/work/documind');
    const chunkTab = page.getByRole('tab', { name: /Chunk/ });
    await expect(chunkTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-rp-panel="chunk"] .chunk.sent').first()).toBeVisible();

    await chunkTab.focus();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: /Prompt/ })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-rp-panel="prompt"] pre')).toContainText('[1] (source: staff-handbook.pdf, page 2)');

    await page.keyboard.press('ArrowLeft');
    const fuse = page.locator('[data-rp-panel="fuse"]');
    await expect(fuse).toBeVisible();
    await expect(fuse.locator('tbody tr.in')).toHaveCount(3);
    await expect(fuse).toContainText('1/61');

    // Clicking a citation jumps back to the chunk it came from.
    await page.locator('[data-rd-answer] .cite').click();
    await expect(chunkTab).toHaveAttribute('aria-selected', 'true');
  });

  test('DocuMind: switching a search off changes what is found, and the eval scores follow', async ({ page }) => {
    await page.goto('/work/documind');
    const answer = page.locator('[data-rd-answer]');
    await expect(page.locator('[data-rp-hit]')).toHaveText('100%');
    await expect(page.locator('[data-rp-ref]')).toHaveText('100%');

    await page.getByRole('button', { name: 'What is form IT-7 for?' }).click();
    await page.getByRole('checkbox', { name: 'Keyword (BM25)' }).uncheck();
    await expect(answer).toContainText('Refused');
    await expect(page.locator('[data-rp-hit]')).not.toHaveText('100%');
    await page.getByRole('checkbox', { name: 'Keyword (BM25)' }).check();
    await expect(answer).toContainText('page 5');

    await page.getByRole('button', { name: 'Can I work from abroad?' }).click();
    await page.getByRole('checkbox', { name: 'Vector' }).uncheck();
    await expect(answer).not.toContainText('another country');
    await page.getByRole('checkbox', { name: 'Vector' }).check();
    await expect(answer).toContainText('another country');

    await page.locator('[data-rp-k]').fill('1');
    await expect(page.locator('[data-rp-hit-l]')).toContainText('hit@1');
    await expect(page.locator('[data-rp-panel="fuse"] tbody tr.in')).toHaveCount(1);

    await page.getByRole('radio', { name: /Small/ }).check();
    await expect(page.locator('[data-rp-sum="chunk"]')).toHaveText('15 chunks');
  });

  test('E-commerce: a 30% discount can never break even, a 10% one can', async ({ page }) => {
    await page.goto('/work/ecommerce-analytics');
    await expect(page.locator('[data-dd-need]')).toHaveText('Impossible');
    await page.locator('[data-dd-discount]').fill('10');
    await expect(page.locator('[data-dd-need]')).toHaveText('+67%');
    await page.locator('[data-dd-lift]').fill('70');
    await expect(page.locator('[data-dd-change]')).toHaveText('+₹5,000');
    await expect(page.locator('[data-dd-verdict]')).toContainText('pays for itself');
  });
});
