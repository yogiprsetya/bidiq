'use client';

import { SessionProvider } from 'next-auth/react';
import { TooltipProvider } from '~/components/ui/tooltip';
import { Toaster } from '~/components/ui/toast';
import { type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

export const ClientAreaLayout = ({ children }: Props) => (
  <SessionProvider>
    <TooltipProvider>{children}</TooltipProvider>
    <Toaster timeout={4000} />
  </SessionProvider>
);
