import { ClientAreaLayout } from '~/components/layout/client-area';
import { Navbar } from '~/components/layout/navbar';
import { requireSession } from '~/utils/server-auth';

const DashboardLayout = async ({ children }: LayoutProps<'/dashboard'>) => {
  await requireSession();

  return (
    <ClientAreaLayout>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-9 md:py-14">{children}</main>
    </ClientAreaLayout>
  );
};

export default DashboardLayout;
