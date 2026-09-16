import type { PaginationMeta } from './pagination';

/**
 * `meta` block carried by every API response envelope. Only `pagination`
 * varies per endpoint, so it stays optional; the rest is constant.
 */
export interface EnvelopeMeta {
  timestamp: string;
  requestId?: string;
  path?: string;
  pagination?: PaginationMeta;
}

/**
 * API response envelope after the client strips the `success` flag. Shared by
 * `utils/api-response.ts` (writer) and `config/http-client.ts` (reader) so the
 * contract is declared once.
 */
export interface ApiEnvelope<T> {
  data: T;
  meta?: EnvelopeMeta;
}
