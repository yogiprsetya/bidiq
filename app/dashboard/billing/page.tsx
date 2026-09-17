'use client';

import { CREDIT_PACKAGES, useCredit, useCreditHistory } from '~/hooks/use-credit';
import { TopupCard } from '~/components/common/topup-card';
import { PaginationControls } from '~/components/common/pagination-controls';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { OUT_OF_RANGE_MESSAGE, resolvePageState } from '~/utils/collection-page';

const BillingPage = () => {
  const { balance, isLoading, mutate } = useCredit();
  const {
    history,
    isLoading: historyLoading,
    isValidating: historyValidating,
    page,
    hasNext,
    goToPage,
    refreshFirstPage,
  } = useCreditHistory();

  if (isLoading || historyLoading) {
    return (
      <>
        <div data-testid="billing-loading" className="flex flex-col gap-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </>
    );
  }

  const { isEmpty, isOutOfRange, showPagination } = resolvePageState(history.length, page);

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Pilih paket untuk menambah credit dan lihat histori penggunaan.
        </p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Sisa credit</CardTitle>

          <CardDescription>1 generate = 1 credit. Download PDF gratis.</CardDescription>
        </CardHeader>

        <CardContent>
          <p data-testid="credit-balance" className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums">{balance}</span>

            <span className="text-muted-foreground text-sm">credit</span>
          </p>
        </CardContent>
      </Card>

      <div className="mb-8">
        <h2 className="mb-4 text-2xl font-bold tracking-tight">Pilih paket</h2>

        <div className="grid gap-6 pt-3 md:grid-cols-3">
          {CREDIT_PACKAGES.map((pkg) => (
            <TopupCard
              key={pkg.id}
              pkg={pkg}
              featured={pkg.id === 'senior'}
              onSuccess={() => {
                mutate();
                refreshFirstPage();
              }}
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
          <div data-testid="credit-history" aria-busy={historyValidating} className="flex flex-col gap-3">
            {isEmpty ? (
              <p className="text-muted-foreground text-sm">
                {isOutOfRange ? OUT_OF_RANGE_MESSAGE : 'Belum ada topup atau pemakaian credit.'}
              </p>
            ) : (
              history.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-menu flex items-center justify-between border py-2 md:px-4 md:py-3"
                >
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

          {showPagination ? (
            <PaginationControls
              label="Navigasi halaman histori"
              page={page}
              hasNext={hasNext}
              busy={historyValidating}
              onPageChange={goToPage}
            />
          ) : null}
        </CardContent>
      </Card>
    </>
  );
};

export default BillingPage;
