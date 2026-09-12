'use client';

import { CREDIT_PACKAGES, useCredit, useCreditHistory } from '~/hooks/use-credit';
import { TopupCard } from '~/components/common/topup-card';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';

const BillingPage = () => {
  const { balance, isLoading, mutate } = useCredit();
  const { history, isLoading: historyLoading, mutate: mutateHistory } = useCreditHistory();

  if (isLoading || historyLoading) {
    return (
      <>
        <div data-testid="billing-loading" className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Pilih paket untuk menambah credit dan lihat histori penggunaan.
        </p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            Sisa credit
            <Badge variant="secondary" data-testid="credit-balance">
              {balance} credit
            </Badge>
          </CardTitle>

          <CardDescription>Credit digunakan untuk generate CV. 1 generate = 1 credit.</CardDescription>
        </CardHeader>
      </Card>

      <div className="mb-8">
        <h2 className="font-heading mb-4 text-[25.27px] leading-[33.68px] font-bold">Pilih paket</h2>

        <div className="grid gap-6 pt-3 md:grid-cols-3">
          {CREDIT_PACKAGES.map((pkg) => (
            <TopupCard
              key={pkg.id}
              pkg={pkg}
              featured={pkg.id === 'senior'}
              onSuccess={() => (mutate(), mutateHistory())}
            />
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Histori</CardTitle>
          <CardDescription>Riwayat topup dan pemakaian credit.</CardDescription>
        </CardHeader>

        <CardContent>
          <div data-testid="credit-history" className="space-y-3">
            {history.length === 0 ? (
              <p className="text-muted-foreground text-sm">Belum ada histori.</p>
            ) : (
              history.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between rounded-lg border px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Badge variant={entry.delta > 0 ? 'success' : 'destructive'}>
                      {entry.delta > 0 ? '+' : ''}
                      {entry.delta}
                    </Badge>

                    <span className="text-sm font-medium capitalize">{entry.reason}</span>
                  </div>

                  <span className="text-muted-foreground text-xs">
                    {new Date(entry.createdAt).toLocaleDateString('id-ID')}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
};

export default BillingPage;
