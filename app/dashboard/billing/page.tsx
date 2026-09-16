'use client';

import { CREDIT_PACKAGES, useCredit, useCreditHistory } from '~/hooks/use-credit';
import { TopupCard } from '~/components/common/topup-card';
import { PaginationControls } from '~/components/common/pagination-controls';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';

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
        <div data-testid="billing-loading" className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </>
    );
  }

  const isEmpty = history.length === 0;
  // An empty later page means the URL points past the last page: the "no
  // history yet" copy would be wrong, and hiding the controls would strand the
  // user on a dead page.
  const isOutOfRange = isEmpty && page > 1;
  const showPagination = !isEmpty || isOutOfRange;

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
        <h2 className="mb-4 text-3xl font-bold">Pilih paket</h2>

        <div className="grid gap-6 pt-3 md:grid-cols-3">
          {CREDIT_PACKAGES.map((pkg) => (
            <TopupCard
              key={pkg.id}
              pkg={pkg}
              featured={pkg.id === 'senior'}
              onSuccess={() => (mutate(), refreshFirstPage())}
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
          <div data-testid="credit-history" aria-busy={historyValidating} className="space-y-3">
            {isEmpty ? (
              <p className="text-muted-foreground text-sm">
                {isOutOfRange ? 'Halaman ini kosong.' : 'Belum ada histori.'}
              </p>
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
