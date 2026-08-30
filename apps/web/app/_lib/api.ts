import type {
  ExpenseDto,
  ExpenseInput,
  OfficeExpenseDto,
  OfficeExpenseInput,
  SettingsDto,
  SettingsInput,
  MemberDto,
  MemberInput,
  ProjectDto,
  ProjectInput,
} from 'shared';

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Nest returns { message: string | string[] } for validation failures. */
function readErrorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as { message: unknown };
    if (Array.isArray(message)) {
      return message.join('. ');
    }
    if (typeof message === 'string') {
      return message;
    }
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError(
      'Could not reach the API. Is it running on port 4000?',
      0,
    );
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      readErrorMessage(body, `Request failed with status ${response.status}`),
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  listMembers: () => request<MemberDto[]>('/members'),
  createMember: (input: MemberInput) =>
    request<MemberDto>('/members', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateMember: (id: string, input: MemberInput) =>
    request<MemberDto>(`/members/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  deleteMember: (id: string) =>
    request<void>(`/members/${id}`, { method: 'DELETE' }),

  listProjects: () => request<ProjectDto[]>('/projects'),
  createProject: (input: ProjectInput) =>
    request<ProjectDto>('/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateProject: (id: string, input: ProjectInput) =>
    request<ProjectDto>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  deleteProject: (id: string) =>
    request<void>(`/projects/${id}`, { method: 'DELETE' }),

  listExpenses: () => request<ExpenseDto[]>('/expenses'),
  createExpense: (input: ExpenseInput) =>
    request<ExpenseDto>('/expenses', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateExpense: (id: string, input: ExpenseInput) =>
    request<ExpenseDto>(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  deleteExpense: (id: string) =>
    request<void>(`/expenses/${id}`, { method: 'DELETE' }),

  getOfficeExpense: () => request<OfficeExpenseDto>('/expenses/office'),
  updateOfficeExpense: (input: OfficeExpenseInput) =>
    request<OfficeExpenseDto>('/expenses/office', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  getSettings: () => request<SettingsDto>('/settings'),
  updateSettings: (input: SettingsInput) =>
    request<SettingsDto>('/settings', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
};

export const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
