import { expect, test } from '@playwright/test';
import { resetDatabase } from './support';

test.beforeEach(async ({ request, page }) => {
  await resetDatabase(request);
  await page.goto('/expenses');
});

test('shows both tables empty before anything exists', async ({ page }) => {
  await expect(page.getByText('Nothing here yet.')).toHaveCount(2);
});

test('adds a monthly expense and totals it', async ({ page }) => {
  await page.getByTestId('add-monthly').click();
  await page.getByLabel('Name', { exact: true }).fill('Office');
  await page.getByLabel('Cost per month (USD)').fill('1500');
  await page.getByTestId('save-expense').click();

  await expect(page.getByTestId('monthly-table')).toContainText('Office');
  await expect(page.getByTestId('monthly-total')).toContainText('$1,500.00');

  await page.getByTestId('add-monthly').click();
  await page.getByLabel('Name', { exact: true }).fill('Bank fees');
  await page.getByLabel('Cost per month (USD)').fill('50');
  await page.getByTestId('save-expense').click();

  await expect(page.getByTestId('monthly-total')).toContainText('$1,550.00');
  await expect(page.getByTestId('stat-monthly')).toContainText('$1,550.00');
});

test('adds a per-member expense with its coverage', async ({ page }) => {
  await page.getByTestId('add-per-member').click();
  await page.getByLabel('Name', { exact: true }).fill('AI subscriptions');
  await page.getByLabel('Cost per member (USD)').fill('120');
  await page.getByLabel('Covered by').selectOption('ONLY_OUTSOURCE');
  await page.getByTestId('save-expense').click();

  const row = page
    .getByTestId('per-member-table')
    .getByRole('row', { name: /AI subscriptions/ });
  await expect(row).toContainText('Only outsource');
  await expect(row).toContainText('$120.00');
  await expect(page.getByTestId('per-member-total')).toContainText('$120.00');
});

test('keeps the two kinds in their own tables', async ({ page }) => {
  await page.getByTestId('add-monthly').click();
  await page.getByLabel('Name', { exact: true }).fill('Office');
  await page.getByLabel('Cost per month (USD)').fill('1500');
  await page.getByTestId('save-expense').click();
  await expect(page.getByTestId('monthly-table')).toContainText('Office');

  await page.getByTestId('add-per-member').click();
  await page.getByLabel('Name', { exact: true }).fill('Laptop');
  await page.getByLabel('Cost per member (USD)').fill('80');
  await page.getByTestId('save-expense').click();

  await expect(page.getByTestId('per-member-table')).toContainText('Laptop');
  await expect(page.getByTestId('per-member-table')).not.toContainText('Office');
  await expect(page.getByTestId('monthly-table')).not.toContainText('Laptop');
});

test('a monthly expense has no coverage field', async ({ page }) => {
  await page.getByTestId('add-monthly').click();
  // Coverage only means something per member, so it must not be offered here.
  await expect(page.getByLabel('Covered by')).toHaveCount(0);
});

test('rejects a negative cost', async ({ page }) => {
  await page.getByTestId('add-monthly').click();
  await page.getByLabel('Name', { exact: true }).fill('Bad');
  await page.getByLabel('Cost per month (USD)').fill('-5');
  await page.getByTestId('save-expense').click();

  await expect(page.getByText('Cost cannot be negative')).toBeVisible();
});

test('edits and deletes an expense', async ({ page }) => {
  await page.getByTestId('add-monthly').click();
  await page.getByLabel('Name', { exact: true }).fill('Office');
  await page.getByLabel('Cost per month (USD)').fill('1500');
  await page.getByTestId('save-expense').click();
  await expect(page.getByTestId('monthly-total')).toContainText('$1,500.00');

  await page.getByRole('button', { name: 'Edit Office' }).click();
  await page.getByLabel('Cost per month (USD)').fill('1800');
  await page.getByTestId('save-expense').click();
  await expect(page.getByTestId('monthly-total')).toContainText('$1,800.00');

  await page.getByRole('button', { name: 'Delete Office' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByTestId('monthly-table')).toHaveCount(0);
});

test('accepts prices that binary floating point rounds badly', async ({
  page,
}) => {
  // 16.99 * 100 is 1698.9999999999998, so a naive decimal-place check on the
  // parsed number rejects it. These are ordinary prices and must all save.
  for (const [name, price] of [
    ['Adobe', '16.99'],
    ['Tiny', '0.07'],
    ['Odd', '1.13'],
  ]) {
    await page.getByTestId('add-monthly').click();
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByLabel('Cost per month (USD)').fill(price);
    await page.getByTestId('save-expense').click();
    await expect(page.getByTestId('monthly-table')).toContainText(name);
  }

  await expect(page.getByText('At most 2 decimal places')).toHaveCount(0);
  // 16.99 + 0.07 + 1.13
  await expect(page.getByTestId('monthly-total')).toContainText('$18.19');
});

test('still rejects a third decimal place', async ({ page }) => {
  await page.getByTestId('add-monthly').click();
  await page.getByLabel('Name', { exact: true }).fill('Too precise');
  await page.getByLabel('Cost per month (USD)').fill('1.239');
  await page.getByTestId('save-expense').click();

  await expect(page.getByText('At most 2 decimal places')).toBeVisible();
});
