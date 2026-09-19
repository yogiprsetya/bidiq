import { badRequestResponse } from '~/utils/api-response';

type ParseJsonBodyResult = { error: ReturnType<typeof badRequestResponse> } | { body: unknown };

/**
 * Reads and parses a JSON request body, mirroring `parsePaginationQuery`'s
 * error-or-value shape so route handlers can early-return on a bad payload.
 */
export const parseJsonBody = async (request: Request): Promise<ParseJsonBodyResult> => {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return { error: badRequestResponse('Invalid JSON body') };
  }

  return { body };
};
