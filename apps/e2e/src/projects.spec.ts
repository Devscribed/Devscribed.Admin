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
