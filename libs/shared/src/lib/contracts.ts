import type { BudgetingModel, EmploymentType, MemberType } from './enums';

export interface ProjectDto {
  id: string;
  name: string;
  /** Number of members currently assigned to this project. */
  memberCount: number;
}

export interface ProjectInput {
  name: string;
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
