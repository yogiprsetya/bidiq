import { ClientAreaLayout } from '~/components/layout/client-area';
import { Navbar } from '~/components/layout/navbar';
import { ProfileGuard } from '~/components/guard/profile-guard';
import { requireSession } from '~/utils/server-auth';

const DashboardLayout = async ({ children }: LayoutProps<'/dashboard'>) => {
  await requireSession();

  return (
    <ClientAreaLayout>
      <ProfileGuard>
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-9 md:py-14">{children}</main>
      </ProfileGuard>
    </ClientAreaLayout>
  );
};

export default DashboardLayout;
