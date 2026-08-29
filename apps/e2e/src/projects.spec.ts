import { expect, test } from '@playwright/test';
import { createMember, createProject, resetDatabase } from './support';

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
  await expect(page.getByTestId('stat-projects')).toContainText('1');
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

test('summarises revenue across projects, flagging any left empty', async ({
  page,
}) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Xeela');
  await page.getByLabel('Revenue (USD)').fill('12860');
  await page.getByTestId('save-project').click();
  await expect(page.getByRole('row', { name: /Xeela/ })).toBeVisible();

  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('New Dream');
  await page.getByLabel('Revenue (USD)').fill('31000');
  await page.getByTestId('save-project').click();
  await expect(page.getByRole('row', { name: /New Dream/ })).toBeVisible();

  await expect(page.getByTestId('stat-projects')).toContainText('2');
  await expect(page.getByTestId('stat-revenue')).toContainText('$43,860.00');
  await expect(page.getByTestId('stat-revenue')).toContainText(
    'Across all projects',
  );

  // A project with no revenue must not be silently averaged away: the total
  // stays the same and the tile says how many are missing.
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Unknown Revenue');
  await page.getByTestId('save-project').click();
  await expect(page.getByRole('row', { name: /Unknown Revenue/ })).toBeVisible();

  await expect(page.getByTestId('stat-revenue')).toContainText('$43,860.00');
  await expect(page.getByTestId('stat-revenue')).toContainText(
    '1 of 3 have no revenue set',
  );
});

test('assigns members to a project from the project form', async ({
  page,
  request,
}) => {
  await createMember(request, 'Ada', 'Lovelace');
  await createMember(request, 'Grace', 'Hopper');
  await page.reload();

  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Xeela');
  await page.getByLabel('Members').fill('lovel');
  await page.getByRole('option', { name: /Ada Lovelace/ }).click();
  await expect(page.getByTestId('member-picker-selected')).toContainText(
    'Ada Lovelace',
  );
  await page.getByTestId('save-project').click();

  await expect(page.getByRole('row', { name: /Xeela/ })).toContainText('1');
  await expect(page.getByTestId('stat-projects')).toContainText(
    '1 members assigned',
  );
});

test('moves a member off their old project when picked for another', async ({
  page,
  request,
}) => {
  const first = await createProject(request, 'New Dream');
  await createProject(request, 'Superconscious');
  await createMember(request, 'Ada', 'Lovelace', first.id);
  await page.reload();

  await expect(page.getByRole('row', { name: /New Dream/ })).toContainText('1');

  // The picker warns that this member currently sits on another project.
  await page.getByRole('button', { name: 'Edit Superconscious' }).click();
  await page.getByLabel('Members').fill('ada');
  await expect(page.getByRole('option', { name: /Ada Lovelace/ })).toContainText(
    'on New Dream',
  );
  await page.getByRole('option', { name: /Ada Lovelace/ }).click();
  await page.getByTestId('save-project').click();

  // Exactly one project holds her, and it is the new one.
  await expect(page.getByRole('row', { name: /Superconscious/ })).toContainText(
    '1',
  );
  await expect(page.getByRole('row', { name: /New Dream/ })).toContainText('0');

  await page.goto('/members');
  await expect(page.getByRole('row', { name: /Ada Lovelace/ })).toContainText(
    'Superconscious',
  );
});

test('removing a member leaves them unassigned, not deleted', async ({
  page,
  request,
}) => {
  const project = await createProject(request, 'New Dream');
  await createMember(request, 'Ada', 'Lovelace', project.id);
  await page.reload();

  await page.getByRole('button', { name: 'Edit New Dream' }).click();
  await page.getByRole('button', { name: 'Remove Ada Lovelace' }).click();
  await page.getByTestId('save-project').click();

  await expect(page.getByRole('row', { name: /New Dream/ })).toContainText('0');

  await page.goto('/members');
  const row = page.getByRole('row', { name: /Ada Lovelace/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Unassigned');
});

test('finds members by typing part of their name', async ({ page, request }) => {
  await createMember(request, 'Ada', 'Lovelace');
  await createMember(request, 'Grace', 'Hopper');
  await createMember(request, 'Alan', 'Turing');
  await page.reload();

  await page.getByTestId('add-project').click();
  await page.getByLabel('Members').click();
  // Everyone is offered before typing.
  await expect(page.getByRole('option')).toHaveCount(3);

  await page.getByLabel('Members').fill('tur');
  await expect(page.getByRole('option')).toHaveCount(1);
  await expect(page.getByRole('option')).toContainText('Alan Turing');

  // Matching is on the whole name, not just the first name.
  await page.getByLabel('Members').fill('hopp');
  await expect(page.getByRole('option')).toContainText('Grace Hopper');

  await page.getByLabel('Members').fill('zzz');
  await expect(page.getByTestId('member-picker')).toContainText(
    'No matches for "zzz"',
  );

  // A picked member drops out of the suggestions.
  await page.getByLabel('Members').fill('ada');
  await page.getByRole('option', { name: /Ada Lovelace/ }).click();
  await page.getByLabel('Members').fill('ada');
  await expect(page.getByTestId('member-picker')).toContainText(
    'No matches for "ada"',
  );
});

test('focuses the first field when the dialog opens, not the close button', async ({
  page,
}) => {
  await page.getByTestId('add-project').click();
  // Typing straight after opening must land in the Name field.
  await page.keyboard.type('Typed Straight In');
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
    'Typed Straight In',
  );
});

test('accepts a revenue that binary floating point rounds badly', async ({
  page,
}) => {
  await page.getByTestId('add-project').click();
  await page.getByLabel('Name', { exact: true }).fill('Odd Revenue');
  await page.getByLabel('Revenue (USD)').fill('16.99');
  await page.getByTestId('save-project').click();

  await expect(page.getByRole('row', { name: /Odd Revenue/ })).toContainText(
    '$16.99',
  );
});
