import type { APIRequestContext } from '@playwright/test';

export const API_URL = 'http://localhost:4001/api';

interface Identified {
  id: string;
}

/**
 * Empties the test database through the public API, so every spec starts from a
 * known state without reaching around the application.
 */
export async function resetDatabase(request: APIRequestContext): Promise<void> {
  const members: Identified[] = await (await request.get(`${API_URL}/members`)).json();
  for (const member of members) {
    await request.delete(`${API_URL}/members/${member.id}`);
  }

  const projects: Identified[] = await (
    await request.get(`${API_URL}/projects`)
  ).json();
  for (const project of projects) {
    await request.delete(`${API_URL}/projects/${project.id}`);
  }

  const expenses: Identified[] = await (
    await request.get(`${API_URL}/expenses`)
  ).json();
  for (const expense of expenses) {
    await request.delete(`${API_URL}/expenses/${expense.id}`);
  }

  // Settings and the office expense are single rows rather than collections,
  // so reset rather than delete: every spec starts from the documented state.
  await request.put(`${API_URL}/settings`, { data: DEFAULT_SETTINGS });
  await request.put(`${API_URL}/expenses/office`, { data: { actualCost: 0 } });
}

export const DEFAULT_SETTINGS = {
  workingHoursPerMonth: 168,
  averagePerMemberExpense: 0,
  vacationSavingsPercent: 0,
  staffBudgetPerBillableMember: 0,
  officeBudgetPerBillableMember: 0,
  designBudgetPerBillableMember: 0,
  managementBudgetPerBillableMember: 0,
};

interface SeedMember {
  firstName: string;
  lastName: string;
  memberType?: string;
  unbillableType?: string | null;
  monthlySalary?: number;
  projectId?: string | null;
}

/** Creates a member with control over type and salary, for dashboard maths. */
export async function seedMember(
  request: APIRequestContext,
  member: SeedMember,
): Promise<Identified> {
  const response = await request.post(`${API_URL}/members`, {
    data: {
      firstName: member.firstName,
      lastName: member.lastName,
      memberType: member.memberType ?? 'BILLABLE',
      employmentType: 'US_EMPLOYEE',
      budgetingModel: null,
      unbillableType: member.unbillableType ?? null,
      monthlySalary: member.monthlySalary ?? 1000,
      projectId: member.projectId ?? null,
    },
  });
  return response.json();
}

export async function seedProject(
  request: APIRequestContext,
  name: string,
  revenue: number | null,
): Promise<Identified> {
  const response = await request.post(`${API_URL}/projects`, {
    data: { name, revenue, memberIds: [] },
  });
  return response.json();
}

export async function seedExpense(
  request: APIRequestContext,
  name: string,
  cost: number,
  kind: 'MONTHLY' | 'PER_MEMBER',
  coverage: string | null = null,
): Promise<Identified> {
  const response = await request.post(`${API_URL}/expenses`, {
    data: { name, cost, kind, coverage },
  });
  return response.json();
}

export async function createProject(
  request: APIRequestContext,
  name: string,
): Promise<Identified> {
  const response = await request.post(`${API_URL}/projects`, {
    data: { name, revenue: null, memberIds: [] },
  });
  return response.json();
}

export async function createMember(
  request: APIRequestContext,
  firstName: string,
  lastName: string,
  projectId: string | null = null,
): Promise<Identified> {
  const response = await request.post(`${API_URL}/members`, {
    data: {
      firstName,
      lastName,
      memberType: 'BILLABLE',
      employmentType: 'US_EMPLOYEE',
      budgetingModel: null,
      unbillableType: null,
      monthlySalary: 1000,
      projectId,
    },
  });
  return response.json();
}

export async function seedSettings(
  request: APIRequestContext,
  values: Partial<typeof DEFAULT_SETTINGS>,
): Promise<void> {
  await request.put(`${API_URL}/settings`, {
    data: { ...DEFAULT_SETTINGS, ...values },
  });
}
