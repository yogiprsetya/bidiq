import { ClientAreaLayout } from '~/components/layout/client-area';
import { requireSession } from '~/utils/server-auth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireSession();

  return (
    <ClientAreaLayout>
      <div className="bg-background flex min-h-screen flex-col">
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </ClientAreaLayout>
  );
}
