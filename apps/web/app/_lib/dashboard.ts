import {
  ExpenseKind,
  MEMBER_TYPE_LABELS,
  MemberType,
  type ExpenseDto,
  type MemberDto,
  type ProjectDto,
} from 'shared';

/**
 * Read-only aggregation for the dashboard (specs/budgeting/04-dashboard.md).
 *
 * Kept as plain functions over the lists the API already returns: at this scale
 * there is nothing to gain from a dedicated endpoint, and the arithmetic stays
 * easy to move server-side once budgeting models arrive.
 */

/** The order the dashboard lists member groups in. */
export const MEMBER_GROUP_ORDER: MemberType[] = [
  MemberType.Billable,
  MemberType.Covered,
  MemberType.Unbillable,
  MemberType.Supporting,
  MemberType.Bench,
];

export interface MemberGroup {
  type: MemberType;
  label: string;
  /** Everyone in the group, excluded members included, so they stay listed. */
  members: MemberDto[];
  /** Counts and totals cover included members only. */
  count: number;
  totalSalary: number;
  excludedCount: number;
}

export function groupMembers(
  members: MemberDto[],
  excluded: ReadonlySet<string> = new Set(),
): MemberGroup[] {
  return MEMBER_GROUP_ORDER.map((type) => {
    const inGroup = members.filter((member) => member.memberType === type);
    const included = inGroup.filter((member) => !excluded.has(member.id));
    return {
      type,
      label: MEMBER_TYPE_LABELS[type],
      members: inGroup,
      count: included.length,
      totalSalary: included.reduce((sum, m) => sum + m.monthlySalary, 0),
      excludedCount: inGroup.length - included.length,
    };
  });
}

export interface DashboardTotals {
  memberCount: number;
  totalSalaries: number;

  monthlyExpenses: ExpenseDto[];
  monthlyExpenseTotal: number;
  /** Cost of the per-member expenses for one member. */
  perMemberExpenseTotal: number;
  /** perMemberExpenseTotal multiplied by the number of members. */
  perMemberExpenseForAll: number;
  totalExpenses: number;

  totalRevenue: number;
  profitability: number;
}

/**
 * `members` must already have any dashboard-excluded people filtered out. Every
 * figure here follows from that list, headcount included, so unchecking someone
 * also shrinks what the per-member expenses multiply by.
 */
export function computeTotals(
  members: MemberDto[],
  projects: ProjectDto[],
  expenses: ExpenseDto[],
): DashboardTotals {
  const memberCount = members.length;
  const totalSalaries = members.reduce((sum, m) => sum + m.monthlySalary, 0);

  const monthlyExpenses = expenses.filter(
    (expense) => expense.kind === ExpenseKind.Monthly,
  );
  const monthlyExpenseTotal = monthlyExpenses.reduce(
    (sum, e) => sum + e.cost,
    0,
  );

  // Every per-member expense counts here regardless of its coverage. Coverage
  // only bites once budgeting models decide who carries which cost, which is
  // specs 05 and 06; the dashboard spec asks for the plain headcount formula.
  const perMemberExpenseTotal = expenses
    .filter((expense) => expense.kind === ExpenseKind.PerMember)
    .reduce((sum, e) => sum + e.cost, 0);
  const perMemberExpenseForAll = perMemberExpenseTotal * memberCount;

  const totalExpenses = monthlyExpenseTotal + perMemberExpenseForAll;
  const totalRevenue = projects.reduce(
    (sum, project) => sum + (project.revenue ?? 0),
    0,
  );

  return {
    memberCount,
    totalSalaries,
    monthlyExpenses,
    monthlyExpenseTotal,
    perMemberExpenseTotal,
    perMemberExpenseForAll,
    totalExpenses,
    totalRevenue,
    profitability: totalRevenue - totalSalaries - totalExpenses,
  };
}
