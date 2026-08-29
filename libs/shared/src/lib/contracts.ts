import type { BudgetingModel, EmploymentType, MemberType } from './enums';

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
