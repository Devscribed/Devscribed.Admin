import {
  ExpenseKind,
  MEMBER_TYPE_LABELS,
  MemberType,
  UNBILLABLE_TYPES,
  UNBILLABLE_TYPE_LABELS,
  UnbillableType,
  type ExpenseDto,
  type MemberDto,
  type ProjectDto,
  type SettingsDto,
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

export interface MemberSubgroup {
  type: UnbillableType;
  label: string;
  members: MemberDto[];
  count: number;
  totalSalary: number;
  /** Null where spec 04 section 1.1 defines no rule for this category. */
  projectedBudget: number | null;
}

export interface MemberGroup {
  type: MemberType;
  label: string;
  /** Everyone in the group, excluded members included, so they stay listed. */
  members: MemberDto[];
  /** Counts and totals cover included members only. */
  count: number;
  totalSalary: number;
  excludedCount: number;
  /** Null where spec 04 section 1.1 defines no rule for this category. */
  projectedBudget: number | null;
  /** Only Unbillable is broken down further, per spec 04 section 1. */
  subgroups?: MemberSubgroup[];
}

/**
 * Projected budget, per spec 04 section 1.1: what the billable members are
 * expected to generate for each other category.
 *
 * Only the categories the specs actually define a rule for get a number.
 * Billable and Covered are explicitly "no projected budget". Management,
 * Design and Supporting each follow a per-billable-member budget in spec 05,
 * whose wording names exactly these groups. Others and Bench have no rule and
 * no setting behind them, so they stay null and render as nothing rather than
 * as a confident zero.
 */
function projectedFor(
  budgetPerBillableMember: number | undefined,
  billableCount: number,
): number | null {
  return budgetPerBillableMember === undefined
    ? null
    : budgetPerBillableMember * billableCount;
}

export function groupMembers(
  members: MemberDto[],
  excluded: ReadonlySet<string> = new Set(),
  settings: SettingsDto | null = null,
): MemberGroup[] {
  const billableCount = members.filter(
    (member) =>
      member.memberType === MemberType.Billable && !excluded.has(member.id),
  ).length;

  return MEMBER_GROUP_ORDER.map((type) => {
    const inGroup = members.filter((member) => member.memberType === type);
    const included = inGroup.filter((member) => !excluded.has(member.id));
    const subgroups =
      type === MemberType.Unbillable
        ? unbillableSubgroups(inGroup, excluded, settings, billableCount)
        : undefined;
    return {
      type,
      label: MEMBER_TYPE_LABELS[type],
      members: inGroup,
      count: included.length,
      totalSalary: included.reduce((sum, m) => sum + m.monthlySalary, 0),
      excludedCount: inGroup.length - included.length,
      projectedBudget:
        type === MemberType.Supporting
          ? projectedFor(settings?.staffBudgetPerBillableMember, billableCount)
          : type === MemberType.Unbillable
            ? sumProjected(subgroups)
            : null,
      subgroups,
    };
  });
}

function unbillableSubgroups(
  unbillable: MemberDto[],
  excluded: ReadonlySet<string>,
  settings: SettingsDto | null,
  billableCount: number,
): MemberSubgroup[] {
  return UNBILLABLE_TYPES.map((type) => {
    const inSubgroup = unbillable.filter(
      (member) => member.unbillableType === type,
    );
    const included = inSubgroup.filter((member) => !excluded.has(member.id));
    return {
      type,
      label: UNBILLABLE_TYPE_LABELS[type],
      members: inSubgroup,
      count: included.length,
      totalSalary: included.reduce((sum, m) => sum + m.monthlySalary, 0),
      projectedBudget:
        type === UnbillableType.Design
          ? projectedFor(settings?.designBudgetPerBillableMember, billableCount)
          : type === UnbillableType.Management
            ? projectedFor(
                settings?.managementBudgetPerBillableMember,
                billableCount,
              )
            : null,
    };
  });
}

/** Null when no subgroup has a rule, so the parent does not claim a total. */
function sumProjected(subgroups: MemberSubgroup[] | undefined): number | null {
  const known = (subgroups ?? []).filter(
    (subgroup) => subgroup.projectedBudget !== null,
  );
  return known.length === 0
    ? null
    : known.reduce((sum, subgroup) => sum + (subgroup.projectedBudget ?? 0), 0);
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
  /** Actual office spend, tracked on its own (spec 03 section 3). */
  officeExpense: number;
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
  officeExpense = 0,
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

  // All three kinds, per spec 04 section 2.
  const totalExpenses =
    monthlyExpenseTotal + perMemberExpenseForAll + officeExpense;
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
    officeExpense,
    totalExpenses,
    totalRevenue,
    profitability: totalRevenue - totalSalaries - totalExpenses,
  };
}
