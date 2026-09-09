import { ClientAreaLayout } from '~/components/layout/client-area';
import { requireSession } from '~/utils/server-auth';

const DashboardLayout = async ({ children }: LayoutProps<'/dashboard'>) => {
  await requireSession();

  return (
    <ClientAreaLayout>
      <main className="mx-auto max-w-5xl p-4 md:p-6">{children}</main>
    </ClientAreaLayout>
  );
};

export default DashboardLayout;
