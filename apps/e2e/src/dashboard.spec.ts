import { expect, test } from '@playwright/test';
import {
  resetDatabase,
  seedExpense,
  seedMember,
  seedProject,
  seedSettings,
} from './support';

/**
 * A known set of numbers, so every total on the page can be checked by hand:
 *
 *   salaries    5000 + 3000 + 2000 + 1000 + 4000 = 15000
 *   revenue     20000 + 5000                     = 25000
 *   monthly     1500 + 500                       = 2000
 *   per member  100 x 5 members                  = 500
 *   office      (left at its default)            = 0
 *   expenses    2000 + 500 + 0                   = 2500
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
  await expect(page.getByTestId('office-total')).toContainText('$0.00');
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
  const headers = page
    .getByTestId('members-panel')
    .locator('[data-testid^="group-"]');
  await expect(headers).toHaveCount(5);
  await expect(headers.nth(0)).toContainText('Billable');
  await expect(headers.nth(1)).toContainText('Covered');
  await expect(headers.nth(2)).toContainText('Unbillable');

  // And it counts toward the overall totals like any other group.
  await expect(page.getByTestId('members-total')).toContainText(
    'All members (3)',
  );
  await expect(page.getByTestId('members-total')).toContainText('$8,500.00');
});

test('breaks unbillable members into subgroups with their own totals', async ({
  page,
  request,
}) => {
  await seedMember(request, {
    firstName: 'Mary',
    lastName: 'Manager',
    memberType: 'UNBILLABLE',
    unbillableType: 'MANAGEMENT',
    monthlySalary: 4000,
  });
  await seedMember(request, {
    firstName: 'Dan',
    lastName: 'Designer',
    memberType: 'UNBILLABLE',
    unbillableType: 'DESIGN',
    monthlySalary: 3000,
  });
  await seedMember(request, {
    firstName: 'Otto',
    lastName: 'Other',
    memberType: 'UNBILLABLE',
    unbillableType: 'OTHERS',
    monthlySalary: 2000,
  });
  await page.goto('/dashboard');

  await expect(page.getByTestId('subgroup-MANAGEMENT')).toContainText(
    '$4,000.00',
  );
  await expect(page.getByTestId('subgroup-DESIGN')).toContainText('$3,000.00');
  await expect(page.getByTestId('subgroup-OTHERS')).toContainText('$2,000.00');

  // The parent group still totals all three.
  const unbillable = page.getByTestId('group-UNBILLABLE');
  await expect(unbillable).toContainText('3');
  await expect(unbillable).toContainText('$9,000.00');
});

test('an unbillable member with no type set counts as Others', async ({
  page,
  request,
}) => {
  await seedMember(request, {
    firstName: 'Legacy',
    lastName: 'Member',
    memberType: 'UNBILLABLE',
    monthlySalary: 1500,
  });
  await page.goto('/dashboard');

  await expect(page.getByTestId('subgroup-OTHERS')).toContainText('$1,500.00');
  await expect(page.getByTestId('subgroup-MANAGEMENT')).toContainText('$0.00');
});

test('excluding an unbillable member moves its subgroup total too', async ({
  page,
  request,
}) => {
  await seedMember(request, {
    firstName: 'Mary',
    lastName: 'Manager',
    memberType: 'UNBILLABLE',
    unbillableType: 'MANAGEMENT',
    monthlySalary: 4000,
  });
  await seedMember(request, {
    firstName: 'Mike',
    lastName: 'Manager',
    memberType: 'UNBILLABLE',
    unbillableType: 'MANAGEMENT',
    monthlySalary: 1000,
  });
  await page.goto('/dashboard');
  await expect(page.getByTestId('subgroup-MANAGEMENT')).toContainText(
    '$5,000.00',
  );

  await page
    .getByRole('checkbox', { name: 'Include Mary Manager in calculations' })
    .uncheck();

  await expect(page.getByTestId('subgroup-MANAGEMENT')).toContainText(
    '$1,000.00',
  );
  await expect(page.getByTestId('group-UNBILLABLE')).toContainText('$1,000.00');
});

/**
 * Projected budget, spec 04 section 1.1. Two billable members, so each
 * per-billable-member budget in settings doubles.
 */
async function seedForProjections(
  request: Parameters<typeof seedMember>[0],
): Promise<void> {
  await seedSettings(request, {
    staffBudgetPerBillableMember: 100,
    designBudgetPerBillableMember: 150,
    managementBudgetPerBillableMember: 400,
  });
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
    firstName: 'Sue',
    lastName: 'Support',
    memberType: 'SUPPORTING',
    monthlySalary: 900,
  });
  await seedMember(request, {
    firstName: 'Dan',
    lastName: 'Designer',
    memberType: 'UNBILLABLE',
    unbillableType: 'DESIGN',
    monthlySalary: 1000,
  });
}

test('projects a budget from the billable headcount', async ({
  page,
  request,
}) => {
  await seedForProjections(request);
  await page.goto('/dashboard');

  // Staff budget 100 x 2 billable members.
  await expect(page.getByTestId('projected-SUPPORTING')).toContainText(
    'Projected $200.00',
  );
  // Design budget 150 x 2 billable members.
  await expect(page.getByTestId('projected-DESIGN')).toContainText(
    'Projected $300.00',
  );
  // Management budget 400 x 2 billable members.
  await expect(page.getByTestId('projected-MANAGEMENT')).toContainText(
    'Projected $800.00',
  );
  // The unbillable parent carries the sum of its subgroups: 800 + 300.
  await expect(page.getByTestId('projected-UNBILLABLE')).toContainText(
    'Projected $1,100.00',
  );
});

test('shows no projection where the spec defines no rule', async ({
  page,
  request,
}) => {
  await seedForProjections(request);
  await page.goto('/dashboard');

  // Billable and Covered are defined as having none.
  await expect(page.getByTestId('projected-BILLABLE')).toHaveCount(0);
  await expect(page.getByTestId('projected-COVERED')).toHaveCount(0);
  // Others and Bench have no rule and no setting behind them, so they show
  // nothing rather than a confident zero.
  await expect(page.getByTestId('projected-OTHERS')).toHaveCount(0);
  await expect(page.getByTestId('projected-BENCH')).toHaveCount(0);
});

test('excluding a billable member shrinks the projections', async ({
  page,
  request,
}) => {
  await seedForProjections(request);
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Ada Lovelace in calculations' })
    .uncheck();

  // One billable member left, so every projection halves.
  await expect(page.getByTestId('projected-SUPPORTING')).toContainText(
    'Projected $100.00',
  );
  await expect(page.getByTestId('projected-DESIGN')).toContainText(
    'Projected $150.00',
  );
  await expect(page.getByTestId('projected-MANAGEMENT')).toContainText(
    'Projected $400.00',
  );
});

test('projections follow the settings', async ({ page, request }) => {
  await seedForProjections(request);
  await seedSettings(request, {
    staffBudgetPerBillableMember: 250,
    designBudgetPerBillableMember: 0,
  });
  await page.goto('/dashboard');

  await expect(page.getByTestId('projected-SUPPORTING')).toContainText(
    'Projected $500.00',
  );
  // A configured zero is a real answer and still shows, unlike an absent rule.
  await expect(page.getByTestId('projected-DESIGN')).toContainText(
    'Projected $0.00',
  );
});

test('counts the office expense in the totals and in profitability', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await request.put('http://localhost:4001/api/expenses/office', {
    data: { actualCost: 800 },
  });
  await page.goto('/dashboard');

  await expect(page.getByTestId('office-total')).toContainText('$800.00');
  // 2000 monthly + 500 per member + 800 office.
  await expect(page.getByTestId('expenses-total')).toContainText('$3,300.00');
  await expect(page.getByTestId('stat-expenses')).toContainText('$3,300.00');
  await expect(page.getByTestId('stat-expenses')).toContainText('$800.00 office');

  // 25000 revenue - 15000 salaries - 3300 expenses.
  await expect(page.getByTestId('profit-value')).toContainText('$6,700.00');
});

test('office is a flat figure, unaffected by excluding members', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await request.put('http://localhost:4001/api/expenses/office', {
    data: { actualCost: 800 },
  });
  await page.goto('/dashboard');

  await page
    .getByRole('checkbox', { name: 'Include Ada Lovelace in calculations' })
    .uncheck();

  // Per-member shrinks with headcount; office does not.
  await expect(page.getByTestId('per-member-total')).toContainText('$400.00');
  await expect(page.getByTestId('office-total')).toContainText('$800.00');
  await expect(page.getByTestId('expenses-total')).toContainText('$3,200.00');
});

test('edits a salary in place and updates every total', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');
  await expect(page.getByTestId('members-total')).toContainText('$15,000.00');

  const salary = page.getByRole('button', { name: /Salary for Ada Lovelace/ });
  await salary.dblclick();

  const input = page.getByRole('spinbutton', { name: 'Salary for Ada Lovelace' });
  await expect(input).toBeFocused();
  await input.fill('6000');
  await input.press('Enter');

  // Her group, the overall total and profitability all move by the 1000.
  await expect(page.getByTestId('group-BILLABLE')).toContainText('$9,000.00');
  await expect(page.getByTestId('members-total')).toContainText('$16,000.00');
  await expect(page.getByTestId('stat-salaries')).toContainText('$16,000.00');
  await expect(page.getByTestId('profit-value')).toContainText('$6,500.00');
});

test('escape cancels an in-place salary edit', async ({ page, request }) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page.getByRole('button', { name: /Salary for Ada Lovelace/ }).dblclick();
  const input = page.getByRole('spinbutton', { name: 'Salary for Ada Lovelace' });
  await input.fill('99999');
  await input.press('Escape');

  await expect(page.getByTestId('members-total')).toContainText('$15,000.00');
  await expect(
    page.getByRole('button', { name: /Salary for Ada Lovelace/ }),
  ).toContainText('$5,000.00');
});

test('rejects an invalid salary without saving it', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page.getByRole('button', { name: /Salary for Ada Lovelace/ }).dblclick();
  const input = page.getByRole('spinbutton', { name: 'Salary for Ada Lovelace' });
  await input.fill('-100');
  await input.press('Enter');

  await expect(page.getByText('Salary cannot be negative')).toBeVisible();
  await expect(page.getByTestId('members-total')).toContainText('$15,000.00');
});

test('an in-place edit really changes the member record', async ({
  page,
  request,
}) => {
  await seedKnownData(request);
  await page.goto('/dashboard');

  await page.getByRole('button', { name: /Salary for Ada Lovelace/ }).dblclick();
  const input = page.getByRole('spinbutton', { name: 'Salary for Ada Lovelace' });
  await input.fill('7500.50');
  await input.press('Enter');
  await expect(page.getByTestId('members-total')).toContainText('$17,500.50');

  // Unlike the exclusion checkboxes, this is not dashboard-only state.
  await page.goto('/members');
  await expect(page.getByRole('row', { name: /Ada Lovelace/ })).toContainText(
    '$7,500.50',
  );
});
