export interface ApiError {
  code: string;
  message: string;
  requestId?: string;
  details?: Array<{ field?: string; message: string }> | Record<string, unknown>;
}

export interface ApiResponse<T = unknown> {
  status: string;
  message?: string;
  data?: T;
  error?: ApiError;
}

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: Array<{ field?: string; message: string }> | Record<string, unknown>;
  public readonly statusCode: number;

  constructor(
    message: string,
    code: string = 'UNKNOWN_ERROR',
    statusCode: number = 500,
    requestId?: string,
    details?: Array<{ field?: string; message: string }> | Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.statusCode = statusCode;
    this.requestId = requestId;
    this.details = details;
  }
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const urc = crypto.randomUUID();
  const clientTimestamp = Date.now().toString();

  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  headers.set('urc', urc);
  headers.set('unique-reference-code', urc);
  headers.set('clientTimestamp', clientTimestamp);

  const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorPayload = data?.error;
    throw new ApiClientError(
      errorPayload?.message || 'An unexpected error occurred',
      errorPayload?.code || 'REQUEST_FAILED',
      response.status,
      errorPayload?.requestId || urc,
      errorPayload?.details,
    );
  }

  return data as T;
}
