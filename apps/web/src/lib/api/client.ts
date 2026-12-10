import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse } from '@/types/api';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];
  public readonly requestId?: string;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[],
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }

  get isNotImplemented(): boolean {
    return this.statusCode === 501 || this.code.endsWith('_NOT_IMPLEMENTED');
  }
}

function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
}

async function getAccessToken(): Promise<string | null> {
  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  requiresAuth?: boolean;
  signal?: AbortSignal;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, requiresAuth = true, signal } = options;
  const headers = new Headers();

  if (requiresAuth) {
    const token = await getAccessToken();
    if (!token) {
      throw new ApiClientError(401, 'SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
    }
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
      signal,
    });
  } catch {
    throw new ApiClientError(
      503,
      'NETWORK_ERROR',
      'Unable to reach the Readora API server. Ensure the backend is running.',
    );
  }

  let parsed: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  try {
    parsed = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }

    if (parsed && !parsed.success) {
      throw new ApiClientError(
        response.status,
        parsed.error?.code || 'API_ERROR',
        parsed.message || 'Request failed',
        parsed.error?.details,
        parsed.requestId,
      );
    }

    throw new ApiClientError(
      response.status,
      'API_ERROR',
      `Request failed with status ${response.status}`,
    );
  }

  if (!parsed || !parsed.success) {
    throw new ApiClientError(500, 'INVALID_RESPONSE', 'Unexpected response format from server');
  }

  return parsed.data;
}
