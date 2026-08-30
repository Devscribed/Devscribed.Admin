/**
 * Member kinds as defined in specs/budgeting/01-summary.md.
 */
export enum MemberType {
  Billable = 'BILLABLE',
  /** Charged for, but only enough to cover the break-even price. */
  Covered = 'COVERED',
  Unbillable = 'UNBILLABLE',
  Supporting = 'SUPPORTING',
  Bench = 'BENCH',
}

/**
 * Employment categories, matching the three tax groups in the summary spec.
 * Stored only at this stage: no tax is calculated from it yet.
 */
export enum EmploymentType {
  UsEmployee = 'US_EMPLOYEE',
  UsContractor = 'US_CONTRACTOR',
  ForeignContractor = 'FOREIGN_CONTRACTOR',
}

/**
 * Revenue models a billable member can be charged under. Optional on a member,
 * because it is meaningless for people we never charge a client for.
 */
export enum BudgetingModel {
  OutsourceHourly = 'OUTSOURCE_HOURLY',
  OutsourceFixed = 'OUTSOURCE_FIXED',
  OutstaffHourly = 'OUTSTAFF_HOURLY',
  OutstaffFixed = 'OUTSTAFF_FIXED',
  AiHourly = 'AI_HOURLY',
  AiFixed = 'AI_FIXED',
}

/**
 * Kinds of unbillable member, from specs/budgeting/02-members-and-projects.md
 * section 1.6. Only meaningful for a member whose type is Unbillable.
 */
export enum UnbillableType {
  Management = 'MANAGEMENT',
  Design = 'DESIGN',
  Others = 'OTHERS',
}

export const DEFAULT_UNBILLABLE_TYPE = UnbillableType.Others;

export const UNBILLABLE_TYPE_LABELS: Record<UnbillableType, string> = {
  [UnbillableType.Management]: 'Management',
  [UnbillableType.Design]: 'UI/UX Design',
  [UnbillableType.Others]: 'Others',
};

export const UNBILLABLE_TYPES = Object.values(UnbillableType);

export const MEMBER_TYPE_LABELS: Record<MemberType, string> = {
  [MemberType.Billable]: 'Billable',
  [MemberType.Covered]: 'Covered',
  [MemberType.Unbillable]: 'Unbillable',
  [MemberType.Supporting]: 'Supporting',
  [MemberType.Bench]: 'Bench',
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  [EmploymentType.UsEmployee]: 'US Employee',
  [EmploymentType.UsContractor]: 'US Contractor',
  [EmploymentType.ForeignContractor]: 'Foreign Contractor',
};

export const BUDGETING_MODEL_LABELS: Record<BudgetingModel, string> = {
  [BudgetingModel.OutsourceHourly]: 'Outsource Hourly Rate',
  [BudgetingModel.OutsourceFixed]: 'Outsource Fixed Price',
  [BudgetingModel.OutstaffHourly]: 'Outstaff Hourly Rate',
  [BudgetingModel.OutstaffFixed]: 'Outstaff Fixed Price',
  [BudgetingModel.AiHourly]: 'AI Hourly Rate',
  [BudgetingModel.AiFixed]: 'AI Fixed Price',
};

export const MEMBER_TYPES = Object.values(MemberType);
export const EMPLOYMENT_TYPES = Object.values(EmploymentType);
export const BUDGETING_MODELS = Object.values(BudgetingModel);

/**
 * Expense groups from specs/budgeting/03-miscellaneous-expenses.md.
 *
 * Monthly expenses do not move when headcount does. Per-member expenses are
 * spent for each person, so they scale with the team.
 */
export enum ExpenseKind {
  Monthly = 'MONTHLY',
  PerMember = 'PER_MEMBER',
}

/**
 * Which budgeting models a per-member expense has to be covered under. Some are
 * not covered on outstaff work, only on outsource.
 */
export enum ExpenseCoverage {
  AllModels = 'ALL_MODELS',
  OnlyOutsource = 'ONLY_OUTSOURCE',
}

export const EXPENSE_KIND_LABELS: Record<ExpenseKind, string> = {
  [ExpenseKind.Monthly]: 'Monthly',
  [ExpenseKind.PerMember]: 'Per member',
};

export const EXPENSE_COVERAGE_LABELS: Record<ExpenseCoverage, string> = {
  [ExpenseCoverage.AllModels]: 'All models',
  [ExpenseCoverage.OnlyOutsource]: 'Only outsource',
};

export const EXPENSE_KINDS = Object.values(ExpenseKind);
export const EXPENSE_COVERAGES = Object.values(ExpenseCoverage);

/**
 * Average working hours in a month, from specs/budgeting/05-settings.md.
 * A fixed choice rather than a free number: these are the only three values
 * the business plans against.
 */
export const WORKING_HOURS_OPTIONS = [160, 168, 176];

export const DEFAULT_WORKING_HOURS = 168;
