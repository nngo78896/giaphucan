/**
 * @file frontend/admin_page/services/apiClient.ts
 * @description Client giao tiếp REST API `/api/admin/*` bằng Bearer token lưu trong bộ nhớ JS/React.
 */

let inMemoryAuthToken: string | null = null;

export function setAdminAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAdminAuthToken(): string | null {
  return inMemoryAuthToken;
}

export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function adminFetch<T>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }

  const response = await fetch(`/api/admin${endpoint}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (!response.ok) {
    const msg =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Lỗi máy chủ (${response.status})`;
    throw new ApiRequestError(msg, response.status);
  }

  return data as T;
}
