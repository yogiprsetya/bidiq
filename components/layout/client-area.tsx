import { ThemeProvider } from 'next-themes';
import { TooltipProvider } from '~/components/ui/tooltip';
import { Toaster } from '~/components/ui/sonner';
import { type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

export const ClientAreaLayout = ({ children }: Props) => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <TooltipProvider>{children}</TooltipProvider>
    <Toaster />
  </ThemeProvider>
);
