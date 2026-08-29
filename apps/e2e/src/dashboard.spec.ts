import { expect, test } from '@playwright/test';
import { resetDatabase, seedExpense, seedMember, seedProject } from './support';

/**
 * A known set of numbers, so every total on the page can be checked by hand:
 *
 *   salaries    5000 + 3000 + 2000 + 1000 + 4000 = 15000
 *   revenue     20000 + 5000                     = 25000
 *   monthly     1500 + 500                       = 2000
 *   per member  100 x 5 members                  = 500
 *   expenses    2000 + 500                       = 2500
 *   profit      25000 - 15000 - 2500             = 7500
 */
async function seedKnownData(request: Parameters<typeof seedMember>[0]) {
  await seedMember(request, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    memberType: 'BILLABLE',
    monthlySalary: 5000,
  });
  await seedMember(request, {
    firstName: 'Alan',
    lastName: 'Turing',
    memberType: 'BILLABLE',
    monthlySalary: 3000,
  });
  await seedMember(request, {
    firstName: 'Grace',
    lastName: 'Hopper',
    memberType: 'UNBILLABLE',
    monthlySalary: 2000,
  });
  await seedMember(request, {
    firstName: 'Edsger',
    lastName: 'Dijkstra',
    memberType: 'SUPPORTING',
    monthlySalary: 1000,
  });
  await seedMember(request, {
    firstName: 'Barbara',
    lastName: 'Liskov',
    memberType: 'BENCH',
    monthlySalary: 4000,
  });

  await seedProject(request, 'New Dream', 20000);
  await seedProject(request, 'Xeela', 5000);

  await seedExpense(request, 'Office', 1500, 'MONTHLY');
  await seedExpense(request, 'Bank fees', 500, 'MONTHLY');
  await seedExpense(request, 'Software', 100, 'PER_MEMBER', 'ALL_MODELS');
}

test.beforeEach(async ({ request }) => {
  await resetDatabase(request);
});

test('groups members by type with a count and total for each', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  const panel = page.getByTestId('members-panel');
  await expect(panel).toContainText('Billable');
  await expect(panel).toContainText('Unbillable');
  await expect(panel).toContainText('Supporting');
  await expect(panel).toContainText('Bench');

  // Each group header carries its own count and salary total.
  const groupTotals: [string, string, string][] = [
    ['BILLABLE', '2', '$8,000.00'],
    ['UNBILLABLE', '1', '$2,000.00'],
    ['SUPPORTING', '1', '$1,000.00'],
    ['BENCH', '1', '$4,000.00'],
  ];
  for (const [type, count, total] of groupTotals) {
    const header = page.getByTestId(`group-${type}`);
    await expect(header).toContainText(count);
    await expect(header).toContainText(total);
  }

  await expect(page.getByTestId('members-total')).toContainText(
    'All members (5)',
  );
  await expect(page.getByTestId('members-total')).toContainText('$15,000.00');
});

test('totals expenses, multiplying per-member cost by headcount', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  const panel = page.getByTestId('expenses-panel');
  await expect(panel).toContainText('Office');
  await expect(panel).toContainText('Bank fees');
  // The per-member expense is not itemised here, only its total.
  await expect(panel).not.toContainText('Software');

  await expect(page.getByTestId('monthly-total')).toContainText('$2,000.00');
  await expect(page.getByTestId('per-member-total')).toContainText(
    '$100.00 × 5 members',
  );
  await expect(page.getByTestId('per-member-total')).toContainText('$500.00');
  await expect(page.getByTestId('expenses-total')).toContainText('$2,500.00');
});

test('lists projects and totals their revenue', async ({ page, request }) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  const panel = page.getByTestId('projects-panel');
  await expect(panel).toContainText('New Dream');
  await expect(panel).toContainText('$20,000.00');
  await expect(panel).toContainText('Xeela');
  await expect(page.getByTestId('revenue-total')).toContainText('$25,000.00');
});

test('shows profitability as revenue minus salaries minus expenses', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  const table = page.getByTestId('profitability');
  await expect(table).toContainText('$25,000.00');
  await expect(table).toContainText('$15,000.00');
  await expect(table).toContainText('$2,500.00');
  await expect(page.getByTestId('profit-value')).toContainText('$7,500.00');
  await expect(page.getByTestId('profit-value')).not.toContainText('Loss');
});

test('flags a loss when costs exceed revenue', async ({ page, request }) => {
  await seedMember(request, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    monthlySalary: 5000,
  });
  await seedProject(request, 'Small Project', 1000);
  await page.goto('/dashboard');

  // A minus sign carries the meaning; the tag means colour is not the only cue.
  await expect(page.getByTestId('profit-value')).toContainText('-$4,000.00');
  await expect(page.getByTestId('profit-value')).toContainText('Loss');
});

test('counts a project with no revenue as nothing, not as a gap', async ({
  page,
  request,
}) => {
  await seedProject(request, 'Known', 1000);
  await seedProject(request, 'Unknown', null);
  await page.goto('/dashboard');

  await expect(page.getByTestId('projects-panel')).toContainText('Unknown');
  await expect(page.getByTestId('revenue-total')).toContainText('$1,000.00');
});

test('leads with headline tiles for members, salaries and expenses', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await expect(page.getByTestId('stat-members')).toContainText('5');
  await expect(page.getByTestId('stat-members')).toContainText('2 billable');

  await expect(page.getByTestId('stat-salaries')).toContainText('$15,000.00');

  const expensesTile = page.getByTestId('stat-expenses');
  await expect(expensesTile).toContainText('$2,500.00');
  // The tile shows how the total splits, so it is not a number without a story.
  await expect(expensesTile).toContainText('$2,000.00 monthly');
  await expect(expensesTile).toContainText('$500.00 per member');
});

test('every member starts checked and counted', async ({ page, request }) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  const boxes = page.getByTestId('members-panel').getByRole('checkbox');
  await expect(boxes).toHaveCount(5);
  for (let i = 0; i < 5; i += 1) {
    await expect(boxes.nth(i)).toBeChecked();
  }
  await expect(page.getByTestId('include-all-members')).toHaveCount(0);
});

test('unchecking a member removes them from every calculation', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Ada Lovelace in calculations' })
    .uncheck();

  // Her group loses the head and the salary.
  const billable = page.getByTestId('group-BILLABLE');
  await expect(billable).toContainText('1');
  await expect(billable).toContainText('$3,000.00');

  // So do the overall totals.
  await expect(page.getByTestId('members-total')).toContainText(
    'All members (4)',
  );
  await expect(page.getByTestId('members-total')).toContainText('$10,000.00');
  await expect(page.getByTestId('stat-members')).toContainText('1 excluded');

  // Headcount drives the per-member expenses, so that shrinks too: 100 x 4.
  await expect(page.getByTestId('per-member-total')).toContainText(
    '$100.00 × 4 members',
  );
  await expect(page.getByTestId('per-member-total')).toContainText('$400.00');
  await expect(page.getByTestId('expenses-total')).toContainText('$2,400.00');

  // Profit follows: 25000 - 10000 - 2400.
  await expect(page.getByTestId('profit-value')).toContainText('$12,600.00');
});

test('an excluded member stays listed so they can be brought back', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  const box = page.getByRole('checkbox', {
    name: 'Include Ada Lovelace in calculations',
  });
  await box.uncheck();
  await expect(page.getByTestId('members-panel')).toContainText('Ada Lovelace');

  await box.check();
  await expect(page.getByTestId('members-total')).toContainText('$15,000.00');
  await expect(page.getByTestId('include-all-members')).toHaveCount(0);
});

test('include all clears every exclusion at once', async ({ page, request }) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Ada Lovelace in calculations' })
    .uncheck();
  await page
    .getByRole('checkbox', { name: 'Include Alan Turing in calculations' })
    .uncheck();
  await expect(page.getByTestId('members-total')).toContainText('$7,000.00');

  await page.getByTestId('include-all-members').click();
  await expect(page.getByTestId('members-total')).toContainText('$15,000.00');
  await expect(page.getByTestId('stat-members')).not.toContainText('excluded');
});

test('exclusions survive a reload but never reach the member record', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Ada Lovelace in calculations' })
    .uncheck();
  await page.reload();
  await expect(page.getByTestId('members-total')).toContainText('$10,000.00');

  // The exclusion is a dashboard what-if: the member is untouched elsewhere.
  await page.goto('/members');
  const row = page.getByRole('row', { name: /Ada Lovelace/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText('$5,000.00');
  await expect(page.getByTestId('stat-members')).toContainText('5');

  await page.goto('/dashboard');
  await page.getByTestId('include-all-members').click();
});

test('unchecking a monthly expense removes it from the totals', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Office in calculations' })
    .uncheck();

  // Monthly drops from 2000 to 500, so all expenses drop from 2500 to 1000.
  await expect(page.getByTestId('monthly-total')).toContainText('$500.00');
  await expect(page.getByTestId('expenses-total')).toContainText('$1,000.00');
  await expect(page.getByTestId('stat-expenses')).toContainText('$1,000.00');

  // Profit rises by the same 1500: 25000 - 15000 - 1000.
  await expect(page.getByTestId('profit-value')).toContainText('$9,000.00');

  // It stays listed so it can be brought back.
  await expect(page.getByTestId('expenses-panel')).toContainText('Office');
});

test('unchecking a project removes its revenue from the totals', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include New Dream in calculations' })
    .uncheck();

  // Revenue drops from 25000 to 5000.
  await expect(page.getByTestId('revenue-total')).toContainText('$5,000.00');
  // 5000 - 15000 - 2500 is a loss.
  await expect(page.getByTestId('profit-value')).toContainText('-$12,500.00');
  await expect(page.getByTestId('profit-value')).toContainText('Loss');

  await expect(page.getByTestId('projects-panel')).toContainText('New Dream');
});

test('each panel clears only its own exclusions', async ({ page, request }) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Ada Lovelace in calculations' })
    .uncheck();
  await page
    .getByRole('checkbox', { name: 'Include Office in calculations' })
    .uncheck();
  await page
    .getByRole('checkbox', { name: 'Include New Dream in calculations' })
    .uncheck();

  await expect(page.getByTestId('include-all-members')).toContainText('1');
  await expect(page.getByTestId('include-all-expenses')).toContainText('1');
  await expect(page.getByTestId('include-all-projects')).toContainText('1');

  await page.getByTestId('include-all-expenses').click();

  // Only the expenses came back.
  await expect(page.getByTestId('monthly-total')).toContainText('$2,000.00');
  await expect(page.getByTestId('include-all-expenses')).toHaveCount(0);
  await expect(page.getByTestId('include-all-members')).toContainText('1');
  await expect(page.getByTestId('include-all-projects')).toContainText('1');
});

test('expense and project exclusions survive a reload', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Office in calculations' })
    .uncheck();
  await page
    .getByRole('checkbox', { name: 'Include Xeela in calculations' })
    .uncheck();
  await page.reload();

  await expect(page.getByTestId('monthly-total')).toContainText('$500.00');
  await expect(page.getByTestId('revenue-total')).toContainText('$20,000.00');

  // And they changed nothing about the records themselves.
  await page.goto('/expenses');
  await expect(page.getByTestId('monthly-total')).toContainText('$2,000.00');
  await page.goto('/projects');
  await expect(page.getByTestId('stat-revenue')).toContainText('$25,000.00');
});

test('shows a member their project, and nothing when unassigned', async ({
  page,
  request,
}) => {
  const project = await seedProject(request, 'New Dream', 20000);
  await seedMember(request, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    monthlySalary: 5000,
    projectId: project.id,
  });
  await seedMember(request, {
    firstName: 'Grace',
    lastName: 'Hopper',
    monthlySalary: 2000,
  });
  await page.goto('/dashboard');

  const assigned = page
    .getByTestId('members-panel')
    .getByRole('listitem')
    .filter({ hasText: 'Ada Lovelace' });
  await expect(assigned).toContainText('New Dream');

  const unassigned = page
    .getByTestId('members-panel')
    .getByRole('listitem')
    .filter({ hasText: 'Grace Hopper' });
  await expect(unassigned).not.toContainText('New Dream');
  // No placeholder for someone with no project: the row just carries the name.
  await expect(unassigned).toContainText('Grace Hopper');
});

test('groups covered members in their own group, after billable', async ({
  page,
  request,
}) => {
  await seedMember(request, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    memberType: 'BILLABLE',
    monthlySalary: 5000,
  });
  await seedMember(request, {
    firstName: 'Grace',
    lastName: 'Hopper',
    memberType: 'COVERED',
    monthlySalary: 2000,
  });
  await seedMember(request, {
    firstName: 'Alan',
    lastName: 'Turing',
    memberType: 'COVERED',
    monthlySalary: 1500,
  });
  await page.goto('/dashboard');

  const covered = page.getByTestId('group-COVERED');
  await expect(covered).toContainText('Covered');
  await expect(covered).toContainText('2');
  await expect(covered).toContainText('$3,500.00');

  // Covered sits between Billable and Unbillable, as the spec lists it.
  const headings = await page
    .getByTestId('members-panel')
    .locator('[data-testid^="group-"]')
    .allTextContents();
  expect(headings[0]).toContain('Billable');
  expect(headings[1]).toContain('Covered');
  expect(headings[2]).toContain('Unbillable');

  // And it counts toward the overall totals like any other group.
  await expect(page.getByTestId('members-total')).toContainText(
    'All members (3)',
  );
  await expect(page.getByTestId('members-total')).toContainText('$8,500.00');
});
