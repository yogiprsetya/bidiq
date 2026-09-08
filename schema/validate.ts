import type { ZodError } from 'zod';

export const zodFieldErrors = (error: ZodError | { issues: { path: PropertyKey[]; message: string }[] }) => {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path.join('.');

    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }

  return fieldErrors;
};

export const zodDetails = (error: ZodError | { issues: { path: PropertyKey[]; message: string }[] }) => ({
  fieldErrors: zodFieldErrors(error),
});
