import { expect, test } from '@playwright/test';
import { resetDatabase } from './support';

test.beforeEach(async ({ request, page }) => {
  await resetDatabase(request);
  await page.goto('/projects');
});

test('shows an empty state before anything exists', async ({ page }) => {
  await expect(page.getByText('No projects yet')).toBeVisible();
});

test('creates a project', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Acme Platform');
  await page.getByTestId('save-project').click();

  const row = page.getByTestId('projects-table').getByRole('row', {
    name: /Acme Platform/,
  });
  await expect(row).toBeVisible();
  await expect(page.getByText('1 total')).toBeVisible();
});

test('rejects a duplicate name', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Acme Platform');
  await page.getByTestId('save-project').click();
  await expect(page.getByTestId('projects-table')).toBeVisible();

  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Acme Platform');
  await page.getByTestId('save-project').click();

  await expect(
    page.getByText('A project named "Acme Platform" already exists'),
  ).toBeVisible();
});

test('renames a project', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Old Name');
  await page.getByTestId('save-project').click();
  await expect(page.getByRole('row', { name: /Old Name/ })).toBeVisible();

  await page.getByRole('button', { name: 'Edit Old Name' }).click();
  await page.getByLabel('Name', { exact: true }).fill('New Name');
  await page.getByTestId('save-project').click();

  await expect(page.getByRole('row', { name: /New Name/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Old Name/ })).toHaveCount(0);
});

test('deletes a project', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Doomed Project');
  await page.getByTestId('save-project').click();
  await expect(page.getByRole('row', { name: /Doomed Project/ })).toBeVisible();

  await page.getByRole('button', { name: 'Delete Doomed Project' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();

  await expect(page.getByText('No projects yet')).toBeVisible();
});

test('leaves revenue empty by default', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('No Revenue Yet');
  await page.getByTestId('save-project').click();

  const row = page.getByRole('row', { name: /No Revenue Yet/ });
  await expect(row).toBeVisible();
  // An unset revenue shows a dash, never $0.00: "not known" must stay
  // distinguishable from "genuinely zero".
  await expect(row).not.toContainText('$0.00');
  await expect(row).toContainText('\u2014');
});

test('stores a revenue and shows it formatted', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Xeela');
  await page.getByLabel('Revenue (USD)').fill('12860');
  await page.getByTestId('save-project').click();

  await expect(page.getByRole('row', { name: /Xeela/ })).toContainText(
    '$12,860.00',
  );
});

test('rejects a negative revenue', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Bad Revenue');
  await page.getByLabel('Revenue (USD)').fill('-5');
  await page.getByTestId('save-project').click();

  await expect(page.getByText('Revenue cannot be negative')).toBeVisible();
});

test('edits the revenue of an existing project', async ({ page }) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Stratagon');
  await page.getByTestId('save-project').click();
  await expect(page.getByRole('row', { name: /Stratagon/ })).toContainText(
    '\u2014',
  );

  await page.getByRole('button', { name: 'Edit Stratagon' }).click();
  await page.getByLabel('Revenue (USD)').fill('15000');
  await page.getByTestId('save-project').click();

  await expect(page.getByRole('row', { name: /Stratagon/ })).toContainText(
    '$15,000.00',
  );
});
