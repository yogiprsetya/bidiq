const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export type FieldErrors = Record<string, string>;

export type HttpError = Error & {
  code: string;
  status: number;
  details?: unknown;
  fieldErrors?: FieldErrors;
};

export const createHttpError = (
  message: string,
  status: number,
  code = 'UNKNOWN_ERROR',
  details?: unknown
): HttpError => {
  const error = new Error(message) as HttpError;

  error.code = code;
  error.status = status;

  if (details !== undefined) error.details = details;

  const fieldErrors = (details as { fieldErrors?: FieldErrors } | null)?.fieldErrors;

  if (fieldErrors && typeof fieldErrors === 'object') error.fieldErrors = fieldErrors;

  return error;
};

export const isHttpError = (error: unknown): error is HttpError =>
  error instanceof Error && typeof (error as HttpError).code === 'string';

export const getErrorMessage = (error: unknown, fallback = 'Request failed'): string => {
  if (error instanceof Error && error.message) return error.message;

  if (typeof error === 'object' && error !== null) {
    const message = (error as { error?: { message?: unknown } }).error?.message;

    if (typeof message === 'string' && message) return message;
  }

  return fallback;
};

export const getFieldErrors = (error: unknown): FieldErrors | undefined => {
  if (isHttpError(error)) return error.fieldErrors;

  if (typeof error === 'object' && error !== null) {
    const fieldErrors = (error as { error?: { details?: { fieldErrors?: unknown } } }).error?.details?.fieldErrors;

    if (fieldErrors && typeof fieldErrors === 'object') return fieldErrors as FieldErrors;
  }

  return undefined;
};

export type ActionFailure = {
  success: false;
  error: string;
  fieldErrors?: FieldErrors;
};

export const toActionFailure = (error: unknown, fallback = 'Request failed'): ActionFailure => {
  const fieldErrors = getFieldErrors(error);

  if (fieldErrors) return { success: false, error: getErrorMessage(error, fallback), fieldErrors };

  return { success: false, error: getErrorMessage(error, fallback) };
};

const parseResponse = async <T>(response: Response): Promise<T> => {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw createHttpError(
      data.error?.message || 'Request failed',
      response.status,
      data.error?.code || 'UNKNOWN_ERROR',
      data.error?.details
    );
  }

  return (data.data ?? data) as T;
};

const withBaseUrl = (path: string): string => {
  if (/^https?:\/\//i.test(path)) return path;

  return `${BASE_URL}${path}`;
};

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const url = withBaseUrl(path);

  if (!init) {
    const response = await fetch(url);

    return parseResponse<T>(response);
  }

  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  return parseResponse<T>(response);
};

const requestForm = async <T>(path: string, formData: FormData, init?: RequestInit): Promise<T> => {
  const { headers, ...rest } = init || {};
  const response = await fetch(withBaseUrl(path), {
    ...rest,
    method: 'POST',
    headers: {
      ...(headers || {}),
    },
    body: formData,
  });

  return parseResponse<T>(response);
};

export const httpClient = {
  get: <T>(path: string, init?: RequestInit): Promise<T> =>
    init ? requestJson<T>(path, { ...init, method: 'GET' }) : requestJson<T>(path),

  post: <T>(path: string, body?: unknown, init?: RequestInit): Promise<T> =>
    requestJson<T>(path, { ...init, method: 'POST', body: body ? JSON.stringify(body) : undefined }),

  put: <T>(path: string, body?: unknown, init?: RequestInit): Promise<T> =>
    requestJson<T>(path, { ...init, method: 'PUT', body: body ? JSON.stringify(body) : undefined }),

  patch: <T>(path: string, body?: unknown, init?: RequestInit): Promise<T> =>
    requestJson<T>(path, { ...init, method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),

  delete: <T>(path: string, init?: RequestInit): Promise<T> => requestJson<T>(path, { ...init, method: 'DELETE' }),

  upload: <T>(path: string, formData: FormData, init?: RequestInit): Promise<T> =>
    requestForm<T>(path, formData, init),
};

// SWR fetcher compatible with the API response format
export const swrFetcher = <T>(url: string): Promise<T> => httpClient.get<T>(url);
