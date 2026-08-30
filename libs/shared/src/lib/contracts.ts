import type {
  BudgetingModel,
  EmploymentType,
  ExpenseCoverage,
  ExpenseKind,
  MemberType,
  UnbillableType,
} from './enums';

export interface ProjectDto {
  id: string;
  name: string;
  /** Monthly revenue in USD. Null when it has not been set. */
  revenue: number | null;
  /** Number of members currently assigned to this project. */
  memberCount: number;
}

export interface ProjectInput {
  name: string;
  revenue: number | null;
  /**
   * The members that should be on this project after saving. A member belongs
   * to at most one project, so listing them here removes them from whichever
   * project they were on before.
   */
  memberIds: string[];
}

/** The project as embedded in a member record. */
export interface MemberProjectDto {
  id: string;
  name: string;
}

export interface MemberDto {
  id: string;
  firstName: string;
  lastName: string;
  memberType: MemberType;
  employmentType: EmploymentType;
  /** Only set for a Billable member; null for every other type. */
  budgetingModel: BudgetingModel | null;
  /** Only set for an Unbillable member; null for every other type. */
  unbillableType: UnbillableType | null;
  /** Gross monthly salary in USD. */
  monthlySalary: number;
  project: MemberProjectDto | null;
}

export interface MemberInput {
  firstName: string;
  lastName: string;
  memberType: MemberType;
  employmentType: EmploymentType;
  budgetingModel: BudgetingModel | null;
  unbillableType: UnbillableType | null;
  monthlySalary: number;
  projectId: string | null;
}

export interface ExpenseDto {
  id: string;
  name: string;
  /** Cost in USD: per month for a monthly expense, per member otherwise. */
  cost: number;
  kind: ExpenseKind;
  /** Only meaningful for a per-member expense; null for a monthly one. */
  coverage: ExpenseCoverage | null;
}

export interface ExpenseInput {
  name: string;
  cost: number;
  kind: ExpenseKind;
  coverage: ExpenseCoverage | null;
}

/**
 * Predefined values budget calculations are based on. A single record for the
 * whole system, not a per-user preference.
 */
export interface SettingsDto {
  /** One of WORKING_HOURS_OPTIONS. */
  workingHoursPerMonth: number;
  /** USD per member. Independent of the per-member expenses actually recorded. */
  averagePerMemberExpense: number;
  /** Percent of salary put aside each month to cover unbillable vacation time. */
  vacationSavingsPercent: number;
  /** USD per billable member, budgeted for hiring supporting members. */
  staffBudgetPerBillableMember: number;
  /** USD per billable member, budgeted for office space. */
  officeBudgetPerBillableMember: number;
  /** USD per billable member, budgeted for designers. */
  designBudgetPerBillableMember: number;
  /** USD per billable member, budgeted for management. */
  managementBudgetPerBillableMember: number;
}

export type SettingsInput = SettingsDto;

/**
 * Office is tracked on its own rather than as a row in the per-member table
 * (specs/budgeting/03-miscellaneous-expenses.md section 3): it is one figure,
 * entered by hand, compared against a budget derived from settings.
 */
export interface OfficeExpenseDto {
  /** What is actually being spent on office space per month, in USD. */
  actualCost: number;
}

export type OfficeExpenseInput = OfficeExpenseDto;
