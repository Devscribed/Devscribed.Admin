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
      monthlySalary: 1000,
      projectId,
    },
  });
  return response.json();
}
