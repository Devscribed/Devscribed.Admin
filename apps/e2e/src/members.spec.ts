import { expect, test } from '@playwright/test';
import { createProject, resetDatabase } from './support';

test.beforeEach(async ({ request }) => {
  await resetDatabase(request);
});

test('shows an empty state before anything exists', async ({ page }) => {
  await page.goto('/members');
  await expect(page.getByText('No members yet')).toBeVisible();
});

test('creates a member and assigns them to a project', async ({
  page,
  request,
}) => {
  await createProject(request, 'Acme Platform');
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Ada');
  await page.getByLabel('Last name').fill('Lovelace');
  await page.getByLabel('Member type').selectOption('BILLABLE');
  await page.getByLabel('Employment type').selectOption('US_EMPLOYEE');
  await page.getByLabel('Monthly salary (USD)').fill('9500.50');
  await page.getByLabel('Budgeting model').selectOption('OUTSOURCE_HOURLY');
  await page.getByLabel('Project').selectOption({ label: 'Acme Platform' });
  await page.getByTestId('save-member').click();

  const row = page.getByRole('row', { name: /Ada Lovelace/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Billable');
  await expect(row).toContainText('US Employee');
  await expect(row).toContainText('Outsource Hourly Rate');
  await expect(row).toContainText('Acme Platform');
  await expect(row).toContainText('$9,500.50');
});

test('creates a member with no budgeting model and no project', async ({
  page,
}) => {
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Grace');
  await page.getByLabel('Last name').fill('Hopper');
  await page.getByLabel('Member type').selectOption('SUPPORTING');
  await page.getByLabel('Employment type').selectOption('FOREIGN_CONTRACTOR');
  await page.getByLabel('Monthly salary (USD)').fill('4200');
  await page.getByTestId('save-member').click();

  const row = page.getByRole('row', { name: /Grace Hopper/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Supporting');
  await expect(row).toContainText('Unassigned');
});

test('requires first name, last name and salary', async ({ page }) => {
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByTestId('save-member').click();

  await expect(page.getByText('First name is required')).toBeVisible();
  await expect(page.getByText('Last name is required')).toBeVisible();
  await expect(page.getByText('Monthly salary is required')).toBeVisible();
});

test('edits a member and clears their project', async ({ page, request }) => {
  await createProject(request, 'Acme Platform');
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Ada');
  await page.getByLabel('Last name').fill('Lovelace');
  await page.getByLabel('Monthly salary (USD)').fill('9500');
  await page.getByLabel('Project').selectOption({ label: 'Acme Platform' });
  await page.getByTestId('save-member').click();
  await expect(page.getByRole('row', { name: /Ada Lovelace/ })).toContainText(
    'Acme Platform',
  );

  await page.getByRole('button', { name: 'Edit Ada Lovelace' }).click();
  await page.getByLabel('Member type').selectOption('BENCH');
  await page.getByLabel('Monthly salary (USD)').fill('9800');
  await page.getByLabel('Project').selectOption('');
  await page.getByTestId('save-member').click();

  const row = page.getByRole('row', { name: /Ada Lovelace/ });
  await expect(row).toContainText('Bench');
  await expect(row).toContainText('Unassigned');
  await expect(row).toContainText('$9,800.00');
});

test('deletes a member', async ({ page }) => {
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Temp');
  await page.getByLabel('Last name').fill('Person');
  await page.getByLabel('Monthly salary (USD)').fill('100');
  await page.getByTestId('save-member').click();
  await expect(page.getByRole('row', { name: /Temp Person/ })).toBeVisible();

  await page.getByRole('button', { name: 'Delete Temp Person' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();

  await expect(page.getByText('No members yet')).toBeVisible();
});

test('deleting a project unassigns its members but keeps them', async ({
  page,
  request,
}) => {
  await createProject(request, 'Acme Platform');
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Ada');
  await page.getByLabel('Last name').fill('Lovelace');
  await page.getByLabel('Monthly salary (USD)').fill('9500');
  await page.getByLabel('Project').selectOption({ label: 'Acme Platform' });
  await page.getByTestId('save-member').click();
  await expect(page.getByRole('row', { name: /Ada Lovelace/ })).toContainText(
    'Acme Platform',
  );

  await page.goto('/projects');
  await page.getByRole('button', { name: 'Delete Acme Platform' }).click();
  await expect(
    page.getByText('1 member will be unassigned but not deleted.'),
  ).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No projects yet')).toBeVisible();

  await page.goto('/members');
  const row = page.getByRole('row', { name: /Ada Lovelace/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Unassigned');
});

test('accepts a salary that binary floating point rounds badly', async ({
  page,
}) => {
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Odd');
  await page.getByLabel('Last name').fill('Salary');
  await page.getByLabel('Monthly salary (USD)').fill('16.99');
  await page.getByTestId('save-member').click();

  await expect(page.getByRole('row', { name: /Odd Salary/ })).toContainText(
    '$16.99',
  );
});

test('offers Covered as a member type', async ({ page }) => {
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Covered');
  await page.getByLabel('Last name').fill('Person');
  await page.getByLabel('Member type').selectOption('COVERED');
  await page.getByLabel('Monthly salary (USD)').fill('2000');
  await page.getByTestId('save-member').click();

  await expect(page.getByRole('row', { name: /Covered Person/ })).toContainText(
    'Covered',
  );
});

test('offers unbillable type only for unbillable members', async ({ page }) => {
  await page.goto('/members');
  await page.getByTestId('add-member').click();

  // Billable: a budgeting model, no unbillable type.
  await page.getByLabel('Member type').selectOption('BILLABLE');
  await expect(page.getByLabel('Budgeting model')).toBeVisible();
  await expect(page.getByLabel('Unbillable type')).toHaveCount(0);

  // Unbillable: the reverse, defaulting to Others.
  await page.getByLabel('Member type').selectOption('UNBILLABLE');
  await expect(page.getByLabel('Budgeting model')).toHaveCount(0);
  await expect(page.getByLabel('Unbillable type')).toHaveValue('OTHERS');

  // Neither applies to the other types.
  await page.getByLabel('Member type').selectOption('SUPPORTING');
  await expect(page.getByLabel('Budgeting model')).toHaveCount(0);
  await expect(page.getByLabel('Unbillable type')).toHaveCount(0);
});

test('stores the unbillable type and shows it in the table', async ({
  page,
}) => {
  await page.goto('/members');

  await page.getByTestId('add-member').click();
  await page.getByLabel('First name').fill('Mary');
  await page.getByLabel('Last name').fill('Manager');
  await page.getByLabel('Member type').selectOption('UNBILLABLE');
  await page.getByLabel('Unbillable type').selectOption('MANAGEMENT');
  await page.getByLabel('Monthly salary (USD)').fill('4000');
  await page.getByTestId('save-member').click();

  await expect(page.getByRole('row', { name: /Mary Manager/ })).toContainText(
    'Unbillable · Management',
  );
});
