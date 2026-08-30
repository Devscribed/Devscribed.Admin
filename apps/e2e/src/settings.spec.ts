import { expect, test } from '@playwright/test';
import { resetDatabase, seedExpense } from './support';

test.beforeEach(async ({ request }) => {
  await resetDatabase(request);
});

test('starts from the documented defaults', async ({ page }) => {
  await page.goto('/settings');

  await expect(page.getByLabel('Average working hours per month')).toHaveValue(
    '168',
  );
  await expect(page.getByLabel('Vacation savings (% of salary)')).toHaveValue(
    '0',
  );
  await expect(
    page.getByLabel('Average per member expense (USD)'),
  ).toHaveValue('0');
});

test('offers only the three planned month lengths', async ({ page }) => {
  await page.goto('/settings');

  // toHaveText auto-waits; allTextContents does not, and would read an empty
  // list while the page is still fetching.
  await expect(
    page.getByLabel('Average working hours per month').locator('option'),
  ).toHaveText(['160', '168', '176']);
});

test('saves every setting and keeps them after a reload', async ({ page }) => {
  await page.goto('/settings');

  await page.getByLabel('Average working hours per month').selectOption('176');
  await page.getByLabel('Vacation savings (% of salary)').fill('8.33');
  await page.getByLabel('Average per member expense (USD)').fill('200');
  await page
    .getByLabel('Staff budget per billable member (USD)')
    .fill('100');
  await page
    .getByLabel('Office budget per billable member (USD)')
    .fill('100');
  await page
    .getByLabel('Design budget per billable member (USD)')
    .fill('150');
  await page
    .getByLabel('Management budget per billable member (USD)')
    .fill('400');
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Average working hours per month')).toHaveValue(
    '176',
  );
  await expect(page.getByLabel('Vacation savings (% of salary)')).toHaveValue(
    '8.33',
  );
  await expect(
    page.getByLabel('Average per member expense (USD)'),
  ).toHaveValue('200');
  await expect(
    page.getByLabel('Design budget per billable member (USD)'),
  ).toHaveValue('150');
  await expect(
    page.getByLabel('Management budget per billable member (USD)'),
  ).toHaveValue('400');
});

test('rejects a vacation percent above 100', async ({ page }) => {
  await page.goto('/settings');

  await page.getByLabel('Vacation savings (% of salary)').fill('120');
  await page.getByTestId('save-settings').click();

  await expect(
    page.getByText('Vacation savings percent cannot be above 100'),
  ).toBeVisible();
});

test('rejects a negative budget', async ({ page }) => {
  await page.goto('/settings');

  await page.getByLabel('Staff budget per billable member (USD)').fill('-5');
  await page.getByTestId('save-settings').click();

  await expect(page.getByText('Budget cannot be negative')).toBeVisible();
});

test('suggests the recorded per-member expenses without applying them', async ({
  page,
  request,
}) => {
  await seedExpense(request, 'Github', 4, 'PER_MEMBER', 'ALL_MODELS');
  await seedExpense(request, 'Slack', 8.75, 'PER_MEMBER', 'ALL_MODELS');
  await seedExpense(request, 'Office', 1500, 'MONTHLY');
  await page.goto('/settings');

  // Monthly expenses are not part of a per-member figure: 4 + 8.75.
  await expect(page.getByTestId('per-member-suggestion')).toContainText(
    '$12.75',
  );
  // It is only a suggestion: the field keeps its own value until asked.
  await expect(
    page.getByLabel('Average per member expense (USD)'),
  ).toHaveValue('0');

  await page.getByRole('button', { name: 'Use this value' }).click();
  await expect(
    page.getByLabel('Average per member expense (USD)'),
  ).toHaveValue('12.75');

  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved')).toBeVisible();
});
