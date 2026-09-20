import type { ApiEnvelope, EnvelopeMeta } from '~/schema/envelope';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export type FieldErrors = Record<string, string>;

export type { ApiEnvelope, EnvelopeMeta };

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

/** Discriminated result of a caller-driven action: either the payload or an `ActionFailure`. */
export type ActionResult<T> = ({ success: true } & T) | ActionFailure;

export const toActionFailure = (error: unknown, fallback = 'Request failed'): ActionFailure => {
  const fieldErrors = getFieldErrors(error);

  if (fieldErrors) return { success: false, error: getErrorMessage(error, fallback), fieldErrors };

  return { success: false, error: getErrorMessage(error, fallback) };
};

/** Parses the body and throws a normalized `HttpError` for non-2xx responses. */
const readBody = async (response: Response): Promise<Record<string, unknown>> => {
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw createHttpError(
      body.error?.message || 'Request failed',
      response.status,
      body.error?.code || 'UNKNOWN_ERROR',
      body.error?.details
    );
  }

  return body;
};

const parseResponse = async <T>(response: Response): Promise<T> => {
  const body = await readBody(response);

  return (body.data ?? body) as T;
};

/** Same error handling as `parseResponse`, but keeps `meta` (e.g. pagination). */
const parseEnvelope = async <T>(response: Response): Promise<ApiEnvelope<T>> => {
  const body = await readBody(response);

  return {
    data: (body.data ?? body) as T,
    ...(body.meta ? { meta: body.meta as EnvelopeMeta } : {}),
  };
};

const withBaseUrl = (path: string): string => {
  if (/^https?:\/\//i.test(path)) return path;

  return `${BASE_URL}${path}`;
};

const requestJsonWith = async <T>(
  path: string,
  parse: (response: Response) => Promise<T>,
  init?: RequestInit
): Promise<T> => {
  const url = withBaseUrl(path);

  if (!init) return parse(await fetch(url));

  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  return parse(response);
};

const requestJson = <T>(path: string, init?: RequestInit): Promise<T> =>
  requestJsonWith<T>(path, parseResponse<T>, init);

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

/**
 * SWR fetcher that preserves `meta` alongside `data`.
 *
 * `swrFetcher` flattens the envelope to `data`, which throws away
 * `meta.pagination`. Paginated hooks need both, so they use this instead.
 */
export const swrEnvelopeFetcher = <T>(url: string): Promise<ApiEnvelope<T>> =>
  requestJsonWith<ApiEnvelope<T>>(url, parseEnvelope<T>);
