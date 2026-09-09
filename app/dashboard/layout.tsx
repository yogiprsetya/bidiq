import { ClientAreaLayout } from '~/components/layout/client-area';
import { requireSession } from '~/utils/server-auth';

const DashboardLayout = async ({ children }: LayoutProps<'/dashboard'>) => {
  await requireSession();

  return (
    <ClientAreaLayout>
      <div className="bg-background flex min-h-screen flex-col">
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </ClientAreaLayout>
  );
};

export default DashboardLayout;
