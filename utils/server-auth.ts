import { getServerSession } from 'next-auth';
import { redirect as nextRedirect } from 'next/navigation';
import { authOptions } from '~/config/auth';

type RedirectFn = (url: string) => never;

const redirectToSignIn = (redirectFn?: RedirectFn) => {
  const fn = redirectFn ?? nextRedirect;

  return fn('/signin');
};

export const requireSession = async (options?: { redirect?: RedirectFn }) => {
  const session = await getServerSession(authOptions);

  if (!session?.user) return redirectToSignIn(options?.redirect) as never;

  return session;
};

export const requireUserId = async (options?: { redirect?: RedirectFn }): Promise<number> => {
  const session = await requireSession(options);
  const userId = (session.user as { id?: number }).id;

  if (!userId) return redirectToSignIn(options?.redirect) as never;

  return userId;
};

export const getSessionUserId = async (): Promise<number | null> => {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;

  return typeof userId === 'number' ? userId : null;
};
