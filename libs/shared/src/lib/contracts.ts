import type {
  BudgetingModel,
  EmploymentType,
  ExpenseCoverage,
  ExpenseKind,
  MemberType,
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
  budgetingModel: BudgetingModel | null;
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
