import { ClientAreaLayout } from '~/components/layout/client-area';
import { Navbar } from '~/components/layout/navbar';
import { requireSession } from '~/utils/server-auth';

const DashboardLayout = async ({ children }: LayoutProps<'/dashboard'>) => {
  await requireSession();

  return (
    <ClientAreaLayout>
      <Navbar />
      <main className="mx-auto max-w-6xl p-4 md:p-6">{children}</main>
    </ClientAreaLayout>
  );
};

export default DashboardLayout;
